'use strict';

// 🍬 每日活动智能配队引擎（v0.6.32 源码实机还原）
// 1. 糖果工厂 (CandyRun)：18 属性完整真实敌池（破解游戏内置仅看前 10 种族值的盲区）+ 6 人 autoSwitch 联防优化器 + 蒙特卡洛预期层数
// 2. 宝可方块首领 (BlocBoss)：16 只大胃王首领 × 6 种口味（含周末全口味）+ 1:1 150秒实时时间轴 DPS/生存竞速优化器
(function () {
  const app = window.PCApp;
  const scoring = window.PCScoring;
  const pcBox = window.PCBox;
  const engData = window.PC_ENGINE_DATA;
  if (!app || !scoring || !pcBox || !engData) return;

  const $ = (id) => document.getElementById(id);
  const {
    TYPES, typeById, typeByKey, pokemonById, weightData,
    createSprite, openProfile, switchTab, showToast,
  } = app;
  const moveZhMap = window.PC_MOVE_ZH || {};
  const scoringTypes = new Map(TYPES.map(({ id, key }) => [id, key]));
  const num1 = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
  const num0 = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
  const R5_MULT = Math.pow(1.15, 5);

  const DAILY_STORAGE_KEY = 'pokecatch-zh-daily-v1';
  const TASTE_MODES = [
    { key: 'atk', name: '攻击 +20%', cube: '红·辣方块', icon: '🌶️', tip: '首领物攻 +20%，物攻招式爆发极高' },
    { key: 'def', name: '防御 +20%', cube: '黄·酸方块', icon: '🍋', tip: '首领防御 +20%，优先派特攻手突破' },
    { key: 'spa', name: '特攻 +20%', cube: '蓝·涩方块', icon: '❄️', tip: '首领特攻 +20%，注意特防抗性与 AOE' },
    { key: 'spd', name: '特防 +20%', cube: '绿·苦方块', icon: '🌿', tip: '首领特防 +20%，优先派物攻手突破' },
    { key: 'spe', name: '速度 +20%', cube: '粉·甜方块', icon: '🍬', tip: '首领出手频率 +20%（每 4.17 秒一次）' },
    { key: 'all', name: '周末全口味', cube: '五色轮流+神奇糖', icon: '🌈', tip: '周末专属多阶段奖励，无单属性强化，含额外神奇糖果阶段' },
  ];
  const TASTE_LABELS = { atk: '攻', def: '防', spa: '特攻', spd: '特防', spe: '速' };

  const CANDY_TYPE_ORDER = [
    'normal', 'fire', 'water', 'grass', 'electric', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
  ];

  // ==================== 状态与持久化 ====================
  let dailySub = 'candy'; // 'candy' | 'bloc'
  let candyType = 'normal';
  let candyMaxDex = 721;
  let candyStrictNoDup = false;
  let candyDeepRuns = 16;
  const candyExcluded = new Set();

  let blocBossId = engData.blocBoss?.bosses?.[0]?.id || 143;
  let blocTaste = 'atk';
  let blocStrictNoDup = false;
  let blocDeepRuns = 12;
  const blocExcluded = new Set();

  function loadDailyState() {
    try {
      const raw = localStorage.getItem(DAILY_STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p.dailySub === 'candy' || p.dailySub === 'bloc') dailySub = p.dailySub;
      if (CANDY_TYPE_ORDER.includes(p.candyType)) candyType = p.candyType;
      if ([386, 493, 649, 721].includes(Number(p.candyMaxDex))) candyMaxDex = Number(p.candyMaxDex);
      if (typeof p.candyStrictNoDup === 'boolean') candyStrictNoDup = p.candyStrictNoDup;
      if (engData.blocBoss?.bosses?.some((b) => b.id === Number(p.blocBossId))) blocBossId = Number(p.blocBossId);
      if (TASTE_MODES.some((t) => t.key === p.blocTaste)) blocTaste = p.blocTaste;
      if (typeof p.blocStrictNoDup === 'boolean') blocStrictNoDup = p.blocStrictNoDup;
    } catch {}
  }

  function saveDailyState() {
    try {
      localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify({
        dailySub, candyType, candyMaxDex, candyStrictNoDup,
        blocBossId, blocTaste, blocStrictNoDup,
      }));
    } catch {}
  }

  // ==================== 确定性 PRNG ====================
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getEnv() {
    return scoring.ensureCompiledEnv(weightData, scoringTypes);
  }

  function getMoveZh(slug) {
    return moveZhMap[slug] || slug;
  }

  function formatRoman(r) {
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    const base = romans[Math.floor(r) - 1] || String(r);
    return r % 1 ? `${base}+` : base;
  }

  function stepLabel(stepObj) {
    if (!stepObj) return 'Lv.50';
    return stepObj.r ? `Rank ${formatRoman(stepObj.r)}` : `Lv.${stepObj.lv}`;
  }

  function formatDamage(n) {
    if (n >= 1e6) return `${num1.format(n / 1e4)}万`;
    if (n >= 1e4) return `${num1.format(n / 1e4)}万`;
    return num0.format(n);
  }

  // ==================== 1. 🍬 糖果工厂引擎（6 人联防优化 + 实机蒙特卡洛） ====================
  const candyPoolCache = new Map();
  function getCandyPool(typeKey, maxDex) {
    const ck = `${typeKey}|${maxDex}`;
    if (candyPoolCache.has(ck)) return candyPoolCache.get(ck);
    const ids = (engData.candyPools?.[typeKey] || []).filter((id) => id <= maxDex);
    const benchMult = Math.pow(1.15, 3); // 70~75 层 ★3 基准敌池
    const foes = [];
    for (const id of ids) {
      const entry = pokemonById.get(id);
      const prof = weightData.profiles[id];
      if (!entry || !prof) continue;
      const types = entry.slots.map((s) => scoringTypes.get(s));
      const t0 = scoring.TYPE_IDX[types[0]] ?? 0;
      const t1 = types[1] ? (scoring.TYPE_IDX[types[1]] ?? -1) : -1;
      const moves = scoring.getCompactMoves(prof[4], t0, t1);
      const stats = scoring.calcRealStats(entry.stats, benchMult, null, 1);
      foes.push({
        id, name: entry.name, entry, t0, t1, types, moves, stats, baseStats: entry.stats,
      });
    }
    candyPoolCache.set(ck, foes);
    return foes;
  }

  function analyzeCandyPoolTraps(typeKey, foes) {
    const subMap = new Map();
    for (const f of foes) {
      const other = f.types.find((t) => t !== typeKey) || null;
      if (!other) continue;
      if (!subMap.has(other)) subMap.set(other, []);
      subMap.get(other).push(f.name);
    }
    return [...subMap.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 6)
      .map(([subType, names]) => ({ subType, count: names.length, sample: names.slice(0, 4) }));
  }

  function evalCandySynergy(team, pool, matchupMap, softDupPenalty = 0.015) {
    const k = team.length;
    const N = pool.length;
    if (!k || !N) return { score: 0, shares: [], avgWear: 1 };
    const load = new Float64Array(k);
    const fights = new Int32Array(k);
    const bestWears = new Float64Array(N);
    let sumBest = 0;
    let sumSec = 0;

    for (let i = 0; i < N; i++) {
      let bIdx = 0, bOa = -1e9, sIdx = -1, sOa = -1e9;
      for (let m = 0; m < k; m++) {
        const oa = matchupMap.get(team[m].unitKey).wOa[i];
        if (oa > bOa) { sOa = bOa; sIdx = bIdx; bOa = oa; bIdx = m; }
        else if (oa > sOa) { sOa = oa; sIdx = m; }
      }
      const bw = matchupMap.get(team[bIdx].unitKey).wWear[i];
      const sw = sIdx >= 0 ? matchupMap.get(team[sIdx].unitKey).wWear[i] : bw;
      load[bIdx] += bw;
      fights[bIdx]++;
      bestWears[i] = bw;
      sumBest += bw;
      sumSec += sw;
    }

    bestWears.sort();
    const worstK = Math.min(N, Math.max(3, Math.ceil(N * 0.14)));
    let worstSum = 0;
    for (let i = N - worstK; i < N; i++) worstSum += bestWears[i];
    const worstAvg = worstSum / worstK;

    const avgBest = sumBest / N;
    const avgSec = sumSec / N;
    let maxLoad = 0;
    for (let m = 0; m < k; m++) if (load[m] > maxLoad) maxLoad = load[m];
    const bottleneck = maxLoad / N;

    // 5 层连战（约 24 场无回血）：兼顾全池均损、高危复合属性陷阱(worstAvg)、6 血条负载均衡与替补深度
    const eff = 0.36 * avgBest + 0.24 * (bottleneck * k * 0.42) + 0.16 * avgSec + 0.24 * worstAvg;
    const sizeFactor = k / 6;
    let score = Math.max(1, sizeFactor * (160 * Math.log(1 / (eff + 0.035) + 1) + 40));

    if (softDupPenalty > 0 && k > 1) {
      let dups = 0;
      for (let a = 0; a < k; a++) {
        for (let b = a + 1; b < k; b++) {
          if (team[a].speciesId === team[b].speciesId) dups++;
        }
      }
      if (dups > 0) score *= Math.max(0.7, 1 - dups * softDupPenalty);
    }

    return {
      score,
      avgWear: avgBest,
      worstAvg,
      shares: Array.from(fights, (c) => Math.round((100 * c) / N)),
    };
  }

  function simulateCandyFloors(team, typeKey, pool, env, runs = 16) {
    const k = team.length;
    const N = pool.length;
    if (!k || !N || !env) return null;
    const flatChart = env.flatChart;
    const cfg = engData.candyCfg || { enemySize: 6, curve: [[1, 80], [56, 100]], rankFrom: 60, rankEvery: 5, overAfter: 0.04, camp: 5 };
    const avgLv = team.reduce((s, u) => s + (u.level || 100), 0) / k;
    const startFloor = avgLv >= 90 ? 46 : 1;

    const seedKey = `candy|${typeKey}|${N}|${runs}|${team.map((u) => `${u.unitKey}:${u.rank}:${u.level}:${u.mult.toFixed(3)}`).sort().join(',')}`;
    const rand = makeRng(hashSeed(seedKey));

    // Precompute wOa per unit against pool for fast autoSwitch
    const oaTable = team.map((u) => {
      const arr = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        arr[i] = scoring.fast1v1Metrics(u.realStats, u.t0, u.t1, u.moves, pool[i], flatChart, 1.0).oa;
      }
      return arr;
    });

    const pickMove = (attStats, attMoves, defStats, defT0, defT1) => {
      let best = 0, bestM = null;
      for (let i = 0; i < attMoves.length; i++) {
        const m = attMoves[i];
        let eff = flatChart[m.tIdx * 18 + defT0];
        if (defT1 >= 0) eff *= flatChart[m.tIdx * 18 + defT1];
        if (eff <= 0) continue;
        if (eff > 4) eff = 4;
        const dmg = (0.84 * m.power * (m.isPhys ? attStats.atk : attStats.spa) / (m.isPhys ? defStats.def : defStats.spd) + 2) * eff * m.dmgFactor;
        if (dmg > best) { best = dmg; bestM = m; }
      }
      return bestM;
    };

    const fight1v1 = (ally, foe) => {
      let fHp = foe.curHp;
      let aSt = 0, aStT = 0, fSt = 0, fStT = 0;
      let aMiss = false, fMiss = false;
      const aMv = pickMove(ally.realStats, ally.moves, foe, foe.t0, foe.t1);
      const fMv = pickMove(foe, foe.moves, ally.realStats, ally.t0, ally.t1);
      if (!aMv) return false;
      const aEff = scoring.effFlat(flatChart, aMv.tIdx, foe.t0, foe.t1);
      const aStab = (aMv.tIdx === ally.t0 || aMv.tIdx === ally.t1) ? 1.5 : 1;
      const fEff = fMv ? scoring.effFlat(flatChart, fMv.tIdx, ally.t0, ally.t1) : 0;
      const fStab = fMv && (fMv.tIdx === foe.t0 || fMv.tIdx === foe.t1) ? 1.5 : 1;
      const aLvK = (2 * (ally.level || 100) / 5 + 2) / 50;
      const fLvK = (2 * foe.level / 5 + 2) / 50;

      for (let turn = 0; turn < 60 && ally.hp > 0 && fHp > 0; turn++) {
        const aSpe = ally.realStats.spe * (aSt === 4 ? 0.25 : 1);
        const fSpe = foe.spe * (fSt === 4 ? 0.25 : 1);
        const allyFirst = aSpe > fSpe || (aSpe === fSpe && rand() < 0.5);
        for (let oi = 0; oi < 2 && ally.hp > 0 && fHp > 0; oi++) {
          const isAlly = oi === 0 ? allyFirst : !allyFirst;
          if (isAlly) {
            if (aSt === 3) { if (rand() < 0.2) aSt = 0; else continue; }
            else if (aSt === 4) { aStT++; if (rand() < 0.25) { if (aStT >= 3) aSt = 0; continue; } }
            let hit = true;
            if (aMiss) aMiss = false;
            else if (rand() * 100 > aMv.acc) { aMiss = true; hit = false; }
            if (hit) {
              const atk = aMv.isPhys ? ally.realStats.atk * (aSt === 1 ? 0.75 : 1) : ally.realStats.spa * (aSt === 2 ? 0.75 : 1);
              const def = aMv.isPhys ? foe.def : foe.spd * (fSt === 3 ? 0.75 : 1);
              const crit = rand() < (1 / 24) ? 1.5 : 1;
              const dmg = Math.max(1, Math.floor((aLvK * aMv.power * atk / def + 2) * aStab * aEff * crit * (0.85 + rand() * 0.15)));
              fHp -= dmg;
              if (fHp > 0 && !fSt && aMv.stCode) {
                const sc = aMv.stCode;
                const imm = (sc === 1 && (foe.t0 === 1 || foe.t1 === 1)) || (sc === 3 && (foe.t0 === 5 || foe.t1 === 5)) || (sc === 2 && (foe.t0 === 7 || foe.t1 === 7 || foe.t0 === 16 || foe.t1 === 16));
                if (!imm && rand() * (aMv.acc * 0.01) < aMv.stProb) { fSt = sc; fStT = 0; }
              }
            }
            if (aSt === 4 && aStT >= 3) aSt = 0;
            if (aSt === 1 || aSt === 2) { ally.hp -= Math.max(1, Math.floor(ally.realStats.hp / 8)); aStT++; if (aStT >= 5) aSt = 0; }
          } else {
            if (fSt === 3) { if (rand() < 0.2) fSt = 0; else continue; }
            else if (fSt === 4) { fStT++; if (rand() < 0.25) { if (fStT >= 3) fSt = 0; continue; } }
            let hit = Boolean(fMv && fEff > 0);
            if (hit) {
              if (fMiss) fMiss = false;
              else if (rand() * 100 > fMv.acc) { fMiss = true; hit = false; }
            }
            if (hit) {
              const atk = fMv.isPhys ? foe.atk * (fSt === 1 ? 0.75 : 1) : foe.spa * (fSt === 2 ? 0.75 : 1);
              const def = fMv.isPhys ? ally.realStats.def : ally.realStats.spd * (aSt === 3 ? 0.75 : 1);
              const crit = rand() < (1 / 24) ? 1.5 : 1;
              const dmg = Math.max(1, Math.floor((fLvK * fMv.power * atk / def + 2) * fStab * fEff * crit * (0.85 + rand() * 0.15)));
              ally.hp -= dmg;
              if (ally.hp > 0 && !aSt && fMv.stCode) {
                const sc = fMv.stCode;
                const imm = (sc === 1 && (ally.t0 === 1 || ally.t1 === 1)) || (sc === 3 && (ally.t0 === 5 || ally.t1 === 5)) || (sc === 2 && (ally.t0 === 7 || ally.t1 === 7 || ally.t0 === 16 || ally.t1 === 16));
                if (!imm && rand() * (fMv.acc * 0.01) < fMv.stProb) { aSt = sc; aStT = 0; }
              }
            }
            if (fSt === 4 && fStT >= 3) fSt = 0;
            if (fSt === 1 || fSt === 2) { fHp -= Math.max(1, Math.floor(foe.hp / 8)); fStT++; if (fStT >= 5) fSt = 0; }
          }
        }
      }
      foe.curHp = fHp;
      return fHp <= 0;
    };

    const lvOf = (fl) => {
      const [[f0, l0], [f1, l1]] = cfg.curve;
      if (fl >= f1) return 100;
      return Math.min(100, Math.floor(l0 + (l1 - l0) * (fl - f0) / (f1 - f0)));
    };
    const rankOf = (fl) => (fl < cfg.rankFrom ? 0 : Math.min(5, 1 + Math.floor((fl - cfg.rankFrom) / cfg.rankEvery)));
    const overOf = (fl) => 1 + cfg.overAfter * Math.max(0, fl - (cfg.rankFrom + 4 * cfg.rankEvery));

    const makeFoe = (base, fl) => {
      const lv = lvOf(fl);
      const mult = Math.pow(1.15, rankOf(fl)) * overOf(fl);
      const bs = base.baseStats;
      const hpBase = Math.max(1, Math.floor((Math.floor(2 * bs[0] * lv / 100) + lv + 10) * mult));
      const hp = Math.max(1, Math.floor(hpBase * Math.min(2.5, 1 + 1.5 * lv / 100) * 1.1));
      const st = (raw) => Math.max(1, Math.floor((Math.floor(2 * raw * lv / 100) + 5) * mult));
      return {
        t0: base.t0, t1: base.t1, moves: base.moves, name: base.name, level: lv,
        hp, curHp: hp, atk: st(bs[1]), def: st(bs[2]), spa: st(bs[3]), spd: st(bs[4]), spe: st(bs[5]),
      };
    };

    const floors = [];
    const killerCount = new Map();
    for (let r = 0; r < runs; r++) {
      const mons = team.map((u) => ({ ...u, hp: u.realStats.hp }));
      let reached = startFloor - 1;
      let alive = true;
      for (let fl = startFloor; fl <= 180 && alive; fl++) {
        // 每 5 层为糖果/营地无战斗回血层（源码 CandyRun.floorNode + cleared）
        if (fl % cfg.camp === 0) {
          for (const m of mons) m.hp = m.realStats.hp;
          reached = fl;
          continue;
        }
        for (let f = 0; f < cfg.enemySize && alive; f++) {
          const eIdx = Math.floor(rand() * N);
          const foe = makeFoe(pool[eIdx], fl);
          while (alive) {
            let bestM = null, bestOa = -1e9;
            for (let m = 0; m < k; m++) {
              if (mons[m].hp <= 0) continue;
              const oa = oaTable[m][eIdx];
              if (oa > bestOa) { bestOa = oa; bestM = mons[m]; }
            }
            if (!bestM) {
              alive = false;
              killerCount.set(foe.name, (killerCount.get(foe.name) || 0) + 1);
              break;
            }
            if (fight1v1(bestM, foe)) break;
          }
        }
        if (alive) reached = fl;
      }
      floors.push(reached);
    }

    floors.sort((a, b) => a - b);
    const topKillers = [...killerCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name);
    return {
      runs,
      avg: floors.reduce((a, b) => a + b, 0) / floors.length,
      med: floors[Math.floor(floors.length / 2)],
      p25: floors[Math.floor(floors.length * 0.25)],
      p75: floors[Math.floor(floors.length * 0.75)],
      topKillers,
    };
  }

  function computeCandyTeam(typeKey, maxDex, strictNoDup = false, simRuns = 16) {
    const env = getEnv();
    const pool = getCandyPool(typeKey, maxDex);
    const allUnits = pcBox.getAllOwnedUnits(true).filter((u) => !candyExcluded.has(u.unitKey));
    const traps = analyzeCandyPoolTraps(typeKey, pool);
    if (!allUnits.length || !pool.length || !env) {
      return { picks: [], pool, traps, sim: null, unitCount: allUnits.length };
    }

    const flatChart = env.flatChart;
    const N = pool.length;
    const matchupMap = new Map();
    const unitScores = allUnits.map((u) => {
      const wOa = new Float32Array(N);
      const wWear = new Float32Array(N);
      let sumW = 0;
      for (let i = 0; i < N; i++) {
        const m = scoring.fast1v1Metrics(u.realStats, u.t0, u.t1, u.moves, pool[i], flatChart, 1.0);
        wOa[i] = m.oa;
        wWear[i] = m.wear;
        sumW += m.wear;
      }
      matchupMap.set(u.unitKey, { wOa, wWear });
      const sortedW = Float32Array.from(wWear).sort();
      const topK = Math.max(3, Math.ceil(N * 0.30));
      let specW = 0;
      for (let i = 0; i < topK; i++) specW += sortedW[i];
      const soloScore = 100 / (sumW / N + 0.08);
      const specScore = 100 / (specW / topK + 0.05);
      return { u, soloScore, specScore, blend: 0.55 * soloScore + 0.45 * specScore };
    });

    const bySolo = [...unitScores].sort((a, b) => b.soloScore - a.soloScore);
    const bySpec = [...unitScores].sort((a, b) => b.specScore - a.specScore);
    const byBlend = [...unitScores].sort((a, b) => b.blend - a.blend);
    const seen = new Set();
    const shortlist = [];
    const addU = (u) => { if (!seen.has(u.unitKey)) { seen.add(u.unitKey); shortlist.push(u); } };
    for (let i = 0; i < 22; i++) {
      if (i < bySolo.length) addU(bySolo[i].u);
      if (i < bySpec.length) addU(bySpec[i].u);
    }
    const targetSize = Math.min(allUnits.length, 42);
    for (const item of byBlend) {
      if (shortlist.length >= targetSize) break;
      addU(item.u);
    }

    const softDupPenalty = strictNoDup ? 0 : 0.015;
    const teamSize = Math.min(6, allUnits.length);
    const team = [];
    const used = new Set();

    // 1. 贪心构队 6 席
    for (let slot = 0; slot < teamSize; slot++) {
      const curScore = evalCandySynergy(team, pool, matchupMap, softDupPenalty).score;
      let bestU = null;
      let bestGain = -1e9;
      for (const u of shortlist) {
        if (used.has(u.unitKey)) continue;
        const next = [...team, u];
        if (!pcBox.isValidTeam(next, env, strictNoDup)) continue;
        const gain = evalCandySynergy(next, pool, matchupMap, softDupPenalty).score - curScore;
        if (gain > bestGain) { bestGain = gain; bestU = u; }
      }
      if (!bestU) {
        for (const u of allUnits) {
          if (used.has(u.unitKey)) continue;
          const next = [...team, u];
          if (!pcBox.isValidTeam(next, env, strictNoDup)) continue;
          const gain = evalCandySynergy(next, pool, matchupMap, softDupPenalty).score - curScore;
          if (gain > bestGain) { bestGain = gain; bestU = u; }
        }
      }
      if (bestU) { team.push(bestU); used.add(bestU.unitKey); }
    }

    // 2. 1-for-1 + 2-for-2 联动局部搜索（破除 Mega 占坑鞍点）
    let curScore = evalCandySynergy(team, pool, matchupMap, softDupPenalty).score;
    for (let iter = 0; iter < 5; iter++) {
      let improved = false;
      for (let pos = 0; pos < team.length; pos++) {
        const oldU = team[pos];
        let bestSwap = null;
        let bestSc = curScore + 1e-6;
        for (const cand of shortlist) {
          if (used.has(cand.unitKey)) continue;
          team[pos] = cand;
          if (pcBox.isValidTeam(team, env, strictNoDup)) {
            const sc = evalCandySynergy(team, pool, matchupMap, softDupPenalty).score;
            if (sc > bestSc) { bestSc = sc; bestSwap = cand; }
          }
        }
        if (bestSwap) {
          team[pos] = bestSwap;
          used.delete(oldU.unitKey);
          used.add(bestSwap.unitKey);
          curScore = bestSc;
          improved = true;
        } else {
          team[pos] = oldU;
        }
      }

      if (team.length >= 2) {
        const unused = shortlist.filter((u) => !used.has(u.unitKey)).slice(0, 14);
        let bestPair = null;
        let bestSc = curScore + 1e-6;
        for (let p1 = 0; p1 < team.length; p1++) {
          for (let p2 = p1 + 1; p2 < team.length; p2++) {
            const o1 = team[p1], o2 = team[p2];
            for (let a = 0; a < unused.length; a++) {
              const ca = unused[a];
              team[p1] = ca;
              for (let b = a + 1; b < unused.length; b++) {
                const cb = unused[b];
                if (ca.entry.isMega && cb.entry.isMega) continue;
                team[p2] = cb;
                if (pcBox.isValidTeam(team, env, strictNoDup)) {
                  const sc = evalCandySynergy(team, pool, matchupMap, softDupPenalty).score;
                  if (sc > bestSc) { bestSc = sc; bestPair = [p1, p2, ca, cb]; }
                }
              }
            }
            team[p1] = o1;
            team[p2] = o2;
          }
        }
        if (bestPair) {
          const [p1, p2, ca, cb] = bestPair;
          used.delete(team[p1].unitKey);
          used.delete(team[p2].unitKey);
          team[p1] = ca;
          team[p2] = cb;
          used.add(ca.unitKey);
          used.add(cb.unitKey);
          curScore = bestSc;
          improved = true;
        }
      }
      if (!improved) break;
    }

    const syn = evalCandySynergy(team, pool, matchupMap, softDupPenalty);
    // 找出每位队员最擅长负责的敌池代表（特别是反制复合属性）
    const assigned = team.map(() => []);
    for (let i = 0; i < N; i++) {
      let bIdx = 0, bOa = -1e9;
      for (let m = 0; m < team.length; m++) {
        const oa = matchupMap.get(team[m].unitKey).wOa[i];
        if (oa > bOa) { bOa = oa; bIdx = m; }
      }
      assigned[bIdx].push({ foe: pool[i], oa: bOa });
    }

    const picks = team.map((u, idx) => {
      const handled = assigned[idx].sort((a, b) => b.oa - a.oa);
      const dualHandled = handled.filter((x) => x.foe.types.length > 1).slice(0, 3).map((x) => x.foe.name);
      const topHandled = (dualHandled.length ? dualHandled : handled.slice(0, 3).map((x) => x.foe.name));
      return {
        unit: u,
        sharePct: syn.shares[idx] || 0,
        handledSample: topHandled,
      };
    });
    picks.sort((a, b) => b.sharePct - a.sharePct || b.unit.mult - a.unit.mult);

    const sim = simulateCandyFloors(team, typeKey, pool, env, simRuns);
    return { picks, pool, traps, syn, sim, unitCount: allUnits.length };
  }

  // ==================== 2. 🧊 宝可方块首领引擎（1:1 150 秒实时事件流竞速） ====================
  function buildBlocBossAtStep(bossId, stepObj, tasteKey) {
    const bb = engData.blocBoss;
    const entry = pokemonById.get(bossId);
    const s = entry.stats;
    const bstSum = s[0] + s[1] + s[2] + s[3] + s[4] + s[5];
    const pe = bb.bst / bstSum;
    const lv = stepObj.lv;
    const rMult = Math.pow(1.15, stepObj.r || 0);
    const statOf = (raw, key) => Math.floor(
      (Math.floor(2 * raw * pe * lv / 100) + 5) * rMult * (key === tasteKey ? (1 + bb.likeBonus) : 1)
    );
    const hpBase = Math.floor((Math.floor(2 * s[0] * pe * lv / 100) + lv + 10) * rMult);
    return {
      level: lv,
      rank: stepObj.r || 0,
      atk: statOf(s[1], 'atk'),
      def: statOf(s[2], 'def'),
      spa: statOf(s[3], 'spa'),
      spd: statOf(s[4], 'spd'),
      spe: statOf(s[5], 'spe'),
      hp: Math.round(hpBase * bb.hpK * (stepObj.hp ?? 1)),
    };
  }

  function pickBlocBestMove(unit, bossT0, bossT1, flatChart) {
    const profile = weightData.profiles[unit.id];
    const lv = unit.level || 100;
    const banSet = unit.meta?.ban?.length ? new Set(unit.meta.ban) : null;
    const rawMoves = profile?.[4] || [];
    const usable = rawMoves.filter((m) => (m[6] || 1) <= lv && (!banSet || !banSet.has(m[5])));
    const list = usable.length ? usable : rawMoves;
    let bestScore = -1;
    let bestMove = null;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const power = m[2];
      if (power <= 0) continue;
      const tIdx = scoring.TYPE_IDX[m[0]];
      if (tIdx === undefined) continue;
      const isPhys = m[1] === 1;
      const stab = (tIdx === unit.t0 || tIdx === unit.t1) ? 1.5 : 1;
      const eff = Math.max(0.25, scoring.effFlat(flatChart, tIdx, bossT0, bossT1));
      const offStat = isPhys ? unit.realStats.atk : unit.realStats.spa;
      // 源码 bestMoveAgainst 仅按 power * stab * eff * offStat 选出主输出招式
      const score = power * stab * eff * offStat;
      if (score > bestScore) {
        bestScore = score;
        bestMove = {
          slug: m[5],
          typeKey: m[0],
          tIdx,
          isPhys,
          power,
          stab,
          eff,
        };
      }
    }
    return bestMove;
  }

  function blocDmgFormula(lv, power, atk, def) {
    return Math.floor(Math.floor(Math.floor(2 * lv / 5 + 2) * power * atk / Math.max(1, def)) / 50) + 2;
  }

  function simulateBlocBoss(team, bossCfg, tasteKey, env, runs = 12) {
    const bb = engData.blocBoss;
    const k = team.length;
    if (!k || !bossCfg || !env) return null;
    const bossEntry = pokemonById.get(bossCfg.id);
    const bossTypes = bossEntry.slots.map((s) => scoringTypes.get(s));
    const bossT0 = scoring.TYPE_IDX[bossTypes[0]] ?? 0;
    const bossT1 = bossTypes[1] ? (scoring.TYPE_IDX[bossTypes[1]] ?? -1) : -1;
    const flatChart = env.flatChart;
    const steps = tasteKey === 'all' ? bb.multiSteps : bb.steps;
    const stepBosses = steps.map((st) => buildBlocBossAtStep(bossCfg.id, st, tasteKey));
    const bossMoves = bossCfg.moves.map(([slug, typeKey, isPhys, power, isSpread]) => {
      const tIdx = scoring.TYPE_IDX[typeKey] ?? 0;
      const stab = (tIdx === bossT0 || tIdx === bossT1) ? 1.5 : 1;
      return { slug, typeKey, tIdx, isPhys: Boolean(isPhys), power, isSpread: Boolean(isSpread), stab };
    });

    const allyPre = team.map((u) => {
      const mv = pickBlocBestMove(u, bossT0, bossT1, flatChart);
      const bossEffs = bossMoves.map((bm) => scoring.effFlat(flatChart, bm.tIdx, u.t0, u.t1));
      return { u, mv, bossEffs };
    });

    const bossInterval = bb.bossS / (tasteKey === 'spe' ? (1 + bb.likeBonus) : 1);
    const seedKey = `bloc|${bossCfg.id}|${tasteKey}|${runs}|${team.map((u) => `${u.unitKey}:${u.rank}:${u.level}:${u.mult.toFixed(3)}`).sort().join(',')}`;
    const rand = makeRng(hashSeed(seedKey));

    let sumDmg = 0;
    let sumStep = 0;
    let sumPct = 0;
    let sumBlocks = 0;
    let sumRb = 0;
    let sumAliveEnd = 0;
    const allyDmg = new Float64Array(k);
    const allySurv = new Float64Array(k);
    const allyKo = new Int32Array(k);
    const stepArr = [];

    for (let r = 0; r < runs; r++) {
      let stepIdx = 0;
      let curBoss = stepBosses[0];
      let curHp = curBoss.hp;
      let totalDmg = 0;
      const hp = new Float64Array(k);
      const ko = new Float64Array(k);
      const hitT = new Float64Array(k);
      const spT = new Float64Array(k);
      for (let i = 0; i < k; i++) {
        hp[i] = allyPre[i].u.realStats.hp;
        ko[i] = -1;
        hitT[i] = 0.3 + i * bb.hitS / k;
        spT[i] = bb.specialS * (0.35 + 0.65 * i / k);
      }
      let bossT = bossInterval;
      let mCursor = Math.floor(rand() * bossMoves.length);

      for (let ev = 0; ev < 20000; ev++) {
        let aliveCount = 0;
        let nextT = bossT;
        let actor = -1;
        let kind = 0; // 0=boss, 1=hit, 2=sp
        for (let i = 0; i < k; i++) {
          if (ko[i] >= 0) continue;
          aliveCount++;
          if (spT[i] < nextT) { nextT = spT[i]; actor = i; kind = 2; }
          if (hitT[i] < nextT) { nextT = hitT[i]; actor = i; kind = 1; }
        }
        if (!aliveCount || nextT >= bb.riposteS) break;

        if (kind === 1 || kind === 2) {
          const ap = allyPre[actor];
          if (ap.mv) {
            const off = ap.mv.isPhys ? ap.u.realStats.atk : ap.u.realStats.spa;
            const def = ap.mv.isPhys ? curBoss.def : curBoss.spd;
            const crit = rand() < (1 / 16) ? 1.5 : 1;
            const roll = 0.85 + 0.15 * rand();
            const multX = kind === 2 ? bb.specialX : 1;
            const dmg = Math.round(blocDmgFormula(ap.u.level || 100, ap.mv.power, off, def) * ap.mv.stab * ap.mv.eff * roll * crit * multX * bb.teamK);
            totalDmg += dmg;
            allyDmg[actor] += dmg;
            let rem = dmg;
            while (rem >= curHp && stepIdx < steps.length - 1) {
              rem -= curHp;
              stepIdx++;
              curBoss = stepBosses[stepIdx];
              curHp = curBoss.hp;
            }
            curHp = Math.max(0, curHp - rem);
          }
          if (kind === 1) {
            hitT[actor] = nextT + bb.hitS * (0.92 + 0.16 * rand());
          } else {
            spT[actor] = nextT + bb.specialS;
            if (hitT[actor] < nextT + 1) hitT[actor] = nextT + 1;
          }
        } else {
          const bm = bossMoves[mCursor++ % bossMoves.length];
          const bOff = bm.isPhys ? curBoss.atk : curBoss.spa;
          if (bm.isSpread) {
            for (let i = 0; i < k; i++) {
              if (ko[i] >= 0) continue;
              const eff = allyPre[i].bossEffs[(mCursor - 1) % bossMoves.length];
              if (eff <= 0) continue;
              const aDef = bm.isPhys ? allyPre[i].u.realStats.def : allyPre[i].u.realStats.spd;
              const dmg = Math.round(blocDmgFormula(curBoss.level, bm.power, bOff, aDef) * bm.stab * eff * (0.85 + 0.15 * rand()) * bb.spreadX * bb.bossK);
              hp[i] -= dmg;
              if (hp[i] <= 0) { hp[i] = 0; ko[i] = nextT; }
            }
          } else {
            // 随机挑 1 名存活队员承受单体攻击
            let pick = Math.floor(rand() * aliveCount);
            let target = 0;
            for (let i = 0; i < k; i++) {
              if (ko[i] >= 0) continue;
              if (pick === 0) { target = i; break; }
              pick--;
            }
            const eff = allyPre[target].bossEffs[(mCursor - 1) % bossMoves.length];
            if (eff > 0) {
              const aDef = bm.isPhys ? allyPre[target].u.realStats.def : allyPre[target].u.realStats.spd;
              const dmg = Math.round(blocDmgFormula(curBoss.level, bm.power, bOff, aDef) * bm.stab * eff * (0.85 + 0.15 * rand()) * bb.bossK);
              hp[target] -= dmg;
              if (hp[target] <= 0) { hp[target] = 0; ko[target] = nextT; }
            }
          }
          bossT = nextT + bossInterval;
        }
      }

      sumDmg += totalDmg;
      sumStep += stepIdx;
      sumPct += curHp / curBoss.hp;
      stepArr.push(stepIdx);
      let blocks = 0, rb = 0;
      for (let s = 1; s <= stepIdx; s++) {
        blocks += steps[s].g || 0;
        rb += steps[s].rb || 0;
      }
      sumBlocks += blocks;
      sumRb += rb;
      for (let i = 0; i < k; i++) {
        if (ko[i] >= 0) { allySurv[i] += ko[i]; allyKo[i]++; }
        else { allySurv[i] += bb.riposteS; sumAliveEnd++; }
      }
    }

    stepArr.sort((a, b) => a - b);
    const medStep = stepArr[Math.floor(stepArr.length / 2)];
    const avgDmg = sumDmg / runs;
    return {
      runs,
      avgDmg,
      avgStep: sumStep / runs,
      medStep,
      medStepLabel: stepLabel(steps[medStep]),
      avgRemPct: Math.round((100 * sumPct) / runs),
      avgBlocks: sumBlocks / runs,
      avgRb: sumRb / runs,
      avgAliveEnd: sumAliveEnd / runs,
      members: allyPre.map((ap, i) => ({
        unit: ap.u,
        move: ap.mv,
        avgDmg: allyDmg[i] / runs,
        dmgSharePct: avgDmg > 0 ? Math.round((100 * (allyDmg[i] / runs)) / avgDmg) : 0,
        avgSurvS: allySurv[i] / runs,
        koPct: Math.round((100 * allyKo[i]) / runs),
      })),
    };
  }

  function computeBlocBossTeam(bossId, tasteKey, strictNoDup = false, simRuns = 12) {
    const env = getEnv();
    const bb = engData.blocBoss;
    const bossCfg = bb?.bosses?.find((b) => b.id === bossId) || bb?.bosses?.[0];
    const allUnits = pcBox.getAllOwnedUnits(true).filter((u) => !blocExcluded.has(u.unitKey));
    if (!allUnits.length || !bossCfg || !env) {
      return { bossCfg, sim: null, unitCount: allUnits.length };
    }

    const bossEntry = pokemonById.get(bossCfg.id);
    const bossTypes = bossEntry.slots.map((s) => scoringTypes.get(s));
    const bossT0 = scoring.TYPE_IDX[bossTypes[0]] ?? 0;
    const bossT1 = bossTypes[1] ? (scoring.TYPE_IDX[bossTypes[1]] ?? -1) : -1;
    const flatChart = env.flatChart;
    // 基准阶段：Rank III（最能体现高阶首领爆发伤害与 AOE 生存压力）
    const benchBoss = buildBlocBossAtStep(bossCfg.id, { lv: 100, r: 3 }, tasteKey);
    const bossMoves = bossCfg.moves.map(([slug, typeKey, isPhys, power, isSpread]) => {
      const tIdx = scoring.TYPE_IDX[typeKey] ?? 0;
      const stab = (tIdx === bossT0 || tIdx === bossT1) ? 1.5 : 1;
      return { slug, typeKey, tIdx, isPhys: Boolean(isPhys), power, isSpread: Boolean(isSpread), stab };
    });
    const bossInterval = bb.bossS / (tasteKey === 'spe' ? (1 + bb.likeBonus) : 1);

    // 1. 全量电脑解析预筛：预期 DPS × 预期存活秒数（自动识别防/特防口味与 AOE 暴毙风险）
    const scored = allUnits.map((u) => {
      const mv = pickBlocBestMove(u, bossT0, bossT1, flatChart);
      let dps = 0;
      if (mv) {
        const off = mv.isPhys ? u.realStats.atk : u.realStats.spa;
        const def = mv.isPhys ? benchBoss.def : benchBoss.spd;
        const hitDmg = blocDmgFormula(u.level || 100, mv.power, off, def) * mv.stab * mv.eff * 0.925 * (1 + 0.5 / 16) * bb.teamK;
        dps = hitDmg / bb.hitS + (hitDmg * bb.specialX) / bb.specialS;
      }
      let avgHitTaken = 0;
      for (const bm of bossMoves) {
        const eff = scoring.effFlat(flatChart, bm.tIdx, u.t0, u.t1);
        if (eff <= 0) continue;
        const bOff = bm.isPhys ? benchBoss.atk : benchBoss.spa;
        const aDef = bm.isPhys ? u.realStats.def : u.realStats.spd;
        const raw = blocDmgFormula(benchBoss.level, bm.power, bOff, aDef) * bm.stab * eff * 0.925 * bb.bossK;
        // AOE 必中（×0.5），单体 10 人均摊（×0.12 含减员放大）
        avgHitTaken += bm.isSpread ? (raw * bb.spreadX) : (raw * 0.12);
      }
      const inDps = (avgHitTaken / bossMoves.length) / bossInterval;
      const estSurv = Math.min(bb.riposteS, u.realStats.hp / Math.max(0.5, inDps));
      // 存活至 150s 稳定分 + 额外生存余量，防脆皮第 40s 暴毙
      const estDmg = dps * estSurv * (estSurv >= bb.riposteS ? 1.04 : 0.95);
      return { u, dps, estSurv, estDmg };
    });

    const byEst = [...scored].sort((a, b) => b.estDmg - a.estDmg);
    const byDps = [...scored].sort((a, b) => b.dps - a.dps);
    const seen = new Set();
    const shortlist = [];
    const addU = (u) => { if (!seen.has(u.unitKey)) { seen.add(u.unitKey); shortlist.push(u); } };
    for (const x of byEst.slice(0, 22)) addU(x.u);
    for (const x of byDps.slice(0, 8)) addU(x.u);

    // 2. 贪心选取 10 人合法首发（严格遵守每队限 1 超级 + single + TEAM_APART）
    const targetSize = Math.min(bb.teamSize, allUnits.length);
    const team = [];
    const used = new Set();
    for (const item of byEst) {
      if (team.length >= targetSize) break;
      const next = [...team, item.u];
      if (!pcBox.isValidTeam(next, env, strictNoDup)) continue;
      team.push(item.u);
      used.add(item.u.unitKey);
    }

    // 3. 真实 150 秒时间轴精修（直接用 4 轮实机时间轴验证替补/超级换人是否真涨伤害！）
    if (team.length >= 2) {
      let bestDmg = simulateBlocBoss(team, bossCfg, tasteKey, env, 4).avgDmg;
      const unused = shortlist.filter((u) => !used.has(u.unitKey)).slice(0, 10);
      // 优先检查队内最弱输出/早死位与 Mega 位的替换
      const initSim = simulateBlocBoss(team, bossCfg, tasteKey, env, 4);
      const weakOrder = initSim.members
        .map((m, idx) => ({ idx, dmg: m.avgDmg, isMega: m.unit.entry.isMega }))
        .sort((a, b) => a.dmg - b.dmg);
      const checkPositions = [...new Set([
        ...weakOrder.slice(0, 4).map((x) => x.idx),
        ...weakOrder.filter((x) => x.isMega).map((x) => x.idx),
      ])];

      for (const pos of checkPositions) {
        const oldU = team[pos];
        let bestSwap = null;
        let bestSc = bestDmg * 1.003; // 至少提升 0.3% 才换，避开随机抖动
        for (const cand of unused) {
          if (used.has(cand.unitKey)) continue;
          team[pos] = cand;
          if (pcBox.isValidTeam(team, env, strictNoDup)) {
            const sc = simulateBlocBoss(team, bossCfg, tasteKey, env, 4).avgDmg;
            if (sc > bestSc) { bestSc = sc; bestSwap = cand; }
          }
        }
        if (bestSwap) {
          team[pos] = bestSwap;
          used.delete(oldU.unitKey);
          used.add(bestSwap.unitKey);
          bestDmg = bestSc;
        } else {
          team[pos] = oldU;
        }
      }
    }

    const sim = simulateBlocBoss(team, bossCfg, tasteKey, env, simRuns);
    if (sim) {
      sim.members.sort((a, b) => b.avgDmg - a.avgDmg);
    }
    return { bossCfg, sim, unitCount: allUnits.length };
  }

  // ==================== DOM 渲染 ====================
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null && text !== '') node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function makeTypeBadge(type) {
    if (!type) return el('span', '', 'type-badge');
    const node = el('span', type.name, 'type-badge');
    node.style.setProperty('--type', type.color);
    return node;
  }

  function formatTasteBadge(meta) {
    if (!meta?.up) return '';
    return Object.entries(meta.up).map(([k, v]) => `${TASTE_LABELS[k] || k}+${Math.round(v)}`).join('/');
  }

  function renderCandyView() {
    // 18 属性按钮条
    const typeBar = $('candy-type-pills');
    typeBar.replaceChildren();
    for (const tk of CANDY_TYPE_ORDER) {
      const t = typeByKey.get(tk);
      if (!t) continue;
      const btn = el('button', t.name, 'btn compact candy-type-btn' + (tk === candyType ? ' active' : ''));
      btn.type = 'button';
      btn.style.setProperty('--type', t.color);
      btn.onclick = () => {
        candyType = tk;
        candyDeepRuns = 16;
        saveDailyState();
        renderCandyView();
      };
      typeBar.append(btn);
    }

    const exclBtn = $('candy-btn-clear-excl');
    exclBtn.hidden = candyExcluded.size === 0;
    exclBtn.textContent = candyExcluded.size > 0 ? `↺ 恢复已排除 (${candyExcluded.size})` : '↺ 恢复已排除';

    const deepBtn = $('candy-btn-deep-sim');
    deepBtn.textContent = candyDeepRuns >= 40 ? '⚡ 已深度验算 (40轮)' : '⚡ 深度模拟 (40轮)';

    const res = computeCandyTeam(candyType, candyMaxDex, candyStrictNoDup, candyDeepRuns);
    const tMeta = typeByKey.get(candyType);
    const emptyEl = $('candy-empty-notice');
    const mainEl = $('candy-main-wrap');
    if (res.unitCount === 0) {
      emptyEl.hidden = false;
      mainEl.hidden = true;
      return;
    }
    emptyEl.hidden = true;
    mainEl.hidden = false;

    // 摘要 + 高危复合属性陷阱提示
    const trapHtml = res.traps.length
      ? res.traps.map((tr) => {
          const st = typeByKey.get(tr.subType);
          return `<span class="daily-trap-chip" style="--type:${st?.color || '#64748b'}">${tMeta.name}+${st?.name || tr.subType} (${tr.count}只：${tr.sample.join('、')})</span>`;
        }).join('')
      : '<span class="section-sub">本属性几乎全为纯单属性敌人，按克制强攻即可。</span>';

    $('candy-pool-traps').innerHTML = `
      <div class="daily-trap-head">
        <strong>⚠️ 「${tMeta.name}」属性完整敌池共 ${res.pool.length} 只（已避开游戏内置仅看 Top 10 高种族值的盲区）</strong>
        <span class="section-sub">每层随机 6 只 · 每 5 层营地满血恢复 · 60 层起每 5 层升 1 阶 · 80 层后每层 +4%</span>
      </div>
      <div class="daily-trap-list">${trapHtml}</div>
    `;

    const sim = res.sim;
    $('candy-summary').textContent = sim
      ? `已为「${tMeta.name}」糖果工厂规划最优 6 人联防队（${sim.runs} 轮实机模拟均层 ~${Math.round(sim.avg)} 层 · 中位 ${sim.med} 层 · [${sim.p25}–${sim.p75}]` +
        (sim.topKillers.length ? ` · 常见高危敌怪：${sim.topKillers.join(' / ')}` : '') + '）'
      : '暂无可用宝可梦';

    const grid = $('candy-picks-grid');
    grid.replaceChildren();
    res.picks.forEach(({ unit, sharePct, handledSample }, idx) => {
      const card = el('div', '', 'daily-pick-card');
      const mainBtn = el('button', '', 'dispatch-pick-main');
      mainBtn.type = 'button';
      mainBtn.onclick = () => openProfile(unit.entry.id);

      const tags = el('div', '', 'dispatch-pick-tags');
      if (unit.entry.isMega) tags.append(el('span', '⚡超级', 'dp-tag dp-mega'));
      tags.append(el('span', unit.shiny ? '✨异色' : '普通', 'dp-tag ' + (unit.shiny ? 'dp-shiny' : '')));
      tags.append(el('span', `★${unit.rank}`, 'dp-tag dp-rank'));
      if (unit.level < 100) tags.append(el('span', `Lv.${unit.level}`, 'dp-tag'));
      const tTxt = formatTasteBadge(unit.meta);
      if (tTxt) tags.append(el('span', `🍬${tTxt}`, 'dp-tag dp-sim'));
      tags.append(el('span', `对位 ${sharePct}%`, 'dp-tag dp-guard'));

      const nameBox = el('div', '', 'dispatch-pick-namebox');
      nameBox.append(
        el('strong', `${idx + 1}. ${unit.entry.name}${unit.shiny ? ' ✨' : ''}`),
        tags,
        el('div', handledSample.length ? `主克代表：${handledSample.join('、')}` : '联防替补位', 'daily-pick-sub')
      );

      mainBtn.append(createSprite(unit.entry.id, 'sm'), nameBox);

      const excl = el('button', '🚫', 'dispatch-excl-btn');
      excl.type = 'button';
      excl.title = `暂时排除「${unit.entry.name}${unit.shiny ? ' (异色)' : ' (普通)'}」并重新规划`;
      excl.onclick = (e) => {
        e.stopPropagation();
        candyExcluded.add(unit.unitKey);
        candyDeepRuns = 16;
        renderCandyView();
        showToast(`已暂时排除 ${unit.entry.name}，已重新规划糖果工厂 6 人队`);
      };

      card.append(mainBtn, excl);
      grid.append(card);
    });
  }

  function renderBlocView() {
    const bb = engData.blocBoss;
    if (!bb) return;

    // 首领下拉 & 口味按钮条
    const sel = $('bloc-boss-select');
    if (sel.options.length === 0) {
      for (const b of bb.bosses) {
        const entry = pokemonById.get(b.id);
        if (!entry) continue;
        const tNames = entry.slots.map((s) => typeById.get(s)?.name || '').join('/');
        const hasAoe = b.moves.some((m) => m[4]);
        sel.add(new Option(`${entry.name} (${tNames})${hasAoe ? ' · ⚠️含AOE' : ''}`, String(b.id)));
      }
    }
    sel.value = String(blocBossId);

    const tasteBar = $('bloc-taste-pills');
    tasteBar.replaceChildren();
    for (const tm of TASTE_MODES) {
      const btn = el('button', `${tm.icon} ${tm.name}`, 'btn compact' + (tm.key === blocTaste ? ' active' : ''));
      btn.type = 'button';
      btn.title = `${tm.cube} · ${tm.tip}`;
      btn.onclick = () => {
        blocTaste = tm.key;
        blocDeepRuns = 12;
        saveDailyState();
        renderBlocView();
      };
      tasteBar.append(btn);
    }

    const exclBtn = $('bloc-btn-clear-excl');
    exclBtn.hidden = blocExcluded.size === 0;
    exclBtn.textContent = blocExcluded.size > 0 ? `↺ 恢复已排除 (${blocExcluded.size})` : '↺ 恢复已排除';

    const deepBtn = $('bloc-btn-deep-sim');
    deepBtn.textContent = blocDeepRuns >= 30 ? '⚡ 已深度验算 (30轮)' : '⚡ 深度模拟 (30轮)';

    const res = computeBlocBossTeam(blocBossId, blocTaste, blocStrictNoDup, blocDeepRuns);
    const bossEntry = pokemonById.get(res.bossCfg.id);
    const tasteMeta = TASTE_MODES.find((t) => t.key === blocTaste);

    // 首领情报卡
    const infoCard = $('bloc-boss-intel');
    infoCard.replaceChildren();
    const bLeft = el('div', '', 'bloc-boss-head');
    bLeft.append(createSprite(bossEntry.id));
    const bText = el('div');
    const tRow = el('div', '', 'types-row');
    for (const s of bossEntry.slots) tRow.append(makeTypeBadge(typeById.get(s)));
    tRow.append(el('span', `${tasteMeta.icon} ${tasteMeta.name}（${tasteMeta.cube}）`, 'dp-tag dp-shiny'));
    bText.append(
      el('strong', `今日首领：${bossEntry.name}（150 秒 10 人同场竞速 · 不看我方速度）`),
      tRow,
      el('div', tasteMeta.tip, 'section-sub')
    );
    bLeft.append(bText);

    const mRow = el('div', '', 'bloc-moves-row');
    for (const [slug, tKey, isPhys, power, isSpread] of res.bossCfg.moves) {
      const tm = typeByKey.get(tKey);
      const chip = el('span', `${getMoveZh(slug)} · ${tm?.name || tKey}${isPhys ? '物' : '特'} ${power}${isSpread ? ' ⚡全队AOE' : ' 单体'}`, 'bloc-move-chip' + (isSpread ? ' is-aoe' : ''));
      chip.style.setProperty('--type', tm?.color || '#64748b');
      mRow.append(chip);
    }
    infoCard.append(bLeft, mRow);

    const emptyEl = $('bloc-empty-notice');
    const mainEl = $('bloc-main-wrap');
    if (res.unitCount === 0 || !res.sim) {
      emptyEl.hidden = false;
      mainEl.hidden = true;
    } else {
      emptyEl.hidden = true;
      mainEl.hidden = false;
      const sim = res.sim;
      $('bloc-summary').textContent =
        `150 秒 10 人最优竞速队（${sim.runs} 轮实机时间轴验算）：预计击破 ${sim.medStepLabel}（下阶段剩余约 ${sim.avgRemPct}% 血）· 预计总伤 ${formatDamage(sim.avgDmg)} · 预计掉落 ${num1.format(sim.avgBlocks)} 个方块` +
        (sim.avgRb > 0 ? ` + ${num1.format(sim.avgRb)} 颗神奇糖` : '') +
        ` · 终场存活 ${num1.format(sim.avgAliveEnd)}/${sim.members.length} 只`;

      const grid = $('bloc-picks-grid');
      grid.replaceChildren();
      sim.members.forEach((m, idx) => {
        const u = m.unit;
        const card = el('div', '', 'daily-pick-card' + (m.avgSurvS < 135 ? ' is-fragile' : ''));
        const mainBtn = el('button', '', 'dispatch-pick-main');
        mainBtn.type = 'button';
        mainBtn.onclick = () => openProfile(u.entry.id);

        const tags = el('div', '', 'dispatch-pick-tags');
        if (u.entry.isMega) tags.append(el('span', '⚡超级', 'dp-tag dp-mega'));
        tags.append(el('span', u.shiny ? '✨异色' : '普通', 'dp-tag ' + (u.shiny ? 'dp-shiny' : '')));
        tags.append(el('span', `★${u.rank}`, 'dp-tag dp-rank'));
        if (u.level < 100) tags.append(el('span', `Lv.${u.level}`, 'dp-tag'));
        const tTxt = formatTasteBadge(u.meta);
        if (tTxt) tags.append(el('span', `🍬${tTxt}`, 'dp-tag dp-sim'));
        if (m.move) {
          tags.append(el('span', `${getMoveZh(m.move.slug)} ×${num1.format(m.move.eff)}`, 'dp-tag'));
        }
        const survTag = el(
          'span',
          m.avgSurvS >= 149 ? '存活 150s' : `约 ${Math.round(m.avgSurvS)}s 阵亡`,
          'dp-tag ' + (m.avgSurvS < 135 ? 'dp-warn' : 'dp-guard')
        );
        tags.append(survTag);

        const nameBox = el('div', '', 'dispatch-pick-namebox');
        nameBox.append(
          el('strong', `${idx + 1}. ${u.entry.name}${u.shiny ? ' ✨' : ''}`),
          tags,
          el('div', `预计贡献 ${formatDamage(m.avgDmg)} 伤害（占全队 ${m.dmgSharePct}%）`, 'daily-pick-sub')
        );

        mainBtn.append(createSprite(u.entry.id, 'sm'), nameBox, el('span', `${m.dmgSharePct}%`, 'dispatch-pick-power'));

        const excl = el('button', '🚫', 'dispatch-excl-btn');
        excl.type = 'button';
        excl.title = `暂时排除「${u.entry.name}${u.shiny ? ' (异色)' : ' (普通)'}」并重新规划`;
        excl.onclick = (e) => {
          e.stopPropagation();
          blocExcluded.add(u.unitKey);
          blocDeepRuns = 12;
          renderBlocView();
          showToast(`已暂时排除 ${u.entry.name}，已重新规划宝可方块首领 10 人队`);
        };

        card.append(mainBtn, excl);
        grid.append(card);
      });
    }

    // 16 只首领速查表（点击即可切换）
    const roster = $('bloc-boss-roster');
    roster.replaceChildren();
    for (const b of bb.bosses) {
      const entry = pokemonById.get(b.id);
      if (!entry) continue;
      const aoeMoves = b.moves.filter((m) => m[4]).map((m) => getMoveZh(m[0]));
      const btn = el('button', '', 'bloc-roster-card' + (b.id === blocBossId ? ' active' : ''));
      btn.type = 'button';
      btn.onclick = () => {
        blocBossId = b.id;
        blocDeepRuns = 12;
        saveDailyState();
        renderBlocView();
        $('bloc-boss-intel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
      const meta = el('div', '', 'bloc-roster-meta');
      const tr = el('div', '', 'types-row');
      for (const s of entry.slots) tr.append(makeTypeBadge(typeById.get(s)));
      meta.append(
        el('strong', entry.name),
        tr,
        el('div', aoeMoves.length ? `⚠️ AOE：${aoeMoves.join(' / ')}` : '仅单体招式（生存压力较低）', 'bloc-roster-note')
      );
      btn.append(createSprite(entry.id, 'sm'), meta);
      roster.append(btn);
    }
  }

  function renderDailyTab() {
    for (const btn of document.querySelectorAll('[data-daily-sub]')) {
      btn.classList.toggle('active', btn.dataset.dailySub === dailySub);
    }
    $('daily-sub-candy').hidden = dailySub !== 'candy';
    $('daily-sub-bloc').hidden = dailySub !== 'bloc';
    if (dailySub === 'candy') renderCandyView();
    else renderBlocView();
  }

  function initDailyTab() {
    loadDailyState();

    for (const btn of document.querySelectorAll('[data-daily-sub]')) {
      btn.onclick = () => {
        dailySub = btn.dataset.dailySub;
        saveDailyState();
        renderDailyTab();
      };
    }

    // Candy Factory controls
    $('candy-region-select').value = String(candyMaxDex);
    $('candy-region-select').onchange = (e) => {
      candyMaxDex = Number(e.target.value) || 721;
      candyDeepRuns = 16;
      saveDailyState();
      renderCandyView();
    };
    $('candy-no-dup').checked = candyStrictNoDup;
    $('candy-no-dup').onchange = (e) => {
      candyStrictNoDup = e.target.checked;
      candyDeepRuns = 16;
      saveDailyState();
      renderCandyView();
    };
    $('candy-btn-deep-sim').onclick = () => {
      candyDeepRuns = 40;
      renderCandyView();
      showToast('已完成 40 轮糖果工厂实机蒙特卡洛深度验算');
    };
    $('candy-btn-clear-excl').onclick = () => {
      candyExcluded.clear();
      candyDeepRuns = 16;
      renderCandyView();
      showToast('已恢复糖果工厂全部暂时排除的个体');
    };
    $('candy-btn-open-box').onclick = () => switchTab('tab-box');
    $('candy-btn-preset').onclick = () => pcBox.loadStarterBox();

    // Bloc Boss controls
    $('bloc-boss-select').onchange = (e) => {
      blocBossId = Number(e.target.value) || 143;
      blocDeepRuns = 12;
      saveDailyState();
      renderBlocView();
    };
    $('bloc-no-dup').checked = blocStrictNoDup;
    $('bloc-no-dup').onchange = (e) => {
      blocStrictNoDup = e.target.checked;
      blocDeepRuns = 12;
      saveDailyState();
      renderBlocView();
    };
    $('bloc-btn-deep-sim').onclick = () => {
      blocDeepRuns = 30;
      renderBlocView();
      showToast('已完成 30 轮 150 秒宝可方块首领深度时间轴验算');
    };
    $('bloc-btn-clear-excl').onclick = () => {
      blocExcluded.clear();
      blocDeepRuns = 12;
      renderBlocView();
      showToast('已恢复宝可方块首领全部暂时排除的个体');
    };
    $('bloc-btn-open-box').onclick = () => switchTab('tab-box');
    $('bloc-btn-preset').onclick = () => pcBox.loadStarterBox();

    // 快捷跳转按钮（来自挂机刷取 & 口味/方块页签）
    const jumpCandy = $('farm-btn-jump-candy');
    if (jumpCandy) {
      jumpCandy.onclick = () => {
        dailySub = 'candy';
        saveDailyState();
        switchTab('tab-daily');
        renderDailyTab();
      };
    }
    const jumpBloc = $('taste-btn-jump-bloc');
    if (jumpBloc) {
      jumpBloc.onclick = () => {
        dailySub = 'bloc';
        saveDailyState();
        switchTab('tab-daily');
        renderDailyTab();
      };
    }

    pcBox.onBoxChange(() => renderDailyTab());
    renderDailyTab();
  }

  window.PCDaily = {
    refresh: renderDailyTab,
    computeCandyTeam,
    simulateCandyFloors,
    computeBlocBossTeam,
    simulateBlocBoss,
  };

  initDailyTab();
})();
