'use strict';

// 💻 宝可梦电脑 + 🤖 地下探险协同派遣引擎 v2（基于 v0.6.292 源码实机 autoSwitch 模型）
// 严格遵循 PokéCatch v0.6.292 源码规则：
// - 全员（含传说、洛托姆、超级进化）可分别拥有 1 只普通个体(n) + 1 只异色个体(s)，Rank(★0–★5) 独立养成
// - 异色加成按所属地区异色图鉴完成度计算：每满 10% +2%，最高 +20%（×1.00 ~ ×1.20）
// - 严格校验源码硬规则：每队最多 1 只超级、TEAM_APART（莱希拉姆↔焰白/捷克罗姆↔暗黑互斥）、single 多形态唯一
// - 3 人小队协同模型：复现源码 autoSwitch Oa(ally, foe) 选人换人逻辑 + 3 血条负载均衡 + 2× 神奥守卫池验算
// - 默认软优先拆分同物种（仅当收益确实更高时允许同队），亦支持勾选「严禁同物种同队」
// - 内置实机引擎蒙特卡洛模拟器（毫秒级估算每队预期推进层数与高危守卫预警）
(function () {
  const app = window.PCApp;
  const scoring = window.PCScoring;
  if (!app || !scoring) return;

  const $ = (id) => document.getElementById(id);
  const {
    TYPES, typeById, typeByKey, pokemon, pokemonById,
    weightData, guides, createSprite, openProfile, switchTab, showToast,
  } = app;

  const BOX_STORAGE_KEY = 'pokecatch-zh-box-v2';
  const LEGACY_BOX_KEY = 'pokecatch-zh-box-v1';
  const BAY_STORAGE_KEY = 'pokecatch-zh-bays-v1';
  const SHINYDEX_STORAGE_KEY = 'pokecatch-zh-shinydex-v1';
  const REGION_NAMES = ['关都', '城都', '丰缘', '神奥', '合众', '卡洛斯'];
  const RARITIES = new Map([
    ['supreme', ['至尊', 'var(--rarity-supreme)']],
    ['legendary', ['传说', 'var(--rarity-legendary)']],
    ['rare', ['稀有', 'var(--rarity-rare)']],
    ['uncommon', ['罕见', 'var(--rarity-uncommon)']],
    ['common', ['普通', 'var(--rarity-common)']],
  ]);
  const scoringTypes = new Map(TYPES.map(({ id, key }) => [id, key]));
  const num1 = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
  const num2 = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const R5_MULT = Math.pow(1.15, 5);

  const ZONES = [
    { idx: 0, key: 'volcanic', name: '火山区', en: 'Volcanic', icon: '🌋', color: '#fb923c', foes: ['fire', 'rock', 'ground'] },
    { idx: 1, key: 'flooded',  name: '浸水区', en: 'Flooded',  icon: '🌊', color: '#38bdf8', foes: ['water', 'grass', 'electric'] },
    { idx: 2, key: 'shadowy',  name: '暗影区', en: 'Shadowy',  icon: '🌑', color: '#a78bfa', foes: ['ghost', 'dark', 'poison'] },
    { idx: 3, key: 'crystal',  name: '水晶区', en: 'Crystal',  icon: '💎', color: '#60a5fa', foes: ['ice', 'psychic', 'steel'] },
    { idx: 4, key: 'tunnels',  name: '隧道区', en: 'Tunnels',  icon: '⛏️', color: '#f59e0b', foes: ['normal', 'bug', 'flying'] },
    { idx: 5, key: 'ancient',  name: '远古区', en: 'Ancient',  icon: '🏛️', color: '#facc15', foes: ['dragon', 'fighting', 'fairy'] },
  ];
  const zoneByKey = new Map(ZONES.map((z) => [z.key, z]));

  // v0.6.251 Rank 5 地下模拟榜参考标签（仅作卡片辅助角标展示，不再扭曲核心引擎算法）
  const simMap = new Map();
  const activeSimZones = guides?.undergroundGuideRank5?.zones || guides?.undergroundGuide?.zones || [];
  for (const z of activeSimZones) {
    const m = new Map();
    z.best.forEach((it, i) => m.set(it.id, { fl: it.fl, rank: i + 1, group: '综合' }));
    z.noLeg.forEach((it, i) => {
      if (!m.has(it.id)) m.set(it.id, { fl: it.fl, rank: i + 1, group: '无传说' });
    });
    (z.bestMega || []).forEach((it, i) => {
      if (!m.has(it.id)) m.set(it.id, { fl: it.fl, rank: i + 1, group: '超级' });
    });
    simMap.set(z.key, m);
  }

  function canHaveShiny(entry) {
    return Boolean(entry);
  }

  function getRegionGen(entry) {
    if (!entry) return 1;
    const base = entry.baseId ? pokemonById.get(entry.baseId) : null;
    const g = base ? base.generation : entry.generation;
    return Math.max(1, Math.min(6, g || 1));
  }

  let shinyDexPct = [50, 50, 50, 50, 50, 50];

  function getShinyBonusFactor(entry) {
    const pct = shinyDexPct[getRegionGen(entry) - 1] ?? 50;
    const steps = Math.max(0, Math.min(10, Math.floor(pct / 10)));
    return 1 + steps * 0.02;
  }

  function saveShinyDex() {
    try { localStorage.setItem(SHINYDEX_STORAGE_KEY, JSON.stringify(shinyDexPct)); } catch {}
    window.PCApp?.syncShinyDex?.(shinyDexPct);
  }

  function clampRank(val) {
    return Math.max(0, Math.min(5, Math.round(Number(val) || 0)));
  }

  // ==================== 状态与持久化 ====================
  let box = {};
  let boxView = 'owned';
  let boxLimit = 60;

  let bayConfigs = ['flooded', 'volcanic', 'crystal', 'tunnels'];
  let dispatchView = 'bays';
  let teamSize = 3;
  let strictNoDupSpecies = false; // 默认 false = 软优先拆分同物种
  let deepSimRuns = 16; // 默认 16 轮确定性快速验算，点击深度验算切 60 轮
  const excludedUnitKeys = new Set();
  const excludeHistory = [];
  let currentDispatchedKeys = [];
  let lastComputedTeams = [];

  function excludeUnits(keys, toastMsg) {
    const added = [];
    for (const k of keys) {
      if (!excludedUnitKeys.has(k)) {
        excludedUnitKeys.add(k);
        added.push(k);
      }
    }
    if (!added.length) return;
    excludeHistory.push(added);
    deepSimRuns = 16;
    renderDispatchPanel();
    if (toastMsg) showToast(toastMsg);
  }

  function sanitizeBoxData(rawObj) {
    const clean = {};
    if (!rawObj || typeof rawObj !== 'object') return clean;
    for (const [k, v] of Object.entries(rawObj)) {
      const id = Number(k);
      const entry = pokemonById.get(id);
      if (!entry || !v || typeof v !== 'object') continue;
      const allowS = canHaveShiny(entry);
      const rec = {};
      if ('n' in v || 's' in v) {
        if (v.n && typeof v.n === 'object') rec.n = { rank: clampRank(v.n.rank) };
        if (allowS && v.s && typeof v.s === 'object') rec.s = { rank: clampRank(v.s.rank) };
      } else {
        const r = clampRank(v.rank);
        if (v.shiny && allowS) rec.s = { rank: r };
        else rec.n = { rank: r };
      }
      if (rec.n || rec.s) clean[id] = rec;
    }
    return clean;
  }

  function loadBox() {
    try {
      const rawV2 = localStorage.getItem(BOX_STORAGE_KEY);
      if (rawV2) {
        box = sanitizeBoxData(JSON.parse(rawV2));
      } else {
        const rawV1 = localStorage.getItem(LEGACY_BOX_KEY);
        if (rawV1) {
          box = sanitizeBoxData(JSON.parse(rawV1));
          saveBox();
        }
      }
    } catch {}
    try {
      const rawBays = localStorage.getItem(BAY_STORAGE_KEY);
      if (rawBays) {
        const parsed = JSON.parse(rawBays);
        if (Array.isArray(parsed.bays) && parsed.bays.length === 4) {
          bayConfigs = parsed.bays.map((k) => (k === '' || zoneByKey.has(k) ? k : ''));
        }
        if ([1, 2, 3].includes(parsed.teamSize)) teamSize = parsed.teamSize;
        if (typeof parsed.strictNoDupSpecies === 'boolean') strictNoDupSpecies = parsed.strictNoDupSpecies;
      }
    } catch {}
    try {
      const rawSd = localStorage.getItem(SHINYDEX_STORAGE_KEY);
      if (rawSd) {
        const arr = JSON.parse(rawSd);
        if (Array.isArray(arr) && arr.length === 6) {
          shinyDexPct = arr.map((v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0))));
        }
      }
    } catch {}
    if (Object.keys(box).length === 0) boxView = 'quick';
  }

  function saveBox() {
    try { localStorage.setItem(BOX_STORAGE_KEY, JSON.stringify(box)); } catch {}
  }

  function saveBays() {
    try {
      localStorage.setItem(BAY_STORAGE_KEY, JSON.stringify({
        bays: bayConfigs,
        teamSize,
        strictNoDupSpecies,
      }));
    } catch {}
  }

  // ==================== 真实引擎单卡评估与对位向量缓存 ====================
  function getMultiplier(rank, shiny, entry = null) {
    const sFactor = shiny ? (entry ? getShinyBonusFactor(entry) : 1.10) : 1.00;
    return sFactor * Math.pow(1.15, rank);
  }

  function getEnv() {
    return scoring.ensureCompiledEnv(weightData, scoringTypes);
  }

  let baseReferenceScore = 400;
  function computeReferenceScore() {
    const env = getEnv();
    const weights = app.getUndergroundWeights ? app.getUndergroundWeights() : scoring.defaultWeights.underground;
    let best = 0;
    // 用原始盖欧卡(73821)与焰白酋雷姆(64602)等基准快速校准 100 分参考线
    for (const id of [73821, 382, 64602, 64601, 73831, 483]) {
      const entry = pokemonById.get(id);
      const profile = weightData.profiles[id];
      if (!entry || !profile) continue;
      const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
      const res = scoring.weightedScore('underground', weights, entry.stats, profile, weightData.chart, defendingTypes, id, weightData, scoringTypes);
      if (res.score > best) best = res.score;
    }
    baseReferenceScore = best || 400;
    return env;
  }

  function evaluatePokemonForUnderground(entry, rank = 0, shiny = false) {
    const profile = weightData.profiles[entry.id];
    if (!profile) return null;
    const isShiny = Boolean(shiny && canHaveShiny(entry));
    const weights = app.getUndergroundWeights ? app.getUndergroundWeights() : scoring.defaultWeights.underground;
    const mult = getMultiplier(rank, isShiny, entry);
    const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
    const t0 = scoring.TYPE_IDX[defendingTypes[0]] ?? 0;
    const t1 = defendingTypes[1] ? (scoring.TYPE_IDX[defendingTypes[1]] ?? -1) : -1;
    const moves = scoring.getCompactMoves(profile[4], t0, t1);
    const realStats = scoring.calcRealStats(entry.stats, mult, weights, 1);

    // 复用 scoring.js v2 真实敌池单卡评分（用于电脑卡片展示与六区榜）
    const scaledBaseStats = entry.stats.map((s) => s * (mult / R5_MULT));
    const res = scoring.weightedScore('underground', weights, scaledBaseStats, profile, weightData.chart, defendingTypes, entry.id, weightData, scoringTypes);

    const zones = ZONES.map((z) => {
      const zRes = res.zones[z.idx];
      const power = baseReferenceScore > 0 ? (100 * zRes.score / baseReferenceScore) : zRes.score;
      const sim = simMap.get(z.key)?.get(entry.id) || null;
      return {
        zoneKey: z.key,
        zoneIdx: z.idx,
        power,
        rawScore: zRes.score,
        soloScore: zRes.soloScore ?? zRes.score,
        specScore: zRes.specScore ?? zRes.score,
        weaknessFactor: zRes.weaknessFactor,
        sim,
      };
    });

    const bestZone = zones.reduce((a, b) => (b.power > a.power ? b : a));
    const avgPower = zones.reduce((s, z) => s + z.power, 0) / zones.length;
    return {
      entry,
      id: entry.id,
      speciesId: entry.baseId ?? entry.id,
      rank,
      shiny: isShiny,
      variant: isShiny ? 's' : 'n',
      unitKey: `${entry.id}:${isShiny ? 's' : 'n'}`,
      mult,
      t0,
      t1,
      types: defendingTypes,
      moves,
      realStats,
      zones,
      bestZone,
      avgPower,
      matchups: {},
    };
  }

  function getAllOwnedUnits(ignoreExcluded = false) {
    const units = [];
    for (const [idStr, rec] of Object.entries(box)) {
      const id = Number(idStr);
      const entry = pokemonById.get(id);
      if (!entry) continue;
      if (rec.n) {
        const key = `${id}:n`;
        if (ignoreExcluded || !excludedUnitKeys.has(key)) {
          const ev = evaluatePokemonForUnderground(entry, rec.n.rank, false);
          if (ev) units.push(ev);
        }
      }
      if (rec.s && canHaveShiny(entry)) {
        const key = `${id}:s`;
        if (ignoreExcluded || !excludedUnitKeys.has(key)) {
          const ev = evaluatePokemonForUnderground(entry, rec.s.rank, true);
          if (ev) units.push(ev);
        }
      }
    }
    return units;
  }

  // 为指定活跃区域预计算每个个体的完整 wild + 2×guard 对位向量（供 autoSwitch 协同与蒙特卡洛共用）
  function attachZoneMatchups(units, zoneKeys) {
    const env = getEnv();
    if (!env) return;
    const flatChart = env.flatChart;
    for (const zk of zoneKeys) {
      const pool = env.ugZones[zk];
      if (!pool) continue;
      const W = pool.wild.length;
      const G = pool.guard.length;
      for (let uIdx = 0; uIdx < units.length; uIdx++) {
        const u = units[uIdx];
        if (u.matchups[zk]) continue;
        const wOa = new Float32Array(W);
        const wWear = new Float32Array(W);
        for (let i = 0; i < W; i++) {
          const m = scoring.fast1v1Metrics(u.realStats, u.t0, u.t1, u.moves, pool.wild[i], flatChart, 0.9);
          wOa[i] = m.oa;
          wWear[i] = m.wear;
        }
        const gOa = new Float32Array(G);
        const gWear = new Float32Array(G);
        const gCap = new Float32Array(G);
        for (let j = 0; j < G; j++) {
          const m = scoring.fast1v1Metrics(u.realStats, u.t0, u.t1, u.moves, pool.guard[j], flatChart, 0.9);
          gOa[j] = m.oa;
          gWear[j] = m.wear;
          gCap[j] = Math.pow(2, Math.max(-4, Math.min(3, m.oa)));
        }
        u.matchups[zk] = { wOa, wWear, gOa, gWear, gCap };
      }
    }
  }

  // ==================== 源码硬规则校验（v0.6.292 TEAM_APART + single + 1 Mega） ====================
  function isTeamApartConflict(idA, idB, env) {
    const pairs = env?.teamApart || [[643, [64602]], [644, [64601]]];
    for (let i = 0; i < pairs.length; i++) {
      const [a, list] = pairs[i];
      if ((idA === a && list.includes(idB)) || (idB === a && list.includes(idA))) return true;
    }
    return false;
  }

  function isValidTeam(teamUnits, env, noDupSpecies = false) {
    let megaCount = 0;
    const singles = new Set();
    const species = noDupSpecies ? new Set() : null;
    const singleMap = env?.singleMap || {};
    for (let i = 0; i < teamUnits.length; i++) {
      const u = teamUnits[i];
      if (u.entry.isMega) {
        megaCount++;
        if (megaCount > 1) return false;
      }
      const sg = singleMap[u.id];
      if (sg) {
        if (singles.has(sg)) return false;
        singles.add(sg);
      }
      if (species) {
        if (species.has(u.speciesId)) return false;
        species.add(u.speciesId);
      }
      for (let j = 0; j < i; j++) {
        if (isTeamApartConflict(u.id, teamUnits[j].id, env)) return false;
      }
    }
    return true;
  }

  // ==================== 3 人小队 autoSwitch 协同评分引擎 ====================
  function evalTeamSynergy(team, zoneKey, env, softDupPenalty = 0.025) {
    const k = team.length;
    if (!k) return { score: 0, wildWear: 1, guardWear: 1, shares: [], guardShares: [] };
    const pool = env.ugZones[zoneKey];
    const W = pool.wild.length;
    const G = pool.guard.length;
    const loadW = new Float64Array(k);
    const fightsW = new Int32Array(k);
    const fightsG = new Int32Array(k);
    let sumBestW = 0, sumSecW = 0, dangerW = 0;

    for (let i = 0; i < W; i++) {
      let bIdx = 0, bOa = -1e9, sIdx = -1, sOa = -1e9;
      for (let m = 0; m < k; m++) {
        const oa = team[m].matchups[zoneKey].wOa[i];
        if (oa > bOa) { sOa = bOa; sIdx = bIdx; bOa = oa; bIdx = m; }
        else if (oa > sOa) { sOa = oa; sIdx = m; }
      }
      const bw = team[bIdx].matchups[zoneKey].wWear[i];
      const sw = sIdx >= 0 ? team[sIdx].matchups[zoneKey].wWear[i] : bw;
      loadW[bIdx] += bw;
      fightsW[bIdx]++;
      sumBestW += bw;
      sumSecW += sw;
      if (bw > 0.25) dangerW += (bw - 0.25);
    }
    const avgBestW = sumBestW / W;
    const avgSecW = sumSecW / W;
    const avgDangerW = dangerW / W;
    let maxLoadW = 0;
    for (let m = 0; m < k; m++) if (loadW[m] > maxLoadW) maxLoadW = loadW[m];
    const bottleneckW = maxLoadW / W;

    let sumBestG = 0;
    const gCeils = new Float64Array(G);
    for (let j = 0; j < G; j++) {
      let bIdx = 0, bOa = -1e9;
      let relayCap = 0;
      for (let m = 0; m < k; m++) {
        const gm = team[m].matchups[zoneKey];
        const oa = gm.gOa[j];
        if (oa > bOa) { bOa = oa; bIdx = m; }
        relayCap += gm.gCap[j];
      }
      const bw = team[bIdx].matchups[zoneKey].gWear[j];
      fightsG[bIdx]++;
      sumBestG += bw;
      const relayLog = Math.log2(Math.max(0.05, relayCap));
      gCeils[j] = 0.65 * relayLog + 0.35 * Math.min(2.0, bOa);
    }
    const avgBestG = sumBestG / G;
    gCeils.sort(); // 升序：最易团灭的高危守卫排在最前
    const worst1G = gCeils[0];
    const worst3G = (gCeils[0] + gCeils[Math.min(1, G - 1)] + gCeils[Math.min(2, G - 1)]) / 3;
    let avgGCeil = 0;
    for (let j = 0; j < G; j++) avgGCeil += gCeils[j];
    avgGCeil /= G;

    // 实机物理双上限瓶颈模型：野怪跨层耗血上限 vs 2× 神奥守卫满血接力破盾上限（平滑取短板）
    const effWild = 0.42 * avgBestW + 0.30 * (bottleneckW * k * 0.55) + 0.14 * avgSecW + 0.14 * (avgDangerW * 3);
    const wildEst = Math.max(10, 148 * Math.log(1 / (effWild + 0.042) + 1) + 52);
    const satG = (x) => (x > 1.0 ? 1.0 + 0.20 * (x - 1.0) : x);
    const gVal = 0.50 * satG(worst3G) + 0.25 * satG(worst1G) + 0.25 * satG(avgGCeil);
    const guardEst = Math.max(10, 290 + 115 * gVal + 32 / (avgBestG + 0.30));
    const smoothT = 28;
    const minEst = Math.min(wildEst, guardEst);
    const bottleneckEst = minEst - smoothT * Math.log(Math.exp((minEst - wildEst) / smoothT) + Math.exp((minEst - guardEst) / smoothT));
    const sizeFactor = k === 3 ? 1.0 : k === 2 ? 0.72 : 0.44;
    let score = Math.max(1, sizeFactor * (0.86 * bottleneckEst + 0.09 * wildEst + 0.05 * guardEst));

    // 默认软优先拆分同物种（仅 2.5% 微调：协同明显更高时仍允许同队，否则自然拆到不同队伍）
    if (softDupPenalty > 0 && k > 1) {
      let dups = 0;
      for (let a = 0; a < k; a++) {
        for (let b = a + 1; b < k; b++) {
          if (team[a].speciesId === team[b].speciesId) dups++;
        }
      }
      if (dups > 0) score *= (1 - dups * softDupPenalty);
    }

    return {
      score,
      wildWear: avgBestW,
      guardWear: avgBestG,
      shares: Array.from(fightsW, (c) => Math.round((100 * c) / W)),
      guardShares: Array.from(fightsG, (c) => Math.round((100 * c) / G)),
    };
  }

  // ==================== 浏览器内实机引擎蒙特卡洛模拟（确定性 PRNG） ====================
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    }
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

  function simulateTeamFloors(team, zoneKey, env, runs = 16, startFloor = 150) {
    const k = team.length;
    if (!k || !env?.ugZones?.[zoneKey]) return null;
    const pool = env.ugZones[zoneKey];
    const flatChart = env.flatChart;
    const seedKey = `${zoneKey}|${runs}|${team.map((u) => `${u.unitKey}:${u.rank}:${u.mult.toFixed(3)}`).sort().join(',')}`;
    const rand = makeRng(hashSeed(seedKey));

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
      let aSt = 0, aStTurns = 0, fSt = 0, fStTurns = 0;
      let aMissed = false, fMissed = false;
      const aMv = pickMove(ally.realStats, ally.moves, foe, foe.t0, foe.t1);
      const fMv = pickMove(foe, foe.moves, ally.realStats, ally.t0, ally.t1);
      if (!aMv) return false;
      const aEff = scoring.effFlat(flatChart, aMv.tIdx, foe.t0, foe.t1);
      const aStab = (aMv.tIdx === ally.t0 || aMv.tIdx === ally.t1) ? 1.5 : 1;
      const fEff = fMv ? scoring.effFlat(flatChart, fMv.tIdx, ally.t0, ally.t1) : 0;
      const fStab = fMv && (fMv.tIdx === foe.t0 || fMv.tIdx === foe.t1) ? 1.5 : 1;

      for (let turn = 0; turn < 70 && ally.hp > 0 && fHp > 0; turn++) {
        const aSpe = ally.realStats.spe * (aSt === 4 ? 0.25 : 1);
        const fSpe = foe.spe * (fSt === 4 ? 0.25 : 1);
        const allyFirst = aSpe > fSpe || (aSpe === fSpe && rand() < 0.5);
        for (let oi = 0; oi < 2 && ally.hp > 0 && fHp > 0; oi++) {
          const isAlly = (oi === 0) ? allyFirst : !allyFirst;
          if (isAlly) {
            if (aSt === 3) { if (rand() < 0.2) aSt = 0; else continue; }
            else if (aSt === 4) { aStTurns++; if (rand() < 0.25) { if (aStTurns >= 3) aSt = 0; continue; } }
            let hit = true;
            if (aMissed) aMissed = false;
            else if (rand() * 100 > aMv.acc) { aMissed = true; hit = false; }
            if (hit) {
              const atkStat = aMv.isPhys ? ally.realStats.atk * (aSt === 1 ? 0.75 : 1) : ally.realStats.spa * (aSt === 2 ? 0.75 : 1);
              const defStat = aMv.isPhys ? foe.def : foe.spd * (fSt === 3 ? 0.75 : 1);
              const crit = rand() < (1 / 24) ? 1.5 : 1;
              const dmg = Math.max(1, Math.floor((0.84 * aMv.power * atkStat / defStat + 2) * aStab * aEff * crit * (0.85 + rand() * 0.15)));
              fHp -= dmg;
              if (fHp > 0 && !fSt && aMv.stCode) {
                const sc = aMv.stCode;
                const imm = (sc === 1 && (foe.t0 === 1 || foe.t1 === 1)) || (sc === 3 && (foe.t0 === 5 || foe.t1 === 5)) || (sc === 2 && (foe.t0 === 7 || foe.t1 === 7 || foe.t0 === 16 || foe.t1 === 16));
                if (!imm && rand() * (aMv.acc * 0.01) < aMv.stProb) { fSt = sc; fStTurns = 0; }
              }
            }
            if (aSt === 4 && aStTurns >= 3) aSt = 0;
            if (aSt === 1 || aSt === 2) { ally.hp -= Math.max(1, Math.floor(ally.realStats.hp / 8)); aStTurns++; if (aStTurns >= 5) aSt = 0; }
          } else {
            if (fSt === 3) { if (rand() < 0.2) fSt = 0; else continue; }
            else if (fSt === 4) { fStTurns++; if (rand() < 0.25) { if (fStTurns >= 3) fSt = 0; continue; } }
            let hit = Boolean(fMv && fEff > 0);
            if (hit) {
              if (fMissed) fMissed = false;
              else if (rand() * 100 > fMv.acc) { fMissed = true; hit = false; }
            }
            if (hit) {
              const atkStat = fMv.isPhys ? foe.atk * (fSt === 1 ? 0.75 : 1) : foe.spa * (fSt === 2 ? 0.75 : 1);
              const defStat = fMv.isPhys ? ally.realStats.def : ally.realStats.spd * (aSt === 3 ? 0.75 : 1);
              const crit = rand() < (1 / 24) ? 1.5 : 1;
              const rawD = Math.max(1, Math.floor((0.84 * fMv.power * atkStat / defStat + 2) * fStab * fEff * crit * (0.85 + rand() * 0.15)));
              ally.hp -= Math.max(1, Math.round(rawD * 0.9));
              if (ally.hp > 0 && !aSt && fMv.stCode) {
                const sc = fMv.stCode;
                const imm = (sc === 1 && (ally.t0 === 1 || ally.t1 === 1)) || (sc === 3 && (ally.t0 === 5 || ally.t1 === 5)) || (sc === 2 && (ally.t0 === 7 || ally.t1 === 7 || ally.t0 === 16 || ally.t1 === 16));
                if (!imm && rand() * (fMv.acc * 0.01) < fMv.stProb) { aSt = sc; aStTurns = 0; }
              }
            }
            if (fSt === 4 && fStTurns >= 3) fSt = 0;
            if (fSt === 1 || fSt === 2) { fHp -= Math.max(1, Math.floor(foe.hp / 8)); fStTurns++; if (fStTurns >= 5) fSt = 0; }
          }
        }
      }
      foe.curHp = fHp;
      return fHp <= 0;
    };

    const makeFoe = (base, mult, baseMult) => {
      const r = mult / baseMult;
      return {
        t0: base.t0, t1: base.t1, moves: base.moves, name: base.name,
        hp: base.stats.hp * r, curHp: base.stats.hp * r,
        atk: base.stats.atk * r, def: base.stats.def * r,
        spa: base.stats.spa * r, spd: base.stats.spd * r, spe: base.stats.spe * r,
      };
    };

    const floors = [];
    const killerCount = new Map();
    for (let r = 0; r < runs; r++) {
      const mons = team.map((u) => ({ ...u, hp: u.realStats.hp }));
      let reached = startFloor - 1;
      let alive = true;
      for (let fl = startFloor; fl <= 520 && alive; fl++) {
        const over = 1 + Math.max(0, fl - 350) * 0.01;
        const rProg = (fl - 100) / 50;
        const rollRank = () => {
          if (rProg >= 5) return 5;
          const hi = Math.floor(rProg) + 1;
          return rand() < (rProg % 1) ? hi : hi - 1;
        };
        const extra = fl > 250 ? 2 * Math.min(1, (fl - 250) / 150) : 0;
        const nFights = 1 + Math.floor(extra) + (rand() < (extra % 1) ? 1 : 0);

        for (let f = 0; f < nFights && alive; f++) {
          const wIdx = Math.floor(rand() * pool.wild.length);
          const foe = makeFoe(pool.wild[wIdx], Math.pow(1.15, rollRank()) * over, R5_MULT);
          while (alive) {
            let bestM = null, bestOa = -1e9;
            for (let m = 0; m < k; m++) {
              if (mons[m].hp <= 0) continue;
              const oa = mons[m].matchups[zoneKey].wOa[wIdx];
              if (oa > bestOa) { bestOa = oa; bestM = mons[m]; }
            }
            if (!bestM) { alive = false; killerCount.set(foe.name, (killerCount.get(foe.name) || 0) + 1); break; }
            if (fight1v1(bestM, foe)) break;
          }
        }
        if (!alive) break;
        if (rand() < 0.17) { for (const m of mons) m.hp = m.realStats.hp; }
        if (fl % 10 === 0) {
          for (const m of mons) m.hp = m.realStats.hp;
          const gIdx = Math.floor(rand() * pool.guard.length);
          const gRank = Math.min(5, Math.floor(rProg) + 1);
          const foe = makeFoe(pool.guard[gIdx], Math.pow(1.15, gRank) * over * 2, R5_MULT * 2);
          while (alive) {
            let bestM = null, bestOa = -1e9;
            for (let m = 0; m < k; m++) {
              if (mons[m].hp <= 0) continue;
              const oa = mons[m].matchups[zoneKey].gOa[gIdx];
              if (oa > bestOa) { bestOa = oa; bestM = mons[m]; }
            }
            if (!bestM) { alive = false; killerCount.set(`守卫·${foe.name}`, (killerCount.get(`守卫·${foe.name}`) || 0) + 1); break; }
            if (fight1v1(bestM, foe)) break;
          }
        }
        if (alive) reached = fl;
      }
      floors.push(reached);
    }
    floors.sort((a, b) => a - b);
    let topKiller = null, topKC = 0;
    for (const [kn, kc] of killerCount.entries()) {
      if (kc > topKC) { topKC = kc; topKiller = kn; }
    }
    return {
      runs,
      avg: floors.reduce((a, b) => a + b, 0) / floors.length,
      med: floors[Math.floor(floors.length / 2)],
      p25: floors[Math.floor(floors.length * 0.25)],
      p75: floors[Math.floor(floors.length * 0.75)],
      topKiller,
    };
  }

  // ==================== 多探险位全局协同优化器（贪心构建 + 跨队/替补 2-opt 迭代） ====================
  function computeOptimalDispatch(activeZoneKeys, perBayCount = 3) {
    const units = getAllOwnedUnits(false);
    const env = getEnv();
    const bayCount = activeZoneKeys.length;
    const slotCount = bayCount * perBayCount;
    const teams = activeZoneKeys.map((zk) => ({
      zoneKey: zk,
      picks: [],
      totalPower: 0,
      synergy: null,
      sim: null,
    }));
    if (!bayCount || !units.length || !env) {
      return { teams, unitCount: units.length, slotCount };
    }

    const softDupPenalty = strictNoDupSpecies ? 0 : 0.025;

    // 每个区域精选高潜力候选（合并全能前 20 + 专精前 20，不足时按该区综合战力降序补足），避免未排序截断导致遗漏高编号传说/超级
    const targetPoolSize = Math.min(units.length, Math.max(32, slotCount + 20));
    const shortlists = activeZoneKeys.map((zk) => {
      const zIdx = zoneByKey.get(zk).idx;
      const bySolo = [...units].sort((a, b) => b.zones[zIdx].soloScore - a.zones[zIdx].soloScore);
      const bySpec = [...units].sort((a, b) => b.zones[zIdx].specScore - a.zones[zIdx].specScore);
      const byPower = [...units].sort((a, b) => b.zones[zIdx].power - a.zones[zIdx].power);
      const seen = new Set();
      const merged = [];
      const addUnit = (u) => {
        if (!seen.has(u.unitKey)) { seen.add(u.unitKey); merged.push(u); }
      };
      for (let i = 0; i < 20; i++) {
        if (i < bySolo.length) addUnit(bySolo[i]);
        if (i < bySpec.length) addUnit(bySpec[i]);
      }
      if (merged.length < targetPoolSize) {
        for (const u of byPower) {
          addUnit(u);
          if (merged.length >= targetPoolSize) break;
        }
      }
      return merged;
    });

    const candidateMap = new Map();
    for (const list of shortlists) {
      for (const u of list) candidateMap.set(u.unitKey, u);
    }
    attachZoneMatchups([...candidateMap.values()], activeZoneKeys);

    // 1. 轮转贪心初始化：按最大边际协同增益逐位填充各队
    const bayMembers = activeZoneKeys.map(() => []);
    const used = new Set();
    for (let round = 0; round < perBayCount; round++) {
      // 每轮优先为当前缺口最大/增益最高的探险位挑选
      const bayOrder = activeZoneKeys.map((_, bi) => bi);
      for (const bi of bayOrder) {
        const zk = activeZoneKeys[bi];
        const cur = bayMembers[bi];
        const curScore = evalTeamSynergy(cur, zk, env, softDupPenalty).score;
        let bestU = null;
        let bestGain = -1e9;
        const cands = shortlists[bi].length ? shortlists[bi] : units;
        for (let ci = 0; ci < cands.length; ci++) {
          const u = cands[ci];
          if (used.has(u.unitKey)) continue;
          const nextTeam = [...cur, u];
          if (!isValidTeam(nextTeam, env, strictNoDupSpecies)) continue;
          const gain = evalTeamSynergy(nextTeam, zk, env, softDupPenalty).score - curScore;
          if (gain > bestGain) { bestGain = gain; bestU = u; }
        }
        // 若精简池全部冲突，退回全量池补位
        if (!bestU) {
          attachZoneMatchups(units, activeZoneKeys);
          for (let ci = 0; ci < units.length; ci++) {
            const u = units[ci];
            if (used.has(u.unitKey)) continue;
            const nextTeam = [...cur, u];
            if (!isValidTeam(nextTeam, env, strictNoDupSpecies)) continue;
            const gain = evalTeamSynergy(nextTeam, zk, env, softDupPenalty).score - curScore;
            if (gain > bestGain) { bestGain = gain; bestU = u; }
          }
        }
        if (bestU) {
          cur.push(bestU);
          used.add(bestU.unitKey);
        }
      }
    }

    // 2. 多轮局部搜索（替补替换 + 跨队 2-opt 交换），直达全局协同最优
    const bayScores = bayMembers.map((m, bi) => evalTeamSynergy(m, activeZoneKeys[bi], env, softDupPenalty).score);
    for (let iter = 0; iter < 6; iter++) {
      let improved = false;

      // 2a. 替补池替换优化
      for (let bi = 0; bi < bayCount; bi++) {
        const zk = activeZoneKeys[bi];
        const cur = bayMembers[bi];
        const cands = shortlists[bi];
        for (let pos = 0; pos < cur.length; pos++) {
          const oldU = cur[pos];
          let bestSwap = null;
          let bestScore = bayScores[bi] + 1e-6;
          for (let ci = 0; ci < cands.length; ci++) {
            const candU = cands[ci];
            if (used.has(candU.unitKey)) continue;
            cur[pos] = candU;
            if (isValidTeam(cur, env, strictNoDupSpecies)) {
              const sc = evalTeamSynergy(cur, zk, env, softDupPenalty).score;
              if (sc > bestScore) { bestScore = sc; bestSwap = candU; }
            }
          }
          if (bestSwap) {
            cur[pos] = bestSwap;
            used.delete(oldU.unitKey);
            used.add(bestSwap.unitKey);
            bayScores[bi] = bestScore;
            improved = true;
          } else {
            cur[pos] = oldU;
          }
        }
      }

      // 2b. 队内双卡联动替换（2-for-2）：同时更换 2 个席位，彻底打破「每队限 1 只超级」导致的单卡替换鞍点（如同时将 超级烈咬+椰蛋树 换成 固拉多+超级暴雪王）
      for (let bi = 0; bi < bayCount; bi++) {
        const zk = activeZoneKeys[bi];
        const cur = bayMembers[bi];
        if (cur.length < 2) continue;
        const pool = [];
        for (let ci = 0; ci < shortlists[bi].length && pool.length < 18; ci++) {
          const u = shortlists[bi][ci];
          if (!used.has(u.unitKey)) pool.push(u);
        }
        if (pool.length < 2) continue;

        let bestPair = null;
        let bestScore = bayScores[bi] + 1e-6;
        for (let p1 = 0; p1 < cur.length; p1++) {
          for (let p2 = p1 + 1; p2 < cur.length; p2++) {
            const old1 = cur[p1], old2 = cur[p2];
            for (let a = 0; a < pool.length; a++) {
              const ca = pool[a];
              cur[p1] = ca;
              for (let b = a + 1; b < pool.length; b++) {
                const cb = pool[b];
                if (ca.entry.isMega && cb.entry.isMega) continue;
                cur[p2] = cb;
                if (isValidTeam(cur, env, strictNoDupSpecies)) {
                  const sc = evalTeamSynergy(cur, zk, env, softDupPenalty).score;
                  if (sc > bestScore) {
                    bestScore = sc;
                    bestPair = [p1, p2, ca, cb];
                  }
                }
              }
            }
            cur[p1] = old1;
            cur[p2] = old2;
          }
        }
        if (bestPair) {
          const [p1, p2, ca, cb] = bestPair;
          used.delete(cur[p1].unitKey);
          used.delete(cur[p2].unitKey);
          cur[p1] = ca;
          cur[p2] = cb;
          used.add(ca.unitKey);
          used.add(cb.unitKey);
          bayScores[bi] = bestScore;
          improved = true;
        }
      }

      // 2c. 跨探险位 2-opt 交换优化（自动解决抢队友冲突）
      for (let b1 = 0; b1 < bayCount; b1++) {
        for (let b2 = b1 + 1; b2 < bayCount; b2++) {
          const m1 = bayMembers[b1], m2 = bayMembers[b2];
          const z1 = activeZoneKeys[b1], z2 = activeZoneKeys[b2];
          for (let i = 0; i < m1.length; i++) {
            for (let j = 0; j < m2.length; j++) {
              const u1 = m1[i], u2 = m2[j];
              m1[i] = u2; m2[j] = u1;
              if (isValidTeam(m1, env, strictNoDupSpecies) && isValidTeam(m2, env, strictNoDupSpecies)) {
                const s1 = evalTeamSynergy(m1, z1, env, softDupPenalty).score;
                const s2 = evalTeamSynergy(m2, z2, env, softDupPenalty).score;
                if (s1 + s2 > bayScores[b1] + bayScores[b2] + 1e-6) {
                  bayScores[b1] = s1;
                  bayScores[b2] = s2;
                  improved = true;
                  continue;
                }
              }
              m1[i] = u1; m2[j] = u2;
            }
          }
        }
      }

      if (!improved) break;
    }

    // 3. 整理输出 + 实机蒙特卡洛预期层数估算
    for (let bi = 0; bi < bayCount; bi++) {
      const zk = activeZoneKeys[bi];
      const zIdx = zoneByKey.get(zk).idx;
      const members = bayMembers[bi];
      const syn = evalTeamSynergy(members, zk, env, softDupPenalty);
      const picksWithRole = members.map((u, idx) => ({
        unit: u,
        metric: u.zones[zIdx],
        sharePct: syn.shares[idx] ?? 0,
        guardSharePct: syn.guardShares[idx] ?? 0,
      }));
      picksWithRole.sort((a, b) => (b.sharePct + b.guardSharePct * 0.6) - (a.sharePct + a.guardSharePct * 0.6) || b.metric.power - a.metric.power);
      teams[bi].picks = picksWithRole;
      teams[bi].totalPower = syn.score;
      teams[bi].synergy = syn;
      teams[bi].sim = simulateTeamFloors(members, zk, env, deepSimRuns, 150);
    }

    return { teams, unitCount: units.length, slotCount };
  }

  // ==================== 电脑独立个体增删改操作 ====================
  function setBoxVariant(id, variant, rankOrNull) {
    const entry = pokemonById.get(id);
    if (!entry) return;
    if (variant === 's' && !canHaveShiny(entry)) {
      showToast(`${entry.name} 在游戏中没有异色形态`);
      return;
    }
    const cur = box[id] ? { ...box[id] } : {};
    if (rankOrNull === null) {
      delete cur[variant];
      excludedUnitKeys.delete(`${id}:${variant}`);
    } else {
      cur[variant] = { rank: clampRank(rankOrNull) };
    }
    if (!cur.n && !cur.s) delete box[id];
    else box[id] = cur;

    saveBox();
    renderBoxTab();
    renderDispatchPanel();
  }

  function loadStarterBox() {
    const presets = [
      [64602, { n: { rank: 3 }, s: { rank: 5 } }],
      [64601, { s: { rank: 5 } }],
      [483,   { n: { rank: 2 }, s: { rank: 5 } }],
      [644,   { s: { rank: 5 } }],
      [643,   { s: { rank: 5 } }],
      [382,   { n: { rank: 5 }, s: { rank: 5 } }],
      [73821, { s: { rank: 5 } }],
      [383,   { s: { rank: 5 } }],
      [250,   { s: { rank: 5 } }],
      [484,   { s: { rank: 4 } }],
      [485,   { s: { rank: 5 } }],
      [716,   { s: { rank: 5 } }],
      [385,   { s: { rank: 5 } }],
      [717,   { s: { rank: 5 } }],
      [647,   { s: { rank: 5 } }],
      [74601, { s: { rank: 5 } }], // 超级暴雪王（火山联防核心）
      [71811, { s: { rank: 5 } }], // 超级电龙
      [73761, { s: { rank: 5 } }], // 超级巨金怪
      [72481, { s: { rank: 5 } }], // 超级班基拉斯
      [74451, { s: { rank: 5 } }], // 超级烈咬陆鲨
      [74751, { s: { rank: 5 } }], // 超级艾路雷朵
      [471,   { s: { rank: 5 } }], // 冰伊布
      [462,   { s: { rank: 5 } }], // 自爆磁怪
      [248,   { s: { rank: 5 } }], // 班基拉斯
    ];
    for (const [id, rec] of presets) {
      if (!box[id] && pokemonById.has(id)) box[id] = rec;
    }
    boxView = 'owned';
    saveBox();
    renderBoxTab();
    renderDispatchPanel();
    showToast('已导入热门主力预设（含火山/水淹/水晶/坑道联防核心），可自由修改！');
  }

  // ==================== DOM 辅助 ====================
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null && text !== '') node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function makeTypeBadge(type) {
    const node = el('span', type.name, 'type-badge');
    node.style.setProperty('--type', type.color);
    return node;
  }

  function buildVariantRow(entry, variant, rec, onAfterChange) {
    const isShiny = variant === 's';
    const cur = rec?.[variant] || null;
    const owned = Boolean(cur);
    const shinyBonusPct = Math.round((getShinyBonusFactor(entry) - 1) * 100);

    const row = el('div', '', 'variant-row' + (isShiny ? ' is-shiny-row' : '') + (owned ? ' owned' : ''));
    const toggleBtn = el(
      'button',
      isShiny ? (owned ? '✓ ✨异色' : '＋ ✨异色') : (owned ? '✓ 普通' : '＋ 普通'),
      'variant-toggle' + (isShiny ? ' shiny' : '') + (owned ? ' active' : '')
    );
    toggleBtn.type = 'button';
    toggleBtn.title = isShiny
      ? (owned ? '点击从电脑移除此异色个体' : `点击录入异色个体（${REGION_NAMES[getRegionGen(entry) - 1]}异色图鉴加成 +${shinyBonusPct}%）`)
      : (owned ? '点击从电脑移除此普通个体' : '点击录入普通个体（独立等阶）');
    toggleBtn.onclick = () => {
      setBoxVariant(entry.id, variant, owned ? null : 0);
      if (onAfterChange) onAfterChange();
    };

    const rankBar = el('div', '', 'box-rank-bar');
    for (let r = 0; r <= 5; r++) {
      const rb = el('button', `★${r}`, 'box-rank-btn' + (owned && cur.rank === r ? ' active' : '') + (isShiny && owned && cur.rank === r ? ' shiny-rank' : ''));
      rb.type = 'button';
      const mult = getMultiplier(r, isShiny, entry);
      rb.title = `${isShiny ? `异色(+${shinyBonusPct}%)` : '普通'} 等阶 ★${r}（总能力倍率 ×${num2.format(mult)}）`;
      rb.onclick = () => {
        setBoxVariant(entry.id, variant, r);
        if (onAfterChange) onAfterChange();
      };
      rankBar.append(rb);
    }

    row.append(toggleBtn, rankBar);
    return row;
  }

  function renderShinyDexPanel() {
    const grid = $('box-shinydex-grid');
    if (!grid) return;
    grid.replaceChildren();
    REGION_NAMES.forEach((rName, idx) => {
      const pct = shinyDexPct[idx];
      const bonus = Math.floor(pct / 10) * 2;
      const item = el('div', '', 'shinydex-item');
      const top = el('div', '', 'shinydex-item-top');
      const bonusSpan = el('span', `${pct}% → +${bonus}%`, 'shinydex-bonus');
      top.append(el('span', rName), bonusSpan);
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.step = '10';
      slider.value = String(pct);
      slider.oninput = () => {
        shinyDexPct[idx] = Number(slider.value);
        saveShinyDex();
        bonusSpan.textContent = `${shinyDexPct[idx]}% → +${Math.floor(shinyDexPct[idx] / 10) * 2}%`;
        renderBoxTab();
        renderDispatchPanel();
      };
      item.append(top, slider);
      grid.append(item);
    });
  }

  // ==================== 渲染：💻 我的宝可梦电脑 ====================
  function initBoxTab() {
    const tf = $('box-type-filter');
    for (const t of TYPES) tf.add(new Option(t.name, String(t.id)));

    for (const btn of document.querySelectorAll('[data-box-view]')) {
      btn.onclick = () => {
        boxView = btn.dataset.boxView;
        boxLimit = 60;
        renderBoxTab();
      };
    }

    const rerender = () => { boxLimit = 60; renderBoxTab(); };
    $('box-search').oninput = rerender;
    $('box-rarity-filter').onchange = rerender;
    $('box-type-filter').onchange = rerender;
    $('box-sort').onchange = rerender;
    $('box-final-only').onchange = rerender;
    $('box-mega-only').onchange = rerender;
    $('box-more').onclick = () => { boxLimit += 60; renderBoxTab(); };

    $('box-btn-preset').onclick = loadStarterBox;
    $('box-btn-shinydex-reset').onclick = () => {
      shinyDexPct = [50, 50, 50, 50, 50, 50];
      saveShinyDex();
      renderShinyDexPanel();
      renderBoxTab();
      renderDispatchPanel();
      showToast('已将 6 地区异色图鉴完成度重置为 50% (+10%)');
    };
    renderShinyDexPanel();
    $('box-btn-jump-dispatch').onclick = () => {
      switchTab('tab-underground');
      setTimeout(() => $('ug-dispatch-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    };

    $('box-btn-clear').onclick = () => {
      const cnt = getAllOwnedUnits(true).length;
      if (!cnt) { showToast('电脑当前已为空'); return; }
      if (!confirm(`确定要清空宝可梦电脑中已录入的 ${cnt} 只宝可梦吗？（建议先导出备份）`)) return;
      box = {};
      excludedUnitKeys.clear();
      excludeHistory.length = 0;
      saveBox();
      renderBoxTab();
      renderDispatchPanel();
      showToast('已清空宝可梦电脑');
    };

    $('box-btn-export').onclick = () => {
      $('io-title').textContent = '导出我的宝可梦电脑存档 JSON';
      $('io-desc').textContent = '复制以下 JSON 可随时备份或迁移到其他浏览器（普通 n 与异色 s 独立保存）：';
      $('io-textarea').value = JSON.stringify({ version: 3, box, bays: bayConfigs, shinyDexPct }, null, 2);
      $('io-action-btn').textContent = '📋 复制到剪贴板';
      $('io-action-btn').onclick = async () => {
        try {
          await navigator.clipboard.writeText($('io-textarea').value);
          showToast('电脑存档已复制到剪贴板');
        } catch {
          $('io-textarea').select();
          showToast('请按 Ctrl+C 复制选中内容');
        }
      };
      $('io-dialog').showModal();
    };

    $('box-btn-import').onclick = () => {
      $('io-title').textContent = '导入宝可梦电脑存档 JSON';
      $('io-desc').textContent = '粘贴之前导出的宝可梦电脑 JSON（兼容 v1/v2/v3 格式）并点击导入：';
      $('io-textarea').value = '';
      $('io-action-btn').textContent = '✅ 确认导入';
      $('io-action-btn').onclick = () => {
        try {
          const parsed = JSON.parse($('io-textarea').value);
          const incoming = parsed.box && typeof parsed.box === 'object' ? parsed.box : parsed;
          box = sanitizeBoxData(incoming);
          if (Array.isArray(parsed.bays) && parsed.bays.length === 4) {
            bayConfigs = parsed.bays.map((k) => (k === '' || zoneByKey.has(k) ? k : ''));
            saveBays();
          }
          if (Array.isArray(parsed.shinyDexPct) && parsed.shinyDexPct.length === 6) {
            shinyDexPct = parsed.shinyDexPct.map((v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0))));
            saveShinyDex();
            renderShinyDexPanel();
          }
          saveBox();
          boxView = 'owned';
          renderBoxTab();
          renderDispatchPanel();
          $('io-dialog').close();
          showToast(`成功导入 ${getAllOwnedUnits(true).length} 只独立个体！`);
        } catch {
          showToast('JSON 格式无效，请检查后重试');
        }
      };
      $('io-dialog').showModal();
    };

    renderBoxTab();
  }

  function renderBoxStats() {
    let normalCount = 0;
    let shinyCount = 0;
    let rankedCount = 0;
    let maxRankCount = 0;
    for (const rec of Object.values(box)) {
      if (rec.n) {
        normalCount++;
        if (rec.n.rank > 0) rankedCount++;
        if (rec.n.rank === 5) maxRankCount++;
      }
      if (rec.s) {
        shinyCount++;
        if (rec.s.rank > 0) rankedCount++;
        if (rec.s.rank === 5) maxRankCount++;
      }
    }
    const totalUnits = normalCount + shinyCount;
    $('box-stats-pills').innerHTML = `
      <span class="metric-badge">📦 电脑总计：<strong>${totalUnits}</strong> 只（普通 ${normalCount} · ✨异色 ${shinyCount}）</span>
      <span class="metric-badge">⭐ 已升阶：<strong>${rankedCount}</strong> 只</span>
      <span class="metric-badge">👑 满阶 ★5：<strong>${maxRankCount}</strong> 只</span>
    `;
  }

  function renderBoxTab() {
    renderBoxStats();
    for (const btn of document.querySelectorAll('[data-box-view]')) {
      btn.classList.toggle('active', btn.dataset.boxView === boxView);
    }

    const q = $('box-search').value.trim().toLowerCase();
    const rf = $('box-rarity-filter').value;
    const tf = Number($('box-type-filter').value);
    const sortBy = $('box-sort').value;
    const finalOnly = $('box-final-only').checked;
    const megaOnly = $('box-mega-only').checked;

    const list = pokemon.filter((p) => {
      if (boxView === 'owned' && !box[p.id]) return false;
      if (rf && p.gemRarity !== rf) return false;
      if (tf && !p.slots.includes(tf)) return false;
      if (finalOnly && !p.finalEvolution) return false;
      if (megaOnly && !p.isMega) return false;
      if (q && !p.search.includes(q)) return false;
      return true;
    }).map((p) => {
      const rec = box[p.id] || null;
      const evalN = rec?.n ? evaluatePokemonForUnderground(p, rec.n.rank, false) : null;
      const evalS = rec?.s && canHaveShiny(p) ? evaluatePokemonForUnderground(p, rec.s.rank, true) : null;
      const baseEval = !evalN && !evalS ? evaluatePokemonForUnderground(p, 0, false) : null;
      const topEval = [evalN, evalS, baseEval].filter(Boolean).reduce((a, b) => (b.bestZone.power > a.bestZone.power ? b : a));
      const maxRank = Math.max(rec?.n?.rank ?? -1, rec?.s?.rank ?? -1);
      return { p, rec, evalN, evalS, topEval, maxRank };
    });

    list.sort((a, b) => {
      if (sortBy === 'power') return (b.topEval?.bestZone.power ?? 0) - (a.topEval?.bestZone.power ?? 0) || a.p.id - b.p.id;
      if (sortBy === 'avg') return (b.topEval?.avgPower ?? 0) - (a.topEval?.avgPower ?? 0) || a.p.id - b.p.id;
      if (sortBy === 'rank') {
        return b.maxRank - a.maxRank ||
          (Number(Boolean(b.rec?.s)) - Number(Boolean(a.rec?.s))) ||
          (b.topEval?.bestZone.power ?? 0) - (a.topEval?.bestZone.power ?? 0);
      }
      return (a.p.baseId ?? a.p.id) - (b.p.baseId ?? b.p.id) || a.p.id - b.p.id;
    });

    $('box-count').textContent = boxView === 'owned'
      ? `电脑中匹配 ${list.length} 种宝可梦（当前显示 ${Math.min(boxLimit, list.length)} 种）`
      : `快速录入模式：共 ${list.length} 种可选（普通与异色各自独立点击 ★0–★5 即可自动保存！）`;

    const grid = $('box-grid');
    grid.replaceChildren();

    for (const { p, rec, evalN, evalS, topEval } of list.slice(0, boxLimit)) {
      const ownedAny = Boolean(rec);
      const hasBoth = Boolean(rec?.n && rec?.s);
      const card = el('div', '', 'box-card' + (ownedAny ? ' owned' : '') + (rec?.s ? ' is-shiny' : ''));

      const top = el('div', '', 'box-card-top');
      const statusText = hasBoth
        ? `普通★${rec.n.rank} + ✨★${rec.s.rank}`
        : rec?.s
          ? `✨ 异色 ★${rec.s.rank}`
          : rec?.n
            ? `✓ 普通 ★${rec.n.rank}`
            : '未录入';
      const statusPill = el('span', statusText, 'box-status-pill' + (ownedAny ? ' active' : ''));

      const bestMeta = topEval ? zoneByKey.get(topEval.bestZone.zoneKey) : null;
      const scoreBadge = el(
        'span',
        topEval ? `${bestMeta.icon} ${num1.format(topEval.bestZone.power)}` : '—',
        'box-power-pill'
      );
      scoreBadge.title = topEval
        ? `当前最高个体（${topEval.shiny ? '异色' : '普通'}★${topEval.rank}，倍率 ×${num2.format(topEval.mult)}）最优主题：${bestMeta.name}`
        : '';
      top.append(statusPill, scoreBadge);

      const main = el('button', '', 'box-card-main');
      main.type = 'button';
      main.onclick = () => openProfile(p.id);
      const tRow = el('div', '', 'types-row');
      for (const s of p.slots) tRow.append(makeTypeBadge(typeById.get(s)));
      const rMeta = RARITIES.get(p.gemRarity);
      if (rMeta) {
        const rTag = el('span', rMeta[0], 'rarity-tag');
        rTag.style.color = rMeta[1];
        tRow.append(rTag);
      }
      if (p.isMega) tRow.append(el('span', '⚡超级', 'rarity-tag mega-pill'));

      const subInfo = [];
      if (evalN) subInfo.push(`普×${num2.format(evalN.mult)}`);
      if (evalS) subInfo.push(`异×${num2.format(evalS.mult)}`);
      const subLine = subInfo.length ? `${subInfo.join(' / ')} · 最优${bestMeta?.name || ''}` : p.en;

      main.append(
        createSprite(p.id),
        el('div', p.name, 'poke-card-name'),
        el('div', subLine, 'poke-card-en'),
        tRow
      );

      const ctrl = el('div', '', 'box-card-ctrl');
      ctrl.append(buildVariantRow(p, 'n', rec), buildVariantRow(p, 's', rec));
      if (p.isMega) {
        const megaNote = p.gemRarity === 'supreme'
          ? '✨ 至尊传说超级 · 消耗至尊宝石升阶 · 每队限 1 只超级（不可退回）'
          : '💎 支持已升阶超级进化 · 消耗物种对应宝石 · 放生返石 · 每队限 1 只';
        ctrl.append(el('div', megaNote, 'variant-lock-note'));
      }

      card.append(top, main, ctrl);
      grid.append(card);
    }

    $('box-empty').hidden = list.length > 0;
    $('box-more').hidden = boxLimit >= list.length;
  }

  // ==================== 渲染：🤖 地下探险协同派遣面板 v2 ====================
  function initDispatchPanel() {
    for (const btn of document.querySelectorAll('[data-dispatch-view]')) {
      btn.onclick = () => {
        dispatchView = btn.dataset.dispatchView;
        renderDispatchPanel();
      };
    }

    $('dispatch-team-size').value = String(teamSize);
    $('dispatch-team-size').onchange = (e) => {
      teamSize = Number(e.target.value) || 3;
      deepSimRuns = 16;
      saveBays();
      renderDispatchPanel();
    };

    $('dispatch-no-dup-species').checked = strictNoDupSpecies;
    $('dispatch-no-dup-species').onchange = (e) => {
      strictNoDupSpecies = e.target.checked;
      deepSimRuns = 16;
      saveBays();
      renderDispatchPanel();
    };

    $('dispatch-btn-deep-sim').onclick = () => {
      if (!lastComputedTeams.length) return;
      deepSimRuns = deepSimRuns >= 60 ? 60 : 60;
      renderDispatchPanel();
      showToast('已完成 60 轮实机引擎蒙特卡洛深度验算（150 层起跳，不含口味方块加成）');
    };

    $('dispatch-btn-open-box').onclick = () => switchTab('tab-box');
    $('dispatch-btn-preset').onclick = loadStarterBox;
    $('dispatch-btn-excl-all').onclick = () => {
      if (!currentDispatchedKeys.length) {
        showToast('当前没有可排除的已派出宝可梦');
        return;
      }
      const activeCount = bayConfigs.filter(Boolean).length;
      const count = currentDispatchedKeys.length;
      excludeUnits(
        currentDispatchedKeys,
        `已一键排除当前 ${activeCount} 队共 ${count} 只宝可梦，已自动规划下一批联防队伍`
      );
    };
    $('dispatch-btn-undo-excl').onclick = () => {
      let restored = 0;
      while (excludeHistory.length && restored === 0) {
        const batch = excludeHistory.pop();
        for (const k of batch) {
          if (excludedUnitKeys.delete(k)) restored++;
        }
      }
      deepSimRuns = 16;
      renderDispatchPanel();
      if (restored > 0) showToast(`已撤销上一步排除（恢复 ${restored} 只宝可梦）`);
    };
    $('dispatch-btn-clear-excl').onclick = () => {
      excludedUnitKeys.clear();
      excludeHistory.length = 0;
      deepSimRuns = 16;
      renderDispatchPanel();
      showToast('已恢复全部暂时排除的个体');
    };

    renderBaySelectors();
    renderDispatchPanel();
  }

  function renderBaySelectors() {
    const bar = $('dispatch-bay-selectors');
    bar.replaceChildren();
    bayConfigs.forEach((zKey, idx) => {
      const wrap = el('div', '', 'bay-selector');
      const lbl = el('label', `队伍 ${idx + 1} · 探险位`);
      const sel = document.createElement('select');
      sel.add(new Option('（停用 / 不派）', ''));
      for (const z of ZONES) {
        sel.add(new Option(`${z.icon} ${z.name} (${z.en})`, z.key));
      }
      sel.value = zKey;
      sel.onchange = () => {
        const nextVal = sel.value;
        if (nextVal) {
          const dupIdx = bayConfigs.findIndex((k, i) => i !== idx && k === nextVal);
          if (dupIdx !== -1) bayConfigs[dupIdx] = bayConfigs[idx];
        }
        bayConfigs[idx] = nextVal;
        deepSimRuns = 16;
        saveBays();
        renderBaySelectors();
        renderDispatchPanel();
      };
      lbl.append(sel);
      wrap.append(lbl);
      bar.append(wrap);
    });
  }

  function renderDispatchPanel() {
    for (const btn of document.querySelectorAll('[data-dispatch-view]')) {
      btn.classList.toggle('active', btn.dataset.dispatchView === dispatchView);
    }

    const allUnits = getAllOwnedUnits(true);
    const totalUnits = allUnits.length;
    const shinyUnits = allUnits.filter((u) => u.shiny).length;
    const emptyBoxEl = $('dispatch-empty-notice');
    const contentEl = $('dispatch-content');
    const exclAllBtn = $('dispatch-btn-excl-all');
    const undoBtn = $('dispatch-btn-undo-excl');
    const exclBtn = $('dispatch-btn-clear-excl');
    const deepSimBtn = $('dispatch-btn-deep-sim');
    currentDispatchedKeys = [];
    lastComputedTeams = [];
    exclBtn.hidden = excludedUnitKeys.size === 0;
    undoBtn.hidden = excludedUnitKeys.size === 0 || excludeHistory.length === 0;
    exclBtn.textContent = excludedUnitKeys.size > 0
      ? `↺ 恢复已排除 (${excludedUnitKeys.size})`
      : '↺ 恢复已排除';

    $('dispatch-box-badge').textContent = `电脑共 ${totalUnits} 只（普通 ${totalUnits - shinyUnits} · ✨异色 ${shinyUnits}）`;

    if (totalUnits === 0) {
      emptyBoxEl.hidden = false;
      contentEl.hidden = true;
      return;
    }
    emptyBoxEl.hidden = true;
    contentEl.hidden = false;

    $('dispatch-bay-controls-wrap').hidden = dispatchView !== 'bays';
    deepSimBtn.hidden = dispatchView !== 'bays';
    const out = $('dispatch-result-grid');
    out.replaceChildren();

    if (dispatchView === 'bays') {
      const activeBays = bayConfigs.filter(Boolean);
      if (!activeBays.length) {
        exclAllBtn.disabled = true;
        exclAllBtn.textContent = '🚫 一键排除当前队伍';
        deepSimBtn.disabled = true;
        $('dispatch-summary').textContent = '请至少启用 1 个探险位并选择主题。';
        return;
      }
      const { teams, unitCount, slotCount } = computeOptimalDispatch(activeBays, teamSize);
      lastComputedTeams = teams;
      const filled = teams.reduce((s, t) => s + t.picks.length, 0);
      const avgFloorAll = teams.filter((t) => t.sim).reduce((s, t) => s + t.sim.avg, 0) / Math.max(1, teams.filter((t) => t.sim).length);
      currentDispatchedKeys = teams.flatMap((t) => t.picks.map((p) => p.unit.unitKey));
      exclAllBtn.disabled = currentDispatchedKeys.length === 0;
      deepSimBtn.disabled = currentDispatchedKeys.length === 0;
      exclAllBtn.textContent = currentDispatchedKeys.length > 0
        ? `🚫 一键排除当前 ${activeBays.length} 队 (${currentDispatchedKeys.length}只)`
        : '🚫 一键排除当前队伍';
      deepSimBtn.textContent = deepSimRuns >= 60 ? '⚡ 已深度验算 (60轮)' : '⚡ 深度模拟 (60轮)';

      $('dispatch-summary').textContent =
        `已按 v0.6.292 实机 autoSwitch 联防模型规划 ${activeBays.length} 支最优队伍（已派 ${filled}/${slotCount} 席 · 四队实机均层约 ${num1.format(avgFloorAll)} 层` +
        (strictNoDupSpecies ? ' · 严禁同物种同队' : ' · 软优先拆分同物种') +
        (unitCount < slotCount ? ` · 当前可用仅 ${unitCount} 只` : '') + ' · 注：含满口味方块通常再 +5~12 层）';

      teams.forEach((team) => {
        const z = zoneByKey.get(team.zoneKey);
        const card = el('div', '', 'dispatch-bay-card');
        card.style.setProperty('--zone-color', z.color);

        const head = el('div', '', 'dispatch-bay-head');
        const left = el('div');
        const bayNum = bayConfigs.indexOf(team.zoneKey) + 1;
        left.append(
          el('div', `队伍 ${bayNum} · ${z.icon} ${z.name}`, 'dispatch-bay-title'),
          (() => {
            const fRow = el('div', '', 'types-row');
            fRow.style.marginTop = '4px';
            for (const fk of z.foes) fRow.append(makeTypeBadge(typeByKey.get(fk)));
            return fRow;
          })()
        );
        const right = el('div', '', 'dispatch-bay-score');
        if (team.sim) {
          right.append(
            el('span', `~${Math.round(team.sim.avg)} 层`),
            el('small', `中位 ${team.sim.med} · [${team.sim.p25}–${team.sim.p75}]`)
          );
        } else {
          right.append(el('span', num1.format(team.totalPower)), el('small', ' 协同战力'));
        }
        if (team.picks.length > 0) {
          const teamExclBtn = el('button', '🚫 排除本队', 'dispatch-team-excl-btn');
          teamExclBtn.type = 'button';
          teamExclBtn.title = `一键排除队伍 ${bayNum}（${z.name}）当前全部 ${team.picks.length} 只宝可梦并自动补位`;
          teamExclBtn.onclick = () => {
            const teamKeys = team.picks.map((p) => p.unit.unitKey);
            excludeUnits(teamKeys, `已排除队伍 ${bayNum}（${z.name}）的 ${teamKeys.length} 只宝可梦，已自动补位`);
          };
          right.append(teamExclBtn);
        }
        head.append(left, right);

        const list = el('div', '', 'dispatch-picks-list');
        if (!team.picks.length) {
          list.append(el('p', '暂无可用宝可梦，请增加录入或恢复排除项。', 'section-sub'));
        } else {
          team.picks.forEach(({ unit, metric, sharePct, guardSharePct }, pos) => {
            const row = el('div', '', 'dispatch-pick-row');
            const infoBtn = el('button', '', 'dispatch-pick-main');
            infoBtn.type = 'button';
            infoBtn.onclick = () => openProfile(unit.entry.id, z.idx);

            const metaLine = el('div', '', 'dispatch-pick-tags');
            if (unit.entry.isMega) metaLine.append(el('span', '⚡超级', 'dp-tag dp-mega'));
            metaLine.append(el('span', unit.shiny ? '✨异色' : '普通', 'dp-tag ' + (unit.shiny ? 'dp-shiny' : '')));
            metaLine.append(el('span', `★${unit.rank}`, 'dp-tag dp-rank'));
            metaLine.append(el('span', `×${num2.format(unit.mult)}`, 'dp-tag'));
            if (sharePct > 0) metaLine.append(el('span', `野怪对位 ${sharePct}%`, 'dp-tag dp-sim'));
            if (guardSharePct >= 20) metaLine.append(el('span', `守卫主攻 ${guardSharePct}%`, 'dp-tag dp-guard'));

            const nameBox = el('div', '', 'dispatch-pick-namebox');
            const displayName = `${pos + 1}. ${unit.entry.name}${unit.shiny ? ' ✨' : ''}`;
            nameBox.append(el('strong', displayName), metaLine);

            infoBtn.append(createSprite(unit.entry.id, 'sm'), nameBox, el('span', num1.format(metric.power), 'dispatch-pick-power'));

            const excl = el('button', '🚫', 'dispatch-excl-btn');
            excl.type = 'button';
            excl.title = `暂时排除「${unit.entry.name}${unit.shiny ? ' (异色)' : ' (普通)'}」并自动补位`;
            excl.onclick = (e) => {
              e.stopPropagation();
              excludeUnits([unit.unitKey], `已暂时排除 ${unit.entry.name}${unit.shiny ? ' ✨' : '（普通）'}，已自动补位`);
            };

            row.append(infoBtn, excl);
            list.append(row);
          });
        }
        card.append(head, list);
        if (team.sim?.topKiller) {
          const foot = el('div', `协同分 ${num1.format(team.totalPower)} · ${team.sim.runs}轮验算常见终结者：${team.sim.topKiller}`, 'dispatch-bay-foot');
          card.append(foot);
        }
        out.append(card);
      });
    } else {
      const evaluated = getAllOwnedUnits(true);
      const zoneStats = ZONES.map((z) => {
        const ranked = evaluated
          .map((u) => ({ unit: u, metric: u.zones[z.idx] }))
          .sort((a, b) => b.metric.power - a.metric.power);
        const top3 = ranked.slice(0, 3);
        const top3Avg = top3.length ? top3.reduce((s, x) => s + x.metric.power, 0) / top3.length : 0;
        return { z, ranked: ranked.slice(0, 6), top3Avg };
      });

      const weakest = zoneStats.reduce((a, b) => (b.top3Avg < a.top3Avg ? b : a));
      const strongest = zoneStats.reduce((a, b) => (b.top3Avg > a.top3Avg ? b : a));
      $('dispatch-summary').textContent =
        `我的电脑六区实力概览（v0.6.292 真实野怪+守卫池）· 最强主题：${strongest.z.icon}${strongest.z.name}（前三均分 ${num1.format(strongest.top3Avg)}）· 最需补强：${weakest.z.icon}${weakest.z.name}（前三均分 ${num1.format(weakest.top3Avg)}）`;

      for (const { z, ranked, top3Avg } of zoneStats) {
        const isWeakest = z.key === weakest.z.key && zoneStats.length > 1;
        const card = el('div', '', 'dispatch-bay-card' + (isWeakest ? ' weakest' : ''));
        card.style.setProperty('--zone-color', z.color);

        const head = el('div', '', 'dispatch-bay-head');
        const left = el('div');
        left.append(
          el('div', `${z.icon} ${z.name}${isWeakest ? ' · 建议补强' : ''}`, 'dispatch-bay-title'),
          (() => {
            const fRow = el('div', '', 'types-row');
            fRow.style.marginTop = '4px';
            for (const fk of z.foes) fRow.append(makeTypeBadge(typeByKey.get(fk)));
            return fRow;
          })()
        );
        const right = el('div', '', 'dispatch-bay-score');
        right.append(el('span', num1.format(top3Avg)), el('small', ' 前三均分'));
        head.append(left, right);

        const list = el('div', '', 'dispatch-picks-list');
        ranked.forEach(({ unit, metric }, pos) => {
          const btn = el('button', '', 'dispatch-pick-main');
          btn.type = 'button';
          btn.onclick = () => openProfile(unit.entry.id, z.idx);
          const metaLine = el('div', '', 'dispatch-pick-tags');
          if (unit.entry.isMega) metaLine.append(el('span', '⚡超级', 'dp-tag dp-mega'));
          metaLine.append(el('span', unit.shiny ? '✨异色' : '普通', 'dp-tag ' + (unit.shiny ? 'dp-shiny' : '')));
          metaLine.append(el('span', `★${unit.rank}`, 'dp-tag dp-rank'));
          if (metric.sim) metaLine.append(el('span', `模拟#${metric.sim.rank}·${metric.sim.fl}层`, 'dp-tag dp-sim'));
          const nameBox = el('div', '', 'dispatch-pick-namebox');
          nameBox.append(el('strong', `${pos + 1}. ${unit.entry.name}${unit.shiny ? ' ✨' : ''}`), metaLine);
          btn.append(createSprite(unit.entry.id, 'sm'), nameBox, el('span', num1.format(metric.power), 'dispatch-pick-power'));
          list.append(btn);
        });

        card.append(head, list);
        out.append(card);
      }
    }
  }

  // ==================== 宝可梦深度档案弹窗内嵌电脑快捷控件 ====================
  function syncDialogControls(entry) {
    const wrap = $('dlg-box-ctrl');
    if (!wrap || !entry) return;
    wrap.replaceChildren();
    const rec = box[entry.id] || null;

    const head = el('div', '', 'dlg-box-head');
    const parts = [];
    if (rec?.n) parts.push(`普通 ★${rec.n.rank} (×${num2.format(getMultiplier(rec.n.rank, false, entry))})`);
    if (rec?.s) parts.push(`✨异色 ★${rec.s.rank} (×${num2.format(getMultiplier(rec.s.rank, true, entry))})`);
    head.append(
      el('strong', parts.length ? `💻 我的电脑：${parts.join(' + ')}` : '💻 尚未录入我的宝可梦电脑（普通与异色独立管理）')
    );

    const rows = el('div', '', 'dlg-variant-rows');
    rows.append(buildVariantRow(entry, 'n', rec, () => syncDialogControls(entry)));
    rows.append(buildVariantRow(entry, 's', rec, () => syncDialogControls(entry)));
    if (entry.isMega) {
      const megaNote = entry.gemRarity === 'supreme'
        ? '✨ 至尊传说超级 · 消耗至尊宝石升阶 · 不可退回 · 每支队伍限 1 只超级'
        : '💎 支持已升阶超级进化并保留等阶 · 消耗物种对应宝石 · v0.6.24 已移除取回（放生返石）· 每支队伍限 1 只';
      rows.append(el('div', megaNote, 'variant-lock-note'));
    }

    wrap.append(head, rows);
  }

  window.PCBox = {
    syncDialogControls,
    canHaveShiny,
    refreshOnWeightChange() {
      computeReferenceScore();
      renderBoxTab();
      renderDispatchPanel();
    },
    evaluatePokemonForUnderground,
    computeOptimalDispatch,
    simulateTeamFloors,
    getMultiplier,
  };

  computeReferenceScore();
  loadBox();
  initBoxTab();
  initDispatchPanel();
})();
