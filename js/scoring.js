'use strict';

// PokéCatch 综合权重评分引擎（完整离线版，移植自原站 weight-scoring.mjs）
// 种族值顺序：HP(0), 攻击(1), 防御(2), 特攻(3), 特防(4), 速度(5)
(function (global) {
  const defaultWeights = {
    boss: [1, 1, 1, 1, 1, 0],
    underground: [1, 1, 1, 1, 1, 0],
    tower: [1, 1, 1, 1, 1, 1],
  };

  const shinyConfig = {
    mode: 'shinydex', // 'shinydex' | 'flat20' | 'flat10' | 'none'
    shinyDexPct: [50, 50, 50, 50, 50, 50],
  };

  function setShinyConfig(cfg = {}) {
    if (cfg.mode && ['shinydex', 'flat20', 'flat10', 'none'].includes(cfg.mode)) {
      shinyConfig.mode = cfg.mode;
    }
    if (Array.isArray(cfg.shinyDexPct) && cfg.shinyDexPct.length === 6) {
      shinyConfig.shinyDexPct = cfg.shinyDexPct.map((v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0))));
    }
  }

  function getShinyConfig() {
    return { mode: shinyConfig.mode, shinyDexPct: [...shinyConfig.shinyDexPct] };
  }

  function getShinyInfo(entry) {
    const regionGen = Math.max(1, Math.min(6, entry?.regionGen || entry?.generation || 1));
    const regionPct = shinyConfig.shinyDexPct[regionGen - 1] ?? 50;
    if (shinyConfig.mode === 'none') {
      return { mode: 'none', mult: 1, bonusPct: 0, regionGen, regionPct };
    }
    if (shinyConfig.mode === 'flat10') {
      return { mode: 'flat10', mult: 1.1, bonusPct: 10, regionGen, regionPct };
    }
    if (shinyConfig.mode === 'flat20') {
      return { mode: 'flat20', mult: 1.2, bonusPct: 20, regionGen, regionPct };
    }
    const steps = Math.max(0, Math.min(10, Math.floor(regionPct / 10)));
    const bonusPct = steps * 2;
    return { mode: 'shinydex', mult: 1 + bonusPct / 100, bonusPct, regionGen, regionPct };
  }

  // 全员（含传说、幻之与超级进化）均支持异色加成；按本体所属地区异色图鉴完成度 0%–100% 对应 +0%–+20%
  function statMultiplier(entry) {
    return getShinyInfo(entry).mult;
  }

  const scoreMedians = {
    tank: 11951.54798364588,
    offense: {
      boss: 13342.683636363634,
      underground: 12912.644,
      tower: 12723.272920000001,
    },
    speed: 92,
  };

  const statusWeights = {
    burn: 0.20,
    poison: 0.20,
    freeze: 0.15,
    paralysis: 0.10,
    sleep: 0.10,
    confusion: 0.05,
  };

  const undergroundWorstMatchupWeight = 0.40;
  const undergroundZones = [
    ['fire', 'rock', 'ground'],
    ['grass', 'water', 'electric'],
    ['ghost', 'dark', 'poison'],
    ['ice', 'psychic', 'steel'],
    ['normal', 'bug', 'flying'],
    ['dragon', 'fighting', 'fairy'],
  ];

  const undergroundZoneNames = [
    { key: 'volcanic', zh: '火山区', en: 'Volcanic', icon: '🌋' },
    { key: 'flooded', zh: '浸水区', en: 'Flooded', icon: '🌊' },
    { key: 'shadowy', zh: '暗影区', en: 'Shadowy', icon: '🌑' },
    { key: 'crystal', zh: '水晶区', en: 'Crystal', icon: '💎' },
    { key: 'tunnels', zh: '隧道区', en: 'Tunnels', icon: '⛏️' },
    { key: 'ancient', zh: '远古区', en: 'Ancient', icon: '🏛️' },
  ];

  const undergroundMatchupWeight = 0.30;
  const weaknessFactors = new Map([[2, 0.75], [4, 0.50]]);
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const clamp = (value) => Math.max(-1, Math.min(1, value));

  function bestMove(strengths, target, chart) {
    let best = { type: null, multiplier: null, damage: 0 };
    for (const [type, power] of strengths) {
      const multiplier = chart[type][target] ?? 1;
      const damage = power * multiplier;
      if (best.type === null || damage > best.damage) best = { type, multiplier, damage };
    }
    return best;
  }

  function scoreMoves(moves, weights, stats, types, activity) {
    const level = 100;
    const targetDefense = 100;
    const damageByType = new Map();
    let primaryStatus = 0;
    let confusion = 0;
    for (const [type, statIndex, power, accuracy, , , , status] of moves) {
      const attack = stats[statIndex] * weights[statIndex];
      if (attack <= 0 || power <= 0 || accuracy <= 0) continue;
      const effectivePower = power * accuracy / 100;
      const stab = types.includes(type) ? 1.5 : 1;
      const damage = ((2 * level / 5 + 2) * effectivePower * attack / targetDefense / 50 + 2) * stab * level;
      damageByType.set(type, Math.max(damageByType.get(type) ?? 0, damage));
      if (activity === 'boss' && status && status[1] > 0) {
        const [condition, chance] = status;
        const benefit = (statusWeights[condition] ?? 0) * accuracy * chance / 10000;
        if (condition === 'confusion') confusion = Math.max(confusion, benefit);
        else primaryStatus = Math.max(primaryStatus, benefit);
      }
    }
    const ordered = [...damageByType].sort((a, b) => b[1] - a[1]);
    const [, damage = 0] = ordered[0] ?? [];
    if (activity === 'underground') {
      const alternativeDamage = ((ordered[1]?.[1] ?? 0) + (ordered[2]?.[1] ?? 0)) / 2;
      return { damage, alternativeDamage, kitDamage: 0.80 * damage + 0.20 * alternativeDamage, statusBonus: 0, damageByType };
    }
    const [bestStab = 0, secondStab = 0] = ordered.filter(([type]) => types.includes(type)).map(([, hit]) => hit);
    if (activity === 'boss') {
      const kitDamage = bestStab + 0.10 * secondStab;
      return { damage, bestStab, secondStab, kitDamage, statusBonus: kitDamage * (primaryStatus + confusion), primaryStatus, confusion, damageByType };
    }
    const nonStab = ordered.filter(([type]) => !types.includes(type)).slice(0, 3);
    const coverageDamage = nonStab.reduce((sum, [, hit], index) => sum + hit * [0.15, 0.10, 0.05][index], 0);
    const kitDamage = (secondStab ? 0.60 * bestStab + 0.40 * secondStab : 0.85 * bestStab) + coverageDamage;
    return { damage, bestStab, secondStab, coverageDamage, kitDamage, statusBonus: 0, damageByType };
  }

  function scoreUndergroundZones(damage, damageByType, neutralDamage, chart, points) {
    const strengths = [...damageByType];
    return undergroundZones.map((types) => {
      const hits = types.map((type) => damage[type]);
      const attackMatchups = types.map((target) => bestMove(strengths, target, chart));
      const attacks = attackMatchups.map((move) => (neutralDamage ? move.damage / neutralDamage : 1));
      const defenseBonus = undergroundMatchupWeight * clamp(1 - mean(hits));
      const averageAttack = mean(attacks);
      const worstAttack = Math.min(...attacks);
      const reliableAttack = averageAttack + undergroundWorstMatchupWeight * (worstAttack - averageAttack);
      const offenseBonus = undergroundMatchupWeight * clamp(reliableAttack - 1);
      const weaknessFactor = hits.reduce((factor, hit) => factor * (weaknessFactors.get(hit) ?? 1), 1);
      const tank = points.tank * (1 + defenseBonus);
      const survivalFactor = 0.50 + 0.50 * Math.min(1, tank / 100);
      const offense = points.offense * (1 + offenseBonus) * survivalFactor;
      const score = (tank + offense) * weaknessFactor;
      return { types, hits, attackMatchups, averageAttack, worstAttack, reliableAttack, defenseBonus, offenseBonus, weaknessFactor, survivalFactor, tank, offense, score };
    });
  }

  function towerSpeedTier(speed) {
    const steps = (speed - scoreMedians.speed) / (scoreMedians.speed * 0.15);
    return Math.sign(steps) * Math.min(3, Math.floor(Math.abs(steps) + 1e-12));
  }

  function weightedScore(activity, weights, stats, profile, chart, defendingTypes) {
    const tank = 13 * Math.sqrt(stats[0] * weights[0]) * (stats[2] * weights[2] + stats[4] * weights[4]) / 2;
    const immunityAdjustment = profile[1] ? 0.075 : 0;
    const { damageByType, ...moveScore } = scoreMoves(profile[4], weights, stats, defendingTypes, activity);
    const speedTier = activity === 'tower' && weights[5] > 0 ? towerSpeedTier(stats[5] * weights[5]) : 0;
    const speedOffense = Math.max(0, speedTier) * 0.05;
    const speedTank = Math.min(0, speedTier) * 0.05;
    const normalizedPoints = {
      tank: 100 * tank * (1 + immunityAdjustment) / scoreMedians.tank * (1 + speedTank),
      offense: 100 * (moveScore.kitDamage + moveScore.statusBonus) / scoreMedians.offense[activity] * (1 + speedOffense),
    };
    const base = normalizedPoints.tank + normalizedPoints.offense;
    let zones = [];
    let zone = null;
    if (activity === 'underground') {
      const damage = Object.fromEntries(Object.entries(chart).map(([type, matchups]) => [
        type, defendingTypes.reduce((total, defender) => total * (matchups[defender] ?? 1), 1),
      ]));
      zones = scoreUndergroundZones(damage, damageByType, moveScore.damage, chart, normalizedPoints);
      zone = zones.reduce((best, candidate) => (
        candidate.score > best.score + 1e-12 ||
        (Math.abs(candidate.score - best.score) <= 1e-12 && candidate.weaknessFactor > best.weaknessFactor)
          ? candidate : best
      ));
    }
    return { score: zone?.score ?? base, base, moveScore, normalizedPoints, zone, zones, speedTier, speedOffense, speedTank };
  }

  function validStatWeights(weights) {
    return Array.isArray(weights) && weights.length === 6 && weights.every((value) =>
      Number.isFinite(value) && value >= 0 && value <= 1000
    );
  }

  function scorePokemon(scope, weights, entry, data, typeKeys, taste) {
    const profile = data.profiles[entry.id];
    if (!profile) return;
    const multiplier = statMultiplier(entry);
    const stats = entry.stats.map((stat, index) => stat * multiplier *
      (index === taste?.down ? 0.80 : index === taste?.up ? 1.20 : 1));
    const defendingTypes = entry.slots.map((slot) => typeKeys.get(slot));
    return weightedScore(scope, weights, stats, profile, data.chart, defendingTypes);
  }

  function recommendTastes(entry, weights, data, typeKeys, baselines) {
    const contents = Object.keys(defaultWeights);
    if (!contents.every((scope) => baselines[scope]) || !contents.some((scope) => baselines[scope].bestScore > 0)) return null;
    const main = contents.reduce((best, scope) =>
      (baselines[scope].rating > baselines[best].rating ? scope : best)
    );
    const tasteStats = [1, 2, 3, 4, 5];
    const options = tasteStats.flatMap((down) => tasteStats.filter((up) => up !== down).map((up) => {
      const taste = { down, up };
      const deltas = Object.fromEntries(contents.map((scope) => {
        const baseline = baselines[scope];
        if (baseline.bestScore === 0) return [scope, 0];
        const result = scorePokemon(scope, weights[scope], entry, data, typeKeys, taste);
        return [scope, 100 * (result.score - baseline.score) / baseline.bestScore];
      }));
      return { ...taste, deltas, average: mean(Object.values(deltas)), worst: Math.min(...Object.values(deltas)) };
    }));
    const preferred = options.reduce((best, option) =>
      (((option.deltas[main] - best.deltas[main]) || (option.average - best.average)) > 0 ? option : best)
    );
    const balanced = options.reduce((best, option) =>
      (((option.worst - best.worst) || (option.average - best.average)) > 0 ? option : best)
    );
    return {
      main,
      preferred,
      balanced: balanced.worst - preferred.worst >= 0.01 ? balanced : null,
    };
  }

  function comparePokemonScores(a, b, score) {
    return (score(b) ?? -Infinity) - (score(a) ?? -Infinity) || a - b;
  }

  const undergroundCandidatesPerZone = 10;

  function minimumCostAssignment(slotCount, candidateCount, cost) {
    const slotPrices = Array(slotCount + 1).fill(0);
    const candidatePrices = Array(candidateCount + 1).fill(0);
    const matchedSlot = Array(candidateCount + 1).fill(0);
    const previous = Array(candidateCount + 1).fill(0);
    for (let slot = 1; slot <= slotCount; slot++) {
      matchedSlot[0] = slot;
      const distances = Array(candidateCount + 1).fill(Infinity);
      const visited = Array(candidateCount + 1).fill(false);
      let candidate = 0;
      do {
        visited[candidate] = true;
        const currentSlot = matchedSlot[candidate];
        let next = 0;
        let delta = Infinity;
        for (let other = 1; other <= candidateCount; other++) {
          if (visited[other]) continue;
          const distance = cost(currentSlot - 1, other - 1) - slotPrices[currentSlot] - candidatePrices[other];
          if (distance < distances[other]) {
            distances[other] = distance;
            previous[other] = candidate;
          }
          if (distances[other] < delta) {
            delta = distances[other];
            next = other;
          }
        }
        for (let other = 0; other <= candidateCount; other++) {
          if (visited[other]) {
            slotPrices[matchedSlot[other]] += delta;
            candidatePrices[other] -= delta;
          } else {
            distances[other] -= delta;
          }
        }
        candidate = next;
      } while (matchedSlot[candidate]);
      do {
        const parent = previous[candidate];
        matchedSlot[candidate] = matchedSlot[parent];
        candidate = parent;
      } while (candidate);
    }
    const assignment = Array(slotCount);
    for (let candidate = 1; candidate <= candidateCount; candidate++) {
      if (matchedSlot[candidate]) assignment[matchedSlot[candidate] - 1] = candidate - 1;
    }
    return assignment;
  }

  function allocateUndergroundTeams(pokemon, scores) {
    const species = new Map();
    for (const entry of pokemon) {
      const speciesId = entry.baseId ?? entry.id;
      if (!species.has(speciesId)) species.set(speciesId, []);
      const bestForms = species.get(speciesId);
      scores.get(entry.id).zones.forEach((zone, index) => {
        const best = bestForms[index];
        if (!best || zone.score > best.zone.score || (zone.score === best.zone.score && entry.id < best.entry.id)) {
          bestForms[index] = { entry, zone };
        }
      });
    }
    const candidates = [...species.values()];
    const slots = undergroundZones.flatMap((_, index) => Array(undergroundCandidatesPerZone).fill(index));
    const candidateCount = Math.max(candidates.length, slots.length);
    const teams = undergroundZones.map(() => []);
    const assignment = minimumCostAssignment(
      slots.length,
      candidateCount,
      (slot, candidate) => -(candidates[candidate]?.[slots[slot]].zone.score ?? 0)
    );
    assignment.forEach((candidate, slot) => {
      const zone = slots[slot];
      const pick = candidates[candidate]?.[zone];
      if (pick) teams[zone].push(pick);
    });
    for (const team of teams) team.sort((a, b) => b.zone.score - a.zone.score || a.entry.id - b.entry.id);
    return teams;
  }

  function buildWeightedRankings(scope, weights, pokemon, data, typeKeys, rarityKeys) {
    const scores = new Map();
    for (const entry of pokemon) {
      const result = scorePokemon(scope, weights, entry, data, typeKeys);
      if (result) scores.set(entry.id, result);
    }
    const score = (id) => scores.get(id).score;
    const sorted = pokemon.filter((entry) => scores.has(entry.id))
      .sort((a, b) => comparePokemonScores(a.id, b.id, score));
    const bestScore = sorted.length ? score(sorted[0].id) : 0;
    for (const result of scores.values()) {
      result.rating = bestScore > 0 ? 100 * (result.score / bestScore) : 0;
      for (const zone of result.zones) zone.rating = bestScore > 0 ? 100 * (zone.score / bestScore) : 0;
    }
    const placements = [];
    for (const rarity of rarityKeys) {
      for (const [slot, type] of typeKeys) {
        const top = sorted.filter((entry) => entry.gemRarity === rarity && entry.slots.includes(slot)).slice(0, 4);
        placements.push(...top.map((entry, index) => ({ id: entry.id, type, rarity, activity: scope, tier: 'SABC'[index] })));
      }
    }
    return { scores, placements, bestScore };
  }

  global.PCScoring = {
    defaultWeights,
    setShinyConfig,
    getShinyConfig,
    getShinyInfo,
    statMultiplier,
    undergroundZones,
    undergroundZoneNames,
    undergroundCandidatesPerZone,
    towerSpeedTier,
    weightedScore,
    validStatWeights,
    scorePokemon,
    recommendTastes,
    comparePokemonScores,
    allocateUndergroundTeams,
    buildWeightedRankings,
  };
})(window);
