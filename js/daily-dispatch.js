'use strict';

// 每日活动推荐与估算。v0.6.41 敌池和异常规则，方块首领使用独立伤害时间轴。
// 两项活动共用电脑个体，使用各自的战斗规则和临时排除名单。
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
  const { createTrainerFight, scaledStats, openingTurns } = pcBox.trainer;

  const DAILY_STORAGE_KEY = 'pokecatch-zh-daily-v1';
  const TASTE_MODES = [
    { key: 'atk', name: '攻击 +20%', cube: '红·辣方块', icon: '🌶️', tip: '首领物攻 +20%，物攻招式爆发极高' },
    { key: 'def', name: '防御 +20%', cube: '黄·酸方块', icon: '🍋', tip: '首领防御 +20%，优先派特攻手突破' },
    { key: 'spa', name: '特攻 +20%', cube: '蓝·涩方块', icon: '❄️', tip: '首领特攻 +20%，注意特防抗性与 AOE' },
    { key: 'spd', name: '特防 +20%', cube: '绿·苦方块', icon: '🌿', tip: '首领特防 +20%，优先派物攻手突破' },
    { key: 'spe', name: '速度 +20%', cube: '粉·甜方块', icon: '🍬', tip: '首领出手频率 +20%（每 4.17 秒一次）' },
    { key: 'all', name: '周末全口味', cube: '五色方块和彩虹能量方块', icon: '🌈', tip: '周末专属多阶段奖励，无单属性强化，部分阶段奖励彩虹能量方块' },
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
  let candyDay = ''; // 只用于本次页面的排敌复核，不改动原有偏好或电脑存档。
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

  function saveDailyState(patch) {
    const next = { dailySub, candyType, candyMaxDex, candyStrictNoDup, blocBossId, blocTaste, blocStrictNoDup, ...patch };
    try {
      localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      showToast('每日活动设置未保存，请检查浏览器存储空间和权限');
      return false;
    }
    ({ dailySub, candyType, candyMaxDex, candyStrictNoDup, blocBossId, blocTaste, blocStrictNoDup } = next);
    return true;
  }

  // ==================== 确定性 PRNG ====================
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function makeRng(seed) {
    let state = seed % 2147483647 || 1;
    return () => (state = state * 16807 % 2147483647) / 2147483647;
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
    if (n >= 1e4) return `${num1.format(n / 1e4)}万`;
    return num0.format(n);
  }

  // ==================== 1. 🍬 糖果工厂引擎（6 人联防优化 + 蒙特卡洛） ====================
  const candyPoolCache = new Map();
  function getCandyPool(typeKey, maxDex) {
    const ck = `${typeKey}|${maxDex}`;
    if (candyPoolCache.has(ck)) return candyPoolCache.get(ck);
    // v0.6.41 CandyRun 按已解锁编号判断后续进化，候选不足 6 种时放宽。
    const ids = engData.candyByDex[maxDex]?.[typeKey] || [];
    const benchMult = Math.pow(1.15, 3); // 第 71–74 层的预选基准
    const foes = [];
    for (const id of ids) {
      const entry = pokemonById.get(id);
      const prof = weightData.profiles[id];
      if (!entry || !prof) continue;
      const types = entry.slots.map((s) => scoringTypes.get(s));
      const t0 = scoring.TYPE_IDX[types[0]] ?? 0;
      const t1 = types[1] ? (scoring.TYPE_IDX[types[1]] ?? -1) : -1;
      const moves = scoring.getCompactMoves(prof[4], t0, t1);
      const stats = scaledStats(entry, 100, benchMult);
      foes.push({
        id, name: entry.name, entry, t0, t1, types, moves, stats, realStats: stats,
        battleMoves: scoring.getCompactMoves(prof[4], t0, t1, true), baseStats: entry.stats, mult: benchMult,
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

    // 两个营地之间 4 层连战（24 场无回血）：兼顾全池均损、高危复合属性陷阱(worstAvg)、6 血条负载均衡与替补深度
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

  const CANDY_LIMIT = 180; // 网站的安全上限，不是游戏层数上限。
  function candyFloor(fl) {
    const cfg = engData.candyCfg;
    const [[f0,l0],[f1,l1]] = cfg.curve;
    const level = Math.min(l1, Math.floor(l0 + (l1-l0) * (fl-f0) / (f1-f0)));
    const rank = fl < cfg.rankFrom ? 0 : Math.min(5, 1 + Math.floor((fl-cfg.rankFrom) / cfg.rankEvery));
    const over = 1 + cfg.overAfter * Math.max(0, fl - (cfg.rankFrom + 4 * cfg.rankEvery));
    const camp = fl % cfg.camp === 0;
    const rare = fl >= 10 && (fl <= 30 ? fl % 10 === 0 : (fl - 30) % 20 === 0) ? 5 : 0;
    return { level, rank, mult: 1.15 ** rank * over, camp, rare };
  }

  function candyOpponents(pool, day, floor) {
    if (candyFloor(floor).camp) return [];
    const draw = makeRng(hashSeed(`candy|${day}|${floor}`));
    return Array.from({ length: engData.candyCfg.enemySize }, () => pool[Math.floor(draw() * pool.length)]);
  }

  // 百变怪仅在攻击时复制目标的物种、属性和可学招式，防御仍用自身数值。
  function candyAttacker(unit, target) {
    if (unit.id !== 132 || target.id === 132) return unit;
    const level = unit.realStats.level;
    const raw = scoring.usableMoves(weightData.profiles[target.id][4], level, unit.meta?.ban,target.id);
    return {
      t0: target.t0, t1: target.t1,
      realStats: scaledStats(target.entry, level, unit.mult, unit.meta),
      battleMoves: scoring.getCompactMoves(raw, target.t0, target.t1, true),
    };
  }

  function candyMatchup(unit, enemy, chart) {
    const attack = candyAttacker(unit, enemy);
    const counter = candyAttacker(enemy, unit);
    const turns = (a, d) => openingTurns(a.realStats, a.battleMoves || a.moves, a.t0, a.t1,
      d.realStats, d.t0, d.t1, chart);
    const outTurns = turns(attack, enemy), inTurns = turns(counter, unit);
    const oa = Math.log2(inTurns / outTurns);
    // 预选阶段用满血对位估计先手与战损；最终结果另走逐回合模拟。
    const first = unit.realStats.spe >= enemy.realStats.spe;
    const wear = Math.min(1.25, Math.max(0, outTurns - (first ? 1 : 0)) * 0.9 / inTurns);
    return { attack, counter, oa, wear };
  }

  const candyActions = pcBox.trainer.trainerActions;

  function simulateCandyFloors(team, typeKey, pool, env, runs = 16, day = '') {
    if (!team.length || !pool.length || !env) return null;
    if (!Number.isInteger(runs) || runs < 1 || team.length > engData.candyCfg.teamSize) {
      throw new RangeError('糖果工厂模拟轮数或人数无效');
    }
    const floors = [], killerCount = new Map(), cache = new Map();
    const sends = team.map(() => 0);
    let cappedRuns = 0, rareTotal = 0;
    // 敌人按游戏日和层数有放回抽取。战斗随机流独立，改动队伍或轮数不重排前几轮敌人。
    function enemyFor(base, floor, cfg) {
      const key = floor * 1000 + base.id;
      if (cache.has(key)) return cache.get(key);
      const stats = scaledStats(base.entry, cfg.level, cfg.mult);
      const legal = scoring.usableMoves(weightData.profiles[base.id][4], cfg.level);
      const enemy = {
        id: base.id, entry: base.entry, t0: base.t0, t1: base.t1, realStats: stats, mult: cfg.mult,
        moves: scoring.getCompactMoves(legal, base.t0, base.t1, true),
      };
      const matchups = team.map(u => candyMatchup(u, enemy, env.flatChart));
      const data = { enemy, matchups };
      cache.set(key, data);
      return data;
    }
    for (let r = 0; r < runs; r++) {
      const sample = day || 'sample-' + r;
      const rand = makeRng(hashSeed(`fight|${sample}|${typeKey}|${r}`));
      const mons = team.map((face, index) => ({ face, index, hp: face.realStats.hp, status: 0, bit: 0, sleep: 0 }));
      let reached = 0, alive = true, active = -1;
      const fight = createTrainerFight(env.flatChart, rand, ally => {
        if (active !== -1 && active !== ally.index) mons[active].confused=0;
        active = ally.index;
        sends[active]++;
      }, candyActions(env, rand));
      for (let fl = 1; fl <= CANDY_LIMIT && alive; fl++) {
        const cfg = candyFloor(fl);
        if (cfg.camp) {
          for (const m of mons) {
            m.hp = m.face.realStats.hp;
            m.status = m.bit = m.sleep = m.confused = m.locks = 0;
          }
          rareTotal += cfg.rare;
          reached = fl;
          continue;
        }
        active = -1;
        for(const m of mons) m.confused = m.locks = 0;
        for (const base of candyOpponents(pool, sample, fl)) {
          const { enemy, matchups } = enemyFor(base, fl, cfg);
          const foe = { face: enemy, hp: enemy.realStats.hp, status: 0, bit: 0, sleep: 0 };
          // 同一训练家的连续对手间，留场者有 0.1 分优势。糖果工厂不触发地下石板切换。
          alive = scoring.resolveEncounter(mons, foe,
            (_, i) => matchups[i].oa + (i === active ? 0.1 : 0),
            (ally, target, fallback) => {
              const pair = matchups[ally.index];
              ally.attackFace = pair.attack;
              target.attackFace = pair.counter;
              return fight(ally, target, fallback);
            });
          if (!alive) {
            killerCount.set(base.name, (killerCount.get(base.name) || 0) + 1);
            break;
          }
        }
        if (alive) reached = fl;
      }
      if (reached === CANDY_LIMIT) cappedRuns++;
      floors.push(reached);
    }
    floors.sort((a,b) => a-b);
    return {
      runs, day, startFloor: 1, maxFloor: CANDY_LIMIT, cappedRuns, sends, avgRare: rareTotal / runs,
      avg: floors.reduce((a,b) => a+b, 0) / runs,
      med: floors[Math.floor(runs/2)], p25: floors[Math.floor(runs*0.25)], p75: floors[Math.floor(runs*0.75)],
      topKillers: [...killerCount.entries()].sort((a,b) => b[1]-a[1]).slice(0,3).map(([name]) => name),
    };
  }

  function computeCandyTeam(typeKey, maxDex, strictNoDup = false, simRuns = 16, day = '') {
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
        const m = candyMatchup(u, pool[i], flatChart);
        wOa[i] = m.oa;
        wWear[i] = m.wear;
        sumW += m.wear;
      }
      matchupMap.set(u.unitKey, { wOa, wWear });
      const sortedW = Float32Array.from(wWear).sort();
      const topK = Math.min(N, Math.max(3, Math.ceil(N * 0.30)));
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
    const teamSize = Math.min(engData.candyCfg.teamSize, allUnits.length);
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

    const sim = simulateCandyFloors(team, typeKey, pool, env, simRuns, day);
    const sends = sim.sends.reduce((sum, n) => sum + n, 0);
    picks.forEach((pick, i) => { pick.sharePct = sends ? Math.round(sim.sends[i] * 100 / sends) : 0; });
    return { picks, pool, traps, syn, sim, unitCount: allUnits.length };
  }

  // ==================== 2. 🧊 宝可方块首领引擎（150 秒实时事件流竞速） ====================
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
    const list = scoring.usableMoves(profile?.[4] || [], lv, unit.meta?.ban,unit.id);
    // Game.bestMoveAgainst 使用基础种族值与命中率，不读取培养后的攻击，也不预先给免疫保底。
    let best = null, neutral = null;
    let bestScore = 0, neutralScore = -1;
    for (const [typeKey, stat, power, accuracy, , slug] of list) {
      const tIdx = scoring.TYPE_IDX[typeKey];
      if (power <= 0 || tIdx === undefined) continue;
      const stab = tIdx === unit.t0 || tIdx === unit.t1 ? 1.5 : 1;
      const eff = scoring.effFlat(flatChart, tIdx, bossT0, bossT1);
      const base = power * accuracy / 100 * stab;
      const neutralValue = base * unit.entry.stats[stat];
      const score = base * eff * unit.entry.stats[stat];
      const pick = { slug, typeKey, tIdx, isPhys: stat === 1, power, stab, eff: Math.max(0.25, eff) };
      if (neutralValue > neutralScore) { neutralScore = neutralValue; neutral = pick; }
      if (score > bestScore) { bestScore = score; best = pick; }
    }
    // 全部免疫时回退到忽略属性的最强攻击。只有变化招式时，zo 返回威力 0，
    // 仍要走 +2 基础伤害、暴击和浮动。站内攻击表省略变化招式，按其属性估算。
    if (best || neutral) return best || neutral;
    const slug = ({63: 'teleport', 129: 'splash', 132: 'transform', 349: 'splash'})[unit.id] || null;
    const typeKey = slug === 'teleport' ? 'psychic' : 'normal';
    const tIdx = scoring.TYPE_IDX[typeKey];
    return {
      slug, typeKey, tIdx, isPhys: true, power: 0,
      stab: tIdx === unit.t0 || tIdx === unit.t1 ? 1.5 : 1,
      eff: Math.max(0.25, scoring.effFlat(flatChart, tIdx, bossT0, bossT1)),
    };
  }

  function blocDmgFormula(lv, power, atk, def) {
    return Math.floor(Math.floor(Math.floor(2 * lv / 5 + 2) * power * atk / Math.max(1, def)) / 50) + 2;
  }

  function simulateBlocBoss(team, bossCfg, tasteKey, env, runs = 12, seed = null) {
    const bb = engData.blocBoss;
    const k = team.length;
    if (!k || !bossCfg || !env) return null;
    if (!Number.isInteger(runs) || runs < 1 || k > bb.teamSize) throw new RangeError('方块首领模拟轮数或人数无效');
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
    // 书签没有原游戏 UID。各替补使用相同的试验种子，增加轮数时保留已有样本。
    const firstSeed = seed ?? hashSeed(`bloc|${bossCfg.id}|${tasteKey}`);
    let sumDmg = 0;
    let sumStep = 0;
    let sumPct = 0;
    let sumBlocks = 0;
    let sumRb = 0;
    let sumAliveEnd = 0;
    const allyDmg = new Float64Array(k);
    const allySurv = new Float64Array(k);
    const allyKo = new Int32Array(k);
    const outcomes = [];

    for (let r = 0; r < runs; r++) {
      const rand = makeRng(r ? hashSeed(`${firstSeed}|${r}`) : firstSeed);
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
          // 即使属性免疫也要消耗这次伤害浮动的随机数，否则后续整条时间轴会错位。
          let pick = bm.isSpread ? -1 : Math.floor(rand() * aliveCount);
          for (let i = 0; i < k; i++) {
            if (ko[i] >= 0 || (!bm.isSpread && pick-- !== 0)) continue;
            const eff = allyPre[i].bossEffs[(mCursor - 1) % bossMoves.length];
            const def = bm.isPhys ? allyPre[i].u.realStats.def : allyPre[i].u.realStats.spd;
            const raw = blocDmgFormula(curBoss.level, bm.power, bOff, def);
            const dmg = Math.round(raw * bm.stab * eff * (0.85 + 0.15 * rand()) * (bm.isSpread ? bb.spreadX : 1) * bb.bossK);
            hp[i] -= dmg;
            if (hp[i] <= 0) { hp[i] = 0; ko[i] = nextT; }
            if (!bm.isSpread) break;
          }
          bossT = nextT + bossInterval;
        }
      }

      sumDmg += totalDmg;
      sumStep += stepIdx;
      sumPct += curHp / curBoss.hp;
      outcomes.push({ step: stepIdx, remaining: curHp / curBoss.hp });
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

    outcomes.sort((a,b) => a.step - b.step || b.remaining - a.remaining);
    const median = outcomes[Math.floor(runs / 2)];
    const medStep = median.step;
    const avgDmg = sumDmg / runs;
    return {
      runs,
      avgDmg,
      avgStep: sumStep / runs,
      medStep,
      medStepLabel: stepLabel(steps[medStep]),
      medRemPct: Math.round(100 * median.remaining),
      medCleared: medStep === steps.length - 1 && median.remaining === 0,
      avgRemPct: Math.round((100 * sumPct) / runs),
      avgBlocks: sumBlocks / runs,
      avgRb: sumRb / runs,
      avgAliveEnd: sumAliveEnd / runs,
      members: allyPre.map((ap, i) => ({
        unit: ap.u, slot: i + 1,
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

    // 3. 用相同的 4 轮样本比较换人后的伤害
    const initialTeam = [...team];
    if (team.length >= 2) {
      const alternatives = [...new Set([...shortlist, ...initialTeam])];
      // 优先检查队内最弱输出/早死位与 Mega 位的替换
      const initSim = simulateBlocBoss(team, bossCfg, tasteKey, env, 4);
      let bestDmg = initSim.avgDmg;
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
        for (const cand of alternatives) {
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

    // 卡片序号对应首击和大招时刻，不能在模拟后按伤害重排。
    let sim = simulateBlocBoss(team, bossCfg, tasteKey, env, simRuns);
    if (initialTeam.some((m, i) => m !== team[i])) {
      const baseline = simulateBlocBoss(initialTeam, bossCfg, tasteKey, env, simRuns);
      if (baseline.avgDmg > sim.avgDmg) sim = baseline;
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
    if (!meta?.up && !meta?.h) return '';
    return Object.keys(TASTE_LABELS).flatMap(k => {
      const change = 100 * (pcBox.calcTasteMult(meta,k) - 1);
      return change ? [`${TASTE_LABELS[k]}${change > 0 ? '+' : ''}${num1.format(change)}%`] : [];
    }).join('/');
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
        if (!saveDailyState({ candyType: tk })) return;
        candyDeepRuns = 16;
        renderCandyView();
      };
      typeBar.append(btn);
    }

    const exclBtn = $('candy-btn-clear-excl');
    exclBtn.hidden = candyExcluded.size === 0;
    exclBtn.textContent = candyExcluded.size > 0 ? `↺ 恢复已排除 (${candyExcluded.size})` : '↺ 恢复已排除';

    const deepBtn = $('candy-btn-deep-sim');
    deepBtn.textContent = candyDeepRuns >= 40 ? '⚡ 已深度验算 (40轮)' : '⚡ 深度模拟 (40轮)';

    const res = computeCandyTeam(candyType, candyMaxDex, candyStrictNoDup, candyDeepRuns, candyDay);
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
        <strong>⚠️ 「${tMeta.name}」属性完整敌池共 ${res.pool.length} 只</strong>
        <span class="section-sub">1–56 层 Lv.80→100 · 60 层起每 5 层升 1 阶 · 80 层后每层 +4%</span>
      </div>
      <div class="daily-trap-list">${trapHtml}</div>
    `;

    const sim = res.sim;
    $('candy-summary').textContent = sim
      ? `推荐 ${res.picks.length}/6 只 · ${sim.day || '多组对手'} · ${sim.runs} 轮平均通过 ${num1.format(sim.avg)} 层 · 中位 ${sim.med} 层（中间 50% 为 ${sim.p25}–${sim.p75} 层）· 平均 ${num1.format(sim.avgRare)} 颗神奇糖果` +
        (sim.cappedRuns ? ` · ${sim.cappedRuns} 轮达到模拟上限 ${sim.maxFloor} 层` : '') +
        (sim.topKillers.length ? ` · 常见团灭对手为 ${sim.topKillers.join(' / ')}` : '')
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
      tags.append(el('span', `出战 ${sharePct}%`, 'dp-tag dp-guard'));

      const nameBox = el('div', '', 'dispatch-pick-namebox');
      nameBox.append(
        el('strong', `${idx + 1}. ${unit.entry.name}${unit.shiny ? ' ✨' : ''}`),
        tags,
        el('div', handledSample.length ? `预估对位：${handledSample.join('、')}` : '联防替补位', 'daily-pick-sub')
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
        showToast(`已暂时排除 ${unit.entry.name}，已重新规划糖果工厂队伍`);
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
        if (!saveDailyState({ blocTaste: tm.key })) return;
        blocDeepRuns = 12;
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
      const progress = sim.medCleared ? '清空末阶段' : `${sim.medStepLabel}，该阶段剩余${sim.medRemPct ? `约 ${sim.medRemPct}%` : '不足 1%'} 生命`;
      $('bloc-summary').textContent =
        `推荐 ${sim.members.length}/10 只 · ${sim.runs} 轮模拟 · 中位进度为 ${progress} · 平均总伤 ${formatDamage(sim.avgDmg)} · 平均获得 ${num1.format(sim.avgBlocks)} 个普通方块` +
        (sim.avgRb > 0 ? ` + ${num1.format(sim.avgRb)} 个彩虹能量方块` : '') +
        ` · 平均存活 ${num1.format(sim.avgAliveEnd)}/${sim.members.length} 只`;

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
          tags.append(el('span', m.move.power ? `${getMoveZh(m.move.slug)} ×${m.move.eff}` : '无攻击招式 · 估算基础伤害', 'dp-tag'));
        }
        const survTag = el(
          'span',
          m.koPct === 0 ? '存活 150s' : `平均在场 ${num1.format(m.avgSurvS)}s`,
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
          showToast(`已暂时排除 ${u.entry.name}，已重新规划宝可方块首领队伍`);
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
        if (!saveDailyState({ blocBossId: b.id })) return;
        blocDeepRuns = 12;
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
    if (app.deferTab?.('tab-daily', renderDailyTab)) return;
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
        if (!saveDailyState({ dailySub: btn.dataset.dailySub })) return;
        renderDailyTab();
      };
    }

    // Candy Factory controls
    $('candy-day').value = candyDay;
    $('candy-day').onchange = (e) => {
      candyDay = e.target.value;
      candyDeepRuns = 16;
      renderCandyView();
    };
    $('candy-region-select').value = String(candyMaxDex);
    $('candy-region-select').onchange = (e) => {
      if (!saveDailyState({ candyMaxDex: Number(e.target.value) || 721 })) {
        e.target.value = String(candyMaxDex);
        return;
      }
      candyDeepRuns = 16;
      renderCandyView();
    };
    $('candy-no-dup').checked = candyStrictNoDup;
    $('candy-no-dup').onchange = (e) => {
      if (!saveDailyState({ candyStrictNoDup: e.target.checked })) {
        e.target.checked = candyStrictNoDup;
        return;
      }
      candyDeepRuns = 16;
      renderCandyView();
    };
    $('candy-btn-deep-sim').onclick = () => {
      candyDeepRuns = 40;
      renderCandyView();
      showToast('已完成 40 轮糖果工厂蒙特卡洛深度验算');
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
      if (!saveDailyState({ blocBossId: Number(e.target.value) || 143 })) {
        e.target.value = String(blocBossId);
        return;
      }
      blocDeepRuns = 12;
      renderBlocView();
    };
    $('bloc-no-dup').checked = blocStrictNoDup;
    $('bloc-no-dup').onchange = (e) => {
      if (!saveDailyState({ blocStrictNoDup: e.target.checked })) {
        e.target.checked = blocStrictNoDup;
        return;
      }
      blocDeepRuns = 12;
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
        if (!saveDailyState({ dailySub: 'candy' })) return;
        switchTab('tab-daily');
        renderDailyTab();
      };
    }
    const jumpBloc = $('taste-btn-jump-bloc');
    if (jumpBloc) {
      jumpBloc.onclick = () => {
        if (!saveDailyState({ dailySub: 'bloc' })) return;
        switchTab('tab-daily');
        renderDailyTab();
      };
    }

    pcBox.onBoxChange(() => renderDailyTab());
    renderDailyTab();
  }

  window.PCDaily = {
    refresh: renderDailyTab,
    computeCandyTeam, getCandyPool, candyFloor, candyOpponents, candyActions,
    simulateCandyFloors,
    computeBlocBossTeam,
    simulateBlocBoss, pickBlocBestMove, buildBlocBossAtStep,
  };

  initDailyTab();
})();
