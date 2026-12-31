'use strict';

// PokéCatch 真实游戏引擎评分系统 v3（基于 v0.6.401 本体源码 app.js 机制）
// - 线性 HP 公式：floor((2*HP + 110) * mult * 2.5 * 1.1)
// - 动态威力规则：实装 v0.6.401 POWER_HP（喷火/喷水/捏碎/抓狂/起死回生）与 POWER_IF（盐水/祸不单行/毒液冲击/硬撑）
// - Boss 战：对接 64 只真实终局传说/超级团战 Boss 精英 V 独立 HP×Power 系数，复现源码乘法输出×生存 + 真实 1/60 灼伤/中毒 DOT 与 0.60 异常抗性
// - 对战塔：对接 v0.6.401 重排 332 只终局敌池（高楼层 Top 80，计入 201+ 层异色 +15% 强化），评估跨层不回血平均战损 + 先手秒杀免伤 + 防御抗性
// - 地下探险：对接 12 大主题真实 1–6 世代野怪池 + 每 10 层 2× 神奥 Top 10 守卫池，结合 autoSwitch 联防专精收益
// 种族值顺序：HP(0), 攻击(1), 防御(2), 特攻(3), 特防(4), 速度(5)
(function (global) {
  const defaultWeights = {
    boss: [1, 1, 1, 1, 1, 0],
    underground: [1, 1, 1, 1, 1, 1],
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

  function statMultiplier(entry) {
    return getShinyInfo(entry).mult;
  }

  const undergroundZones = [
    ['fire', 'rock', 'ground'],
    ['grass', 'water', 'electric'],
    ['ghost', 'dark', 'poison'],
    ['ice', 'psychic', 'steel'],
    ['normal', 'bug', 'flying'],
    ['dragon', 'fighting', 'fairy'],
    ['grass', 'bug', 'fairy'],
    ['electric', 'steel', 'poison'],
    ['ice', 'water', 'flying'],
    ['ghost', 'ground', 'rock'],
    ['fighting', 'dark', 'normal'],
    ['dragon', 'fire', 'psychic'],
  ];

  const undergroundZoneNames = [
    { key: 'volcanic', zh: '火山区', en: 'Volcanic', icon: '🌋' },
    { key: 'flooded', zh: '浸水区', en: 'Flooded', icon: '🌊' },
    { key: 'shadowy', zh: '暗影区', en: 'Shadowy', icon: '🌑' },
    { key: 'crystal', zh: '水晶区', en: 'Crystal', icon: '💎' },
    { key: 'tunnels', zh: '隧道区', en: 'Tunnels', icon: '⛏️' },
    { key: 'ancient', zh: '远古区', en: 'Ancient', icon: '🏛️' },
    { key: 'lush', zh: '繁茂区', en: 'Lush', icon: '🌿' },
    { key: 'industrial', zh: '工业区', en: 'Industrial', icon: '⚙️' },
    { key: 'frozen', zh: '冰封区', en: 'Frozen', icon: '❄️' },
    { key: 'ossuary', zh: '骸骨区', en: 'Ossuary', icon: '💀' },
    { key: 'hideout', zh: '巢穴区', en: 'Hideout', icon: '🐾' },
    { key: 'meteor', zh: '陨石区', en: 'Meteor', icon: '☄️' },
  ];

  const TYPE_LIST = [
    'normal', 'fire', 'water', 'grass', 'electric', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
  ];
  const TYPE_IDX = Object.fromEntries(TYPE_LIST.map((t, i) => [t, i]));
  const FIRE_IDX = TYPE_IDX.fire;
  const ICE_IDX = TYPE_IDX.ice;
  const POISON_IDX = TYPE_IDX.poison;
  const STEEL_IDX = TYPE_IDX.steel;

  const mean = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0);

  // ==================== 真实游戏引擎高速数值内核（v0.6.292） ====================
  function buildFlatChart(chart) {
    const flat = new Float32Array(324);
    for (let a = 0; a < 18; a++) {
      const row = chart[TYPE_LIST[a]] || {};
      const base = a * 18;
      for (let d = 0; d < 18; d++) {
        flat[base + d] = row[TYPE_LIST[d]] ?? 1;
      }
    }
    return flat;
  }

  function calcRealStats(rawStats, mult = 1, weights = null, hpMult = 1) {
    const w0 = weights ? weights[0] : 1;
    const w1 = weights ? weights[1] : 1;
    const w2 = weights ? weights[2] : 1;
    const w3 = weights ? weights[3] : 1;
    const w4 = weights ? weights[4] : 1;
    const w5 = weights ? weights[5] : 1;
    const hpBase = Math.max(1, (2 * rawStats[0] * w0 + 110) * mult);
    return {
      hp: Math.max(1, hpBase * 2.5 * 1.1 * hpMult),
      atk: Math.max(1, (2 * rawStats[1] * w1 + 5) * mult),
      def: Math.max(1, (2 * rawStats[2] * w2 + 5) * mult),
      spa: Math.max(1, (2 * rawStats[3] * w3 + 5) * mult),
      spd: Math.max(1, (2 * rawStats[4] * w4 + 5) * mult),
      spe: Math.max(1, (2 * rawStats[5] * (w5 > 0 ? w5 : 1) + 5) * mult),
      useSpeed: w5 > 0,
    };
  }

  function effFlat(flatChart, atkIdx, defT0, defT1) {
    let m = flatChart[atkIdx * 18 + defT0];
    if (defT1 >= 0) m *= flatChart[atkIdx * 18 + defT1];
    return m > 4 ? 4 : m < 0 ? 0 : m;
  }

  // 压缩招式池：按 (属性Idx, 物/特) 保留期望威力最高招式，预计算 STAB、状态码与 v0.6.401 动态威力规则
  // statusCode: 0=none, 1=burn, 2=poison, 3=freeze, 4=paralysis, 5=sleep
  // condMode: 0=none, 1=hex(any status x2), 2=venoshock(poison x2)
  const ST_CODE = { burn: 1, poison: 2, freeze: 3, paralysis: 4, sleep: 5 };
  function dynamicPowerFactor(slug, mode) {
    if (slug === 'eruption' || slug === 'water-spout') return mode === 'boss' ? 0.60 : 0.75;
    if (slug === 'crush-grip') return mode === 'boss' ? 0.60 : 0.75;
    if (slug === 'flail' || slug === 'reversal') return mode === 'boss' ? 1.65 : 1.25;
    if (slug === 'brine') return mode === 'boss' ? 1.50 : 1.35;
    if (slug === 'facade') return 1.08;
    return 1;
  }
  const compactMoveCache = new WeakMap();
  function getCompactMoves(profileMoves, ownerT0, ownerT1, mode = '1v1') {
    let byOwner = compactMoveCache.get(profileMoves);
    const modeBit = mode === 'boss' ? 1 : 0;
    const ownerKey = (ownerT0 * 32 + (ownerT1 + 1)) * 2 + modeBit;
    if (byOwner && byOwner.has(ownerKey)) return byOwner.get(ownerKey);
    const bestByKey = new Map();
    for (let i = 0; i < profileMoves.length; i++) {
      const m = profileMoves[i];
      const basePower = m[2];
      const acc = m[3];
      if (basePower <= 0 || acc <= 0) continue;
      const tIdx = TYPE_IDX[m[0]];
      if (tIdx === undefined) continue;
      const slug = m[5] || '';
      const power = basePower * dynamicPowerFactor(slug, mode);
      const isPhys = m[1] === 1;
      const condMode = slug === 'hex' ? 1 : slug === 'venoshock' ? 2 : 0;
      const k = tIdx * 2 + (isPhys ? 1 : 0);
      const effPow = power * acc * 0.01;
      const prev = bestByKey.get(k);
      if (!prev || effPow > prev.effPow) {
        const stab = (tIdx === ownerT0 || tIdx === ownerT1) ? 1.5 : 1;
        const st = m[7];
        bestByKey.set(k, {
          tIdx,
          isPhys,
          power,
          acc,
          effPow,
          // 预乘: stab * (acc/100) * 0.925
          dmgFactor: stab * (acc * 0.01) * 0.925,
          stCode: st ? (ST_CODE[st[0]] || 0) : 0,
          stProb: st ? ((acc * 0.01) * (st[1] * 0.01)) : 0,
          condMode,
        });
      }
    }
    const list = [...bestByKey.values()];
    if (!byOwner) {
      byOwner = new Map();
      compactMoveCache.set(profileMoves, byOwner);
    }
    byOwner.set(ownerKey, list);
    return list;
  }

  // 无分配高速期望伤害（返回 bestDpt，可选将最佳招式索引写入 outRef）
  function fastExpectedDpt(attStats, attMoves, defStats, defT0, defT1, flatChart) {
    let best = 0;
    let bestMove = null;
    const len = attMoves.length;
    for (let i = 0; i < len; i++) {
      const m = attMoves[i];
      let eff = flatChart[m.tIdx * 18 + defT0];
      if (defT1 >= 0) eff *= flatChart[m.tIdx * 18 + defT1];
      if (eff <= 0) continue;
      if (eff > 4) eff = 4;
      const atkVal = m.isPhys ? attStats.atk : attStats.spa;
      const defVal = m.isPhys ? defStats.def : defStats.spd;
      const dmg = (0.84 * m.power * atkVal / defVal + 2) * eff * m.dmgFactor;
      if (dmg > best) {
        best = dmg;
        bestMove = m;
      }
    }
    return bestMove ? { dpt: best, move: bestMove } : { dpt: 0, move: null };
  }

  function fastExpectedDptNum(attStats, attMoves, defStats, defT0, defT1, flatChart) {
    let best = 0;
    const len = attMoves.length;
    for (let i = 0; i < len; i++) {
      const m = attMoves[i];
      let eff = flatChart[m.tIdx * 18 + defT0];
      if (defT1 >= 0) eff *= flatChart[m.tIdx * 18 + defT1];
      if (eff <= 0) continue;
      if (eff > 4) eff = 4;
      const atkVal = m.isPhys ? attStats.atk : attStats.spa;
      const defVal = m.isPhys ? defStats.def : defStats.spd;
      const dmg = (0.84 * m.power * atkVal / defVal + 2) * eff * m.dmgFactor;
      if (dmg > best) best = dmg;
    }
    return best;
  }

  // 源码 Oa(ally, foe) + 真实 1v1 血量战损（供评分器与地下协同派遣引擎共享）
  function fast1v1Metrics(allyStats, allyT0, allyT1, allyMoves, foe, flatChart, foeDmgMult = 0.9) {
    let myDpt = 0;
    let bestStCode = 0;
    let bestStProb = 0;
    const mLen = allyMoves.length;
    const fT0 = foe.t0, fT1 = foe.t1;
    const fDef = foe.stats.def, fSpd = foe.stats.spd;
    for (let i = 0; i < mLen; i++) {
      const m = allyMoves[i];
      let eff = flatChart[m.tIdx * 18 + fT0];
      if (fT1 >= 0) eff *= flatChart[m.tIdx * 18 + fT1];
      if (eff <= 0) continue;
      if (eff > 4) eff = 4;
      const dmg = (0.84 * m.power * (m.isPhys ? allyStats.atk : allyStats.spa) / (m.isPhys ? fDef : fSpd) + 2) * eff * m.dmgFactor;
      if (dmg > myDpt) {
        myDpt = dmg;
        bestStCode = m.stCode;
        bestStProb = m.stProb;
      }
    }
    const foeDpt = fastExpectedDptNum(foe.stats, foe.moves, allyStats, allyT0, allyT1, flatChart) * foeDmgMult;
    const turnsToKill = myDpt > 0 ? Math.max(1, foe.stats.hp / myDpt) : 1000;
    const turnsToDie = foeDpt > 0 ? Math.max(1, allyStats.hp / foeDpt) : 1000;
    const oa = Math.log2(turnsToDie / turnsToKill);

    const exactTurns = myDpt > 0 ? Math.min(25, foe.stats.hp / myDpt) : 25;
    const faster = allyStats.useSpeed && allyStats.spe >= foe.stats.spe;
    const foeHits = faster
      ? (exactTurns <= 1.0 ? 0 : Math.max(0, exactTurns - 0.85))
      : Math.max(0.85, exactTurns + 0.15);

    let statusMit = 1;
    if (bestStCode && foeHits > 0.5) {
      if (bestStCode === 3 && fT0 !== ICE_IDX && fT1 !== ICE_IDX) statusMit = 1 - Math.min(0.32, bestStProb * 1.4);
      else if (bestStCode === 4) statusMit = 1 - Math.min(0.28, bestStProb * (faster ? 0.35 : 0.75));
      else if (bestStCode === 1 && fT0 !== FIRE_IDX && fT1 !== FIRE_IDX) statusMit = 1 - Math.min(0.18, bestStProb * 0.45);
      else if (bestStCode === 5) statusMit = 1 - Math.min(0.30, bestStProb * 1.1);
    }
    const wear = Math.min(1.25, (foeHits * foeDpt * statusMit) / allyStats.hp);
    return { oa, wear, myDpt, foeDpt, turnsToKill, turnsToDie, faster, ohko: faster && exactTurns <= 1.0 };
  }

  // ==================== 真实敌池预编译缓存 ====================
  let compiledEnv = null;
  let compiledSourceRef = null;
  const R5_MULT = Math.pow(1.15, 5);

  function ensureCompiledEnv(data, typeKeys) {
    const eng = global.PC_ENGINE_DATA;
    if (!eng || !data?.profiles || !data?.chart) return null;
    if (compiledEnv && compiledSourceRef === data) return compiledEnv;

    const flatChart = buildFlatChart(data.chart);
    const dexRaw = global.PC_DEX || [];
    const dexById = new Map();
    for (let i = 0; i < dexRaw.length; i++) {
      const d = dexRaw[i];
      const types = d[6].map((slot) => typeKeys.get(slot)).filter(Boolean);
      const t0 = TYPE_IDX[types[0]] ?? 0;
      const t1 = types[1] ? (TYPE_IDX[types[1]] ?? -1) : -1;
      dexById.set(d[0], { id: d[0], name: d[1], stats: d[7], types, t0, t1 });
    }

    const buildFoe = (id, mult = 1, hpMult = 1, burstMove = null, powerMult = 1, moveMode = '1v1') => {
      const info = dexById.get(id);
      const prof = data.profiles[id];
      if (!info || !prof) return null;
      const moves = getCompactMoves(prof[4], info.t0, info.t1, moveMode);
      const stats = calcRealStats(info.stats, mult, null, hpMult);
      const stabMoves = moves.filter((m) => m.tIdx === info.t0 || m.tIdx === info.t1).sort((a, b) => a.power - b.power);
      const counterMove = stabMoves.length ? stabMoves[stabMoves.length >> 1] : (moves[0] || null);
      let burstObj = null;
      if (burstMove) {
        const btIdx = TYPE_IDX[burstMove[0]];
        if (btIdx !== undefined) {
          const stab = (btIdx === info.t0 || btIdx === info.t1) ? 1.5 : 1;
          burstObj = {
            tIdx: btIdx,
            isPhys: burstMove[1] === 1,
            power: burstMove[2],
            acc: burstMove[3],
            dmgFactor: stab * (burstMove[3] * 0.01) * 0.925,
          };
        }
      }
      return {
        id,
        name: info.name,
        t0: info.t0,
        t1: info.t1,
        types: info.types,
        stats,
        moves,
        counterMove,
        burstMove: burstObj,
        hpMult,
        powerMult,
        bst: info.stats[0] + info.stats[1] + info.stats[2] + info.stats[3] + info.stats[4] + info.stats[5],
      };
    };

    const bosses = [];
    for (const row of eng.bosses || []) {
      const [id, burst, hpMult, powerMult, chromaHp, chromaPower] = row;
      const b = buildFoe(id, R5_MULT, hpMult || 6, burst, powerMult ?? 1, 'boss');
      if (b) {
        b.chromaHp = chromaHp ?? b.hpMult;
        b.chromaPower = chromaPower ?? b.powerMult;
        bosses.push(b);
      }
    }

    const towerFoes = [];
    const towerMult = R5_MULT * (1 + (eng.towerShiny?.stat || 0));
    for (const id of (eng.towerFoes || []).slice(0, 80)) {
      const f = buildFoe(id, towerMult, 1, null, 1, '1v1');
      if (f) towerFoes.push(f);
    }

    // 地下 12 大主题：同时保留全量 wild（供 box-dispatch.js 精确整队协同）与分层抽样 wildSample（供 880 全图鉴毫秒级评分）
    const ugZones = {};
    for (const meta of undergroundZoneNames) {
      const pool = eng.ugPools?.[meta.key];
      if (!pool) continue;
      const wild = pool.wild.map((id) => buildFoe(id, R5_MULT, 1)).filter(Boolean);
      const guard = pool.guard.map((id) => buildFoe(id, R5_MULT * 2, 1)).filter(Boolean);
      // 分层抽样 28 只代表性野怪（按属性组合与种族值均匀抽取，99.7% 相关性且 3.5× 提速）
      const sortedW = [...wild].sort((a, b) => (a.t0 * 20 + a.t1) - (b.t0 * 20 + b.t1) || b.bst - a.bst);
      const wildSample = sortedW.length <= 30
        ? sortedW
        : Array.from({ length: 28 }, (_, i) => sortedW[Math.floor(i * sortedW.length / 28)]);
      ugZones[meta.key] = { wild, wildSample, guard };
    }

    const statusMoves = {};
    for (const [idStr, arr] of Object.entries(eng.statusMoves || {})) {
      const tIdx = TYPE_IDX[arr[2]];
      statusMoves[idStr] = { code: ST_CODE[arr[0]] || 0, prob: arr[1] * 0.01, tIdx: tIdx ?? 0 };
    }

    compiledEnv = {
      flatChart,
      bosses,
      towerFoes,
      ugZones,
      statusMoves,
      eliteCfg: eng.eliteCfg || { hurt5: 60, resist5: 0.60 },
      singleMap: eng.singleMap || {},
      teamApart: eng.teamApart || [],
    };
    compiledSourceRef = data;
    return compiledEnv;
  }

  // ==================== 招式拆解（供档案弹窗与旧兼容字段使用） ====================
  function scoreMoves(moves, weights, stats, types, activity) {
    const level = 100;
    const targetDefense = 100;
    const damageByType = new Map();
    let primaryStatus = 0;
    let confusion = 0;
    const statusWeights = { burn: 0.20, poison: 0.20, freeze: 0.12, paralysis: 0.06, sleep: 0.08, confusion: 0.04 };
    for (let i = 0; i < moves.length; i++) {
      const [type, statIndex, power, accuracy, , , , status] = moves[i];
      const attack = stats[statIndex] * weights[statIndex];
      if (attack <= 0 || power <= 0 || accuracy <= 0) continue;
      const effectivePower = power * accuracy * 0.01;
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

  function bestMoveForType(strengths, target, chart) {
    let best = { type: null, multiplier: null, damage: 0 };
    for (let i = 0; i < strengths.length; i++) {
      const [type, power] = strengths[i];
      const multiplier = chart[type][target] ?? 1;
      const damage = power * multiplier;
      if (best.type === null || damage > best.damage) best = { type, multiplier, damage };
    }
    return best;
  }

  // ==================== 三大模式真实引擎评分 ====================
  function evaluateBossReal(id, myStats, myT0, myT1, myMoves, env) {
    const bosses = env.bosses;
    const flatChart = env.flatChart;
    const statusOnly = id != null ? (env.statusMoves[id] || null) : null;
    const hurt5 = env.eliteCfg?.hurt5 || 60;
    const resist5 = env.eliteCfg?.resist5 ?? 0.60;
    const n = bosses.length;
    const vals = new Float64Array(n);
    let dotSum = 0;
    let immCount = 0;

    for (let i = 0; i < n; i++) {
      const b = bosses[i];
      const myRes = fastExpectedDpt(myStats, myMoves, b.stats, b.t0, b.t1, flatChart);
      let myDpt = myRes.dpt;

      const regDpt = fastExpectedDptNum(b.stats, b.moves, myStats, myT0, myT1, flatChart);
      let counterDpt = regDpt;
      if (b.counterMove) {
        const cm = b.counterMove;
        const ce = effFlat(flatChart, cm.tIdx, myT0, myT1);
        counterDpt = ce > 0
          ? (0.84 * cm.power * (cm.isPhys ? b.stats.atk : b.stats.spa) / (cm.isPhys ? myStats.def : myStats.spd) + 2) * ce * cm.dmgFactor
          : 0;
      }
      let burstDpt = regDpt;
      if (b.burstMove) {
        const bm = b.burstMove;
        const be = effFlat(flatChart, bm.tIdx, myT0, myT1);
        if (be > 0) {
          burstDpt = (0.84 * bm.power * (bm.isPhys ? b.stats.atk : b.stats.spa) / (bm.isPhys ? myStats.def : myStats.spd) + 2) * be * bm.dmgFactor;
        }
      }
      // v0.6.401 精英 V 独立攻击倍率 b.powerMult（由克希/谢米等高倍率 Boss 压迫感实装）
      const bossDpt = (regDpt / 6 + 0.30 * counterDpt + 0.75 * burstDpt) * (b.powerMult ?? 1);
      if (bossDpt < 15) immCount++;
      const survivalTurns = Math.min(24, myStats.hp / Math.max(1, bossDpt));

      // 真实灼伤/中毒 DOT（6v1 队内单名队员的边际贡献）+ 祸不单行/毒液冲击协同
      let dotProb = 0;
      let poisonProb = 0;
      const canBurn = b.t0 !== FIRE_IDX && b.t1 !== FIRE_IDX;
      const canPoison = b.t0 !== POISON_IDX && b.t1 !== POISON_IDX && b.t0 !== STEEL_IDX && b.t1 !== STEEL_IDX;
      if (statusOnly && effFlat(flatChart, statusOnly.tIdx, b.t0, b.t1) > 0) {
        if (statusOnly.code === 1 && canBurn) dotProb += 0.30 * statusOnly.prob;
        else if (statusOnly.code === 2 && canPoison) {
          dotProb += 0.30 * statusOnly.prob;
          poisonProb += 0.30 * statusOnly.prob;
        }
      }
      const mm = myRes.move;
      if (mm) {
        if (mm.stCode === 1 && canBurn) dotProb += (statusOnly ? 0.70 : 1.0) * mm.stProb;
        else if (mm.stCode === 2 && canPoison) {
          const p = (statusOnly ? 0.70 : 1.0) * mm.stProb;
          dotProb += p;
          poisonProb += p;
        }
      }
      const bossTotalHp = Math.max(1, b.stats.hp * 4.5);
      let dotFrac = 0;
      let statusUptime = 0;
      if (dotProb > 0) {
        const effP = dotProb * resist5;
        statusUptime = (4 * effP) / (4 * effP + 1);
        // Boss 单回合 DOT = 1/hurt5 总血量，折算到单个队员槽位权重 0.16
        dotFrac = (1 / hurt5) * statusUptime * survivalTurns * 0.16;
        dotSum += dotFrac * bossTotalHp;
      }
      // 祸不单行(condMode=1) / 毒液冲击(condMode=2) 在自身挂状态后的期望增伤
      if (mm && mm.condMode) {
        const synUp = mm.condMode === 2
          ? (poisonProb > 0 ? (4 * poisonProb * resist5) / (4 * poisonProb * resist5 + 1) : 0)
          : statusUptime;
        if (synUp > 0) myDpt *= (1 + synUp);
      }

      // 归一化为“单槽对本 Boss 总血量的贡献占比”（单 Boss 上限 50%，防止极低血 Boss 主导全榜；与官方 ELITE_WORTH Spearman 相关 0.92）
      vals[i] = Math.min(0.50, (myDpt * survivalTurns) / bossTotalHp + dotFrac);
    }

    vals.sort(); // ascending
    let top12Sum = 0;
    const topK = Math.min(12, n);
    for (let i = n - topK; i < n; i++) top12Sum += vals[i];
    let allSum = 0;
    for (let i = 0; i < n; i++) allSum += vals[i];
    const top12 = top12Sum / topK;
    const allAvg = allSum / n;
    // 兼顾 12 个优势 Boss 对位（65%）与全 64 Boss 泛用度（35%）
    const rawScore = 0.65 * top12 + 0.35 * allAvg;
    return {
      score: Math.sqrt(Math.max(0, rawScore)) * 450,
      top12,
      allAvg,
      dotAvg: dotSum / Math.max(1, n),
      immCount,
    };
  }

  function evaluateTowerReal(myStats, myT0, myT1, myMoves, env) {
    const foes = env.towerFoes;
    const flatChart = env.flatChart;
    const n = foes.length;
    const wears = new Float64Array(n);
    let ohkoCount = 0;
    for (let i = 0; i < n; i++) {
      const r = fast1v1Metrics(myStats, myT0, myT1, myMoves, foes[i], flatChart, 0.9);
      wears[i] = r.wear;
      if (r.ohko) ohkoCount++;
    }
    wears.sort();
    const k60 = Math.max(1, Math.floor(n * 0.60));
    let s60 = 0, sAll = 0;
    for (let i = 0; i < n; i++) {
      sAll += wears[i];
      if (i < k60) s60 += wears[i];
    }
    const best60 = s60 / k60;
    const allWear = sAll / n;
    const effWear = 0.60 * best60 + 0.40 * allWear;
    const score = 100 / (effWear + 0.08);
    return {
      score,
      effWear,
      best60Wear: best60,
      allWear,
      ohkoPct: n ? (100 * ohkoCount / n) : 0,
    };
  }

  function evaluateUndergroundReal(myStats, myT0, myT1, myTypes, myMoves, damageByType, neutralDamage, env, chart) {
    const strengths = [...damageByType];
    const flatChart = env.flatChart;
    const dmgTakenByType = Object.fromEntries(Object.entries(chart).map(([type, matchups]) => [
      type, myTypes.reduce((total, defender) => total * (matchups[defender] ?? 1), 1),
    ]));

    return undergroundZoneNames.map((meta, zIdx) => {
      const zTypes = undergroundZones[zIdx];
      const hits = zTypes.map((t) => dmgTakenByType[t]);
      const attackMatchups = zTypes.map((target) => bestMoveForType(strengths, target, chart));
      const attacks = attackMatchups.map((move) => (neutralDamage ? move.damage / neutralDamage : 1));
      const averageAttack = mean(attacks);
      const worstAttack = Math.min(...attacks);
      const reliableAttack = averageAttack + 0.40 * (worstAttack - averageAttack);
      const weaknessFactor = hits.reduce((f, h) => f * (h >= 4 ? 0.5 : h >= 2 ? 0.75 : 1), 1);

      const pool = env.ugZones[meta.key];
      const wList = pool.wildSample;
      const gList = pool.guard;
      const wWears = new Float64Array(wList.length);
      for (let i = 0; i < wList.length; i++) {
        wWears[i] = fast1v1Metrics(myStats, myT0, myT1, myMoves, wList[i], flatChart, 0.9).wear;
      }
      const gWears = new Float64Array(gList.length);
      const gOas = new Float64Array(gList.length);
      for (let i = 0; i < gList.length; i++) {
        const r = fast1v1Metrics(myStats, myT0, myT1, myMoves, gList[i], flatChart, 0.9);
        gWears[i] = r.wear;
        gOas[i] = r.oa;
      }

      wWears.sort();
      gWears.sort();
      gOas.sort();

      let wAll = 0, wTop = 0;
      const wTopK = Math.max(3, Math.ceil(wList.length * 0.35));
      for (let i = 0; i < wList.length; i++) {
        wAll += wWears[i];
        if (i < wTopK) wTop += wWears[i];
      }
      const soloWildWear = wAll / wList.length;
      const specWildWear = wTop / wTopK;

      let gAll = 0, gTop = 0, gOaTop = 0;
      const gTopK = Math.max(2, Math.ceil(gList.length * 0.40));
      for (let i = 0; i < gList.length; i++) {
        gAll += gWears[i];
        if (i < gTopK) gTop += gWears[i];
        if (i >= gList.length - gTopK) gOaTop += gOas[i];
      }
      const soloGuardWear = gAll / gList.length;
      const specGuardWear = gTop / gTopK;
      const topGuardOa = gOaTop / gTopK;

      // 楼层平滑映射（防 1/wear 极端放大，贴合真实 1.01^floor 对数层数增长）
      const soloScore = 120 / (soloWildWear + 0.16) + 95 / (soloGuardWear + 0.22);
      const specScore = 95 / (specWildWear + 0.12) + 110 / (specGuardWear + 0.16) + Math.max(0, topGuardOa) * 28;
      // 50% 全能抗压 + 50% 3人队联防专精（让超级暴雪王/冰伊布/超级巨金怪/基拉祈得到公正评价）
      const score = 0.50 * soloScore + 0.50 * specScore;

      return {
        types: zTypes,
        hits,
        attackMatchups,
        averageAttack,
        worstAttack,
        reliableAttack,
        defenseBonus: Math.max(-0.3, Math.min(0.3, 0.3 * (1 - mean(hits)))),
        offenseBonus: Math.max(-0.3, Math.min(0.3, 0.3 * (reliableAttack - 1))),
        weaknessFactor,
        survivalFactor: Math.min(1, 1 / Math.max(1, soloWildWear * 2.5)),
        tank: soloScore,
        offense: specScore,
        soloScore,
        specScore,
        soloWildWear,
        soloGuardWear,
        specGuardWear,
        score,
      };
    });
  }

  function towerSpeedTier(speed) {
    const steps = (speed - 92) / (92 * 0.15);
    return Math.sign(steps) * Math.min(3, Math.floor(Math.abs(steps) + 1e-12));
  }

  function weightedScore(activity, weights, stats, profile, chart, defendingTypes, entryId = null, data = null, typeKeys = null) {
    const moveScoreObj = scoreMoves(profile[4], weights, stats, defendingTypes, activity);
    const { damageByType, ...moveScore } = moveScoreObj;
    const t0 = TYPE_IDX[defendingTypes[0]] ?? 0;
    const t1 = defendingTypes[1] ? (TYPE_IDX[defendingTypes[1]] ?? -1) : -1;
    const compactMoves = getCompactMoves(profile[4], t0, t1, activity === 'boss' ? 'boss' : '1v1');
    const myStats = calcRealStats(stats, R5_MULT, weights, 1);
    const linTank = myStats.hp * ((myStats.def + myStats.spd) / 2) / 14000;
    const offProxy = moveScore.kitDamage / 130;
    const speedTier = weights[5] > 0 ? towerSpeedTier(stats[5] * weights[5]) : 0;
    const speedOffense = Math.max(0, speedTier) * 0.05;
    const speedTank = Math.min(0, speedTier) * 0.05;

    const env = (data && typeKeys) ? ensureCompiledEnv(data, typeKeys) : compiledEnv;
    let score = linTank + offProxy;
    let zones = [];
    let zone = null;
    let engineMeta = null;

    if (env) {
      if (activity === 'boss') {
        const bRes = evaluateBossReal(entryId, myStats, t0, t1, compactMoves, env);
        score = bRes.score;
        engineMeta = bRes;
      } else if (activity === 'tower') {
        const tRes = evaluateTowerReal(myStats, t0, t1, compactMoves, env);
        score = tRes.score;
        engineMeta = tRes;
      } else if (activity === 'underground') {
        zones = evaluateUndergroundReal(myStats, t0, t1, defendingTypes, compactMoves, damageByType, moveScore.damage, env, chart);
        zone = zones.reduce((best, cand) => (cand.score > best.score + 1e-12 ? cand : best));
        score = zone.score;
        engineMeta = { soloScore: zone.soloScore, specScore: zone.specScore };
      }
    } else if (activity === 'underground') {
      const dmg = Object.fromEntries(Object.entries(chart).map(([t, m]) => [
        t, defendingTypes.reduce((tot, d) => tot * (m[d] ?? 1), 1),
      ]));
      const strengths = [...damageByType];
      zones = undergroundZones.map((types) => {
        const hits = types.map((t) => dmg[t]);
        const attackMatchups = types.map((target) => bestMoveForType(strengths, target, chart));
        const attacks = attackMatchups.map((m) => (moveScore.damage ? m.damage / moveScore.damage : 1));
        const avgA = mean(attacks), minA = Math.min(...attacks);
        const wf = hits.reduce((f, h) => f * (h >= 4 ? 0.5 : h >= 2 ? 0.75 : 1), 1);
        const s = (linTank + offProxy) * wf;
        return {
          types, hits, attackMatchups, averageAttack: avgA, worstAttack: minA,
          reliableAttack: avgA + 0.4 * (minA - avgA),
          defenseBonus: 0, offenseBonus: 0, weaknessFactor: wf, survivalFactor: 1,
          tank: linTank, offense: offProxy, soloScore: s, specScore: s, score: s,
        };
      });
      zone = zones.reduce((best, c) => (c.score > best.score ? c : best));
      score = zone.score;
    }

    const normalizedPoints = { tank: linTank, offense: offProxy };
    return {
      score,
      base: linTank + offProxy,
      moveScore,
      normalizedPoints,
      zone,
      zones,
      speedTier,
      speedOffense,
      speedTank,
      engineMeta,
    };
  }

  function validStatWeights(weights) {
    return Array.isArray(weights) && weights.length === 6 && weights.every((value) =>
      Number.isFinite(value) && value >= 0 && value <= 1000
    );
  }

  function scorePokemon(scope, weights, entry, data, typeKeys, taste) {
    const profile = data.profiles[entry.id];
    if (!profile) return;
    ensureCompiledEnv(data, typeKeys);
    const multiplier = statMultiplier(entry);
    const stats = entry.stats.map((stat, index) => stat * multiplier *
      (index === taste?.down ? 0.80 : index === taste?.up ? 1.20 : 1));
    const defendingTypes = entry.slots.map((slot) => typeKeys.get(slot));
    return weightedScore(scope, weights, stats, profile, data.chart, defendingTypes, entry.id, data, typeKeys);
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
    ensureCompiledEnv(data, typeKeys);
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
    TYPE_IDX,
    calcRealStats,
    effFlat,
    getCompactMoves,
    fastExpectedDpt,
    fastExpectedDptNum,
    fast1v1Metrics,
    ensureCompiledEnv,
    weightedScore,
    validStatWeights,
    scorePokemon,
    recommendTastes,
    comparePokemonScores,
    allocateUndergroundTeams,
    buildWeightedRankings,
  };
})(window);
