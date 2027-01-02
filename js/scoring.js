'use strict';

// PokéCatch v0.6.41 Boss、异常与敌池。采用 100 级连续数值近似，不逐回合模拟。
// - Boss 战：按非世界首领的独立精英 V 配置等权计入。异色采用独立 HP、攻击倍率与属性加成。
// - 对战塔：全量候选池，按楼层对应的异色席位混合两套战损分布。
// - 地下探险：对接 12 大主题真实 1–6 世代野怪池 + 每 10 层 2× 神奥 Top 10 守卫池，结合 autoSwitch 联防专精收益
// 种族值顺序：HP(0), 攻击(1), 防御(2), 特攻(3), 特防(4), 速度(5)
(function (global) {
  const defaultWeights = {
    boss: [1, 1, 1, 1, 1, 0],
    underground: [1, 1, 1, 1, 1, 1],
    tower: [1, 1, 1, 1, 1, 1],
  };

  const defaultScenario = Object.freeze({ boss: 'elite', tower: 3 });
  let scenario = defaultScenario;
  function setScenario({ boss, tower }) {
    if (!['elite', 'chroma'].includes(boss) || ![0, 1, 2, 3].includes(tower)) {
      throw new Error('无效的敌方配置');
    }
    scenario = { boss, tower };
  }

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

  function calcRealStats(rawStats, mult = 1, weights = null, hpMult = 1, legendZone = false) {
    const w0 = weights ? weights[0] : 1;
    const w1 = weights ? weights[1] : 1;
    const w2 = weights ? weights[2] : 1;
    const w3 = weights ? weights[3] : 1;
    const w4 = weights ? weights[4] : 1;
    const w5 = weights ? weights[5] : 1;
    const hpBase = Math.max(1, (2 * rawStats[0] * w0 + 110) * mult);
    return {
      hp: Math.max(1, hpBase * 2.5 * (legendZone ? 1 : 1.1) * hpMult),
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
  // 1–5 主异常，6 混乱单独计时，7 三重攻击在命中后等概率选灼伤、麻痹或冰冻。
  const ST_CODE = { burn: 1, poison: 2, freeze: 3, paralysis: 4, sleep: 5, confusion: 6, tri: 7 };
  const triCodes = [1,4,3];
  const statusRules = global.PC_ENGINE_DATA.statusRules;
  const attackChance = (slug,raw) => Math.min(raw,statusRules.caps[slug] ?? 30);
  const lockResist = n => Math.max(statusRules.resist.FLOOR,statusRules.resist.STEP ** n);
  const lockMean = mean(Array.from({length:statusRules.resist.EDGE_LANDS},(_,i)=>lockResist(i)));
  const isLock = code => code >= 3 && code <= 5;
  const pureById = {};
  for (const [id,rows] of Object.entries(global.PC_ENGINE_DATA.statusLearn)) {
    pureById[id] = rows.map(([level,slug,type,condition,chance]) =>
      ({level,slug,tIdx:TYPE_IDX[type],code:ST_CODE[condition],prob:chance/100,statusOnly:true}));
  }

  // _s 检查正威力之后才由 attacksOf 排除系统黑名单，二者顺序不能交换。
  const hasBlockedPower=(id,level,bans)=>statusRules.banGuards[id]?.some(([lv,k])=>lv<=level&&!bans.includes(k));
  function statusChoice(id,level,bans,target,chart) {
    const rows=pureById[id];
    if (!rows) return null;
    const respectBan=bans?.length && (hasBlockedPower(id,level,bans) || global.PC_WEIGHT_DATA.profiles[id][4].some(m=>m[6]<=level&&!bans.includes(m[5])));
    const {t0,t1}=target.face || target;
    for(let i=rows.length-1;i>=0;i--){
      const s=rows[i];
      if (s.level>level || (respectBan&&bans.includes(s.slug))) continue;
      if (s.code===6 ? target.confused : target.status) continue;
      if (canApply(s.code,t0,t1) && effFlat(chart,s.tIdx,t0,t1)>0) return s;
    }
    return null;
  }

  const rules = global.PC_ENGINE_DATA?.moveRules;
  const statusMask = (names) => (names || []).reduce((mask, key) => mask | (1 << ST_CODE[key]), 0);
  const conditions = Object.fromEntries(Object.entries(rules?.powerIf || {}).map(([slug, rule]) =>
    [slug, { ...rule, foeMask: statusMask(rule.foe), selfMask: statusMask(rule.self) }]));

  // 评分用等权血量样本（均值 0.60），有回合状态时直接代入当前比例。
  const hpSamples = [1, 0.9, 0.75, 0.55, 0.35, 0.05];
  function movePower(slug, base, ownHp, foeHp, ownStatus = 0, foeStatus = 0) {
    const hp = rules?.powerHp[slug];
    if (hp?.low) {
      const bucket = Math.floor(48 * Math.min(1, ownHp));
      return hp.low.find(([limit]) => bucket <= limit)[1];
    }
    if (hp) return Math.max(1, base * (hp.foe ? foeHp : ownHp));
    const rule = conditions[slug];
    if (!rule) return base;
    return ((rule.half && foeHp <= 0.5) || (rule.selfMask & (1 << ownStatus)) ||
      (rule.foeMask & (1 << foeStatus))) ? base * 2 : base;
  }

  function expectedPower(slug, base) {
    if (!rules?.powerHp[slug] && !conditions[slug]?.half) return base;
    return mean(hpSamples.map((hp) => movePower(slug, base, hp, hp)));
  }

  function turnPower(move, hp, foeHp, status, foeStatus) {
    return move.basePower == null ? move.power : movePower(move.slug, move.basePower, hp, foeHp, status, foeStatus);
  }

  function clearsStatus(move, status) {
    return !!(move.condition?.cure && (move.condition.foeMask & (1 << status)));
  }

  function pickTurnMove(att, moves, def, t0, t1, chart, hp, foeHp, status, foeStatus, level = null) {
    let best = 0, choice = null;
    for (const m of moves) {
      const eff = effFlat(chart, m.tIdx, t0, t1);
      if (eff <= 0) continue;
      // 地下按实际等级选招。解除异常的招式在选招阶段按基础威力，命中时再算倍伤。
      const power = level != null && m.condition?.cure ? m.basePower : turnPower(m, hp, foeHp, status, foeStatus);
      const atk = m.isPhys ? att.atk * (status === 1 && !m.condition?.fullAtk ? 0.75 : 1)
        : att.spa * (status === 2 ? 0.75 : 1);
      const defense = m.isPhys ? def.def : def.spd;
      const weakened = level != null && foeStatus === (m.isPhys ? 5 : 3);
      const factor = level == null ? 0.84 : (2 * level / 5 + 2) / 50;
      const damage = (factor * power * atk / (weakened ? Math.max(1, defense * 0.75) : defense) + 2) * eff * m.dmgFactor;
      if (damage > best) { best = damage; choice = m; }
    }
    return choice;
  }

  function usableMoves(raw, level = 100, bans = [], id = null) {
    const learned = level >= 100 ? raw : raw.filter((m) => (m[6] || 1) <= level);
    if (!bans?.length) return learned;
    const banned = new Set(bans);
    const allowed = learned.filter((m) => !banned.has(m[5]));
    return (allowed.length || hasBlockedPower(id,level,bans)) ? allowed : learned;
  }

  const compactMoveCache = new WeakMap();
  function getCompactMoves(profileMoves, ownerT0, ownerT1, keepAll = false) {
    let byOwner = compactMoveCache.get(profileMoves);
    const ownerKey = (ownerT0 * 32 + ownerT1 + 1) * 2 + Number(keepAll);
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
      const power = expectedPower(slug, basePower);
      const isPhys = m[1] === 1;
      const condition = conditions[slug];
      // 条件满足后可能反超同属性同类别的普通招式，不能预先淘汰。
      const k = keepAll ? i : condition || rules?.powerHp[slug] ? slug : tIdx * 2 + (isPhys ? 1 : 0);
      const effPow = power * acc * 0.01;
      const prev = bestByKey.get(k);
      if (!prev || effPow > prev.effPow) {
        const stab = (tIdx === ownerT0 || tIdx === ownerT1) ? 1.5 : 1;
        const st = m[7];
        const onHit = st ? attackChance(slug,st[1])/100 : 0;
        bestByKey.set(k, {
          tIdx,
          isPhys,
          power,
          acc,
          effPow,
          // 预乘: stab * (acc/100) * 0.925
          dmgFactor: stab * (acc * 0.01) * 0.925,
          stCode: st ? (ST_CODE[st[0]] || 0) : 0,
          onHit, stProb: (acc / 100) * onHit,
          slug, basePower, condition,
        });
      }
    }
    const list = [...bestByKey.values()];
    list.conditional = list.filter((m) => m.condition?.foeMask || m.condition?.selfMask);
    list.hasDynamic = list.some((m) => m.condition || rules?.powerHp[m.slug]);
    if (!byOwner) {
      byOwner = new Map();
      compactMoveCache.set(profileMoves, byOwner);
    }
    byOwner.set(ownerKey, list);
    return list;
  }

  // 已施加状态时重新比较条件招式与原最佳招式。只加算命中后的增量，避免把常数 +2 也翻倍。
  function statusGain(moves, stats, foe, chart, best, targetCode, selfCode) {
    let boosted = best;
    for (const m of moves.conditional) {
      const rule = m.condition;
      if (!(rule.foeMask & (1 << targetCode)) && !(rule.selfMask & (1 << selfCode))) continue;
      const ratio = m.isPhys ? stats.atk / foe.stats.def : stats.spa / foe.stats.spd;
      const damage = (0.84 * 2 * m.basePower * ratio + 2) * m.dmgFactor * effFlat(chart, m.tIdx, foe.t0, foe.t1) * (foe.field?.[m.tIdx] ?? 1);
      boosted = Math.max(boosted, damage);
    }
    return boosted - best;
  }

  function canApply(code, t0, t1) {
    if (code === 1) return t0 !== FIRE_IDX && t1 !== FIRE_IDX;
    if (code === 2) return t0 !== POISON_IDX && t1 !== POISON_IDX && t0 !== STEEL_IDX && t1 !== STEEL_IDX;
    if (code === 3) return t0 !== ICE_IDX && t1 !== ICE_IDX;
    if (code === 4) return t0 !== TYPE_IDX.electric && t1 !== TYPE_IDX.electric;
    return code === 5 || code === 6;
  }

  // 无分配高速期望伤害（返回 bestDpt，可选将最佳招式索引写入 outRef）
  function fastExpectedDpt(attStats, attMoves, defStats, defT0, defT1, flatChart, field = null) {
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
      const dmg = (0.84 * m.power * atkVal / defVal + 2) * eff * m.dmgFactor * (field?.[m.tIdx] ?? 1);
      if (dmg > best) {
        best = dmg;
        bestMove = m;
      }
    }
    return bestMove ? { dpt: best, move: bestMove } : { dpt: 0, move: null };
  }

  function fastExpectedDptNum(attStats, attMoves, defStats, defT0, defT1, flatChart, field = null) {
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
      const dmg = (0.84 * m.power * atkVal / defVal + 2) * eff * m.dmgFactor * (field?.[m.tIdx] ?? 1);
      if (dmg > best) best = dmg;
    }
    return best;
  }

  // 本体对攻击招式全被免疫的情况使用无属性挣扎，命中遵循 ACC_CURVE [40, 150, 80]。
  const struggle = { power: 50, acc: 100 - 20 * (50 - 40) / (150 - 40), isPhys: true, typeless: true };
  function resolveEncounter(mons, foe, matchup, fight) {
    // 每次遭遇最多 3 或 6 人。正常攻击优先，无法命中的队员留到最后。
    // 每名队员至多进行一次有回合上限的实战，超时存活也不会被无限重选。
    const pending = [];
    for (let i = 0; i < mons.length; i++) {
      if (mons[i].hp > 0) pending.push(i);
    }
    pending.sort((a, b) => matchup(mons[b], b) - matchup(mons[a], a));
    const immune = [];
    for (const i of pending) {
      const won = fight(mons[i], foe, null);
      if (won === null) immune.push(i);
      else if (won) return true;
    }
    return immune.some(i => fight(mons[i], foe, struggle));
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
    const incoming = allyMoves.conditional?.length
      ? fastExpectedDpt(foe.stats, foe.moves, allyStats, allyT0, allyT1, flatChart) : null;
    const foeDpt = (incoming?.dpt ?? fastExpectedDptNum(foe.stats, foe.moves, allyStats, allyT0, allyT1, flatChart)) * foeDmgMult;
    if (incoming && myDpt > 0 && myDpt < foe.stats.hp) {
      // 只估计下一次追击，解除型招式不继承永久倍伤。
      const follow = Math.min(0.5, 1 - myDpt / foe.stats.hp);
      let gain = 0;
      if (canApply(bestStCode, fT0, fT1)) {
        gain = bestStProb * statusGain(allyMoves, allyStats, foe, flatChart, myDpt, bestStCode, 0);
      }
      const hit = incoming.move;
      if (hit && canApply(hit.stCode, allyT0, allyT1)) {
        gain = Math.max(gain, hit.stProb * statusGain(allyMoves, allyStats, foe, flatChart, myDpt, 0, hit.stCode));
      }
      myDpt += follow * gain;
    }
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
      // 保留原单挑战损近似。三重攻击分支先抽属性再判免疫，免疫分支不重抽。
      const mitigation = code => {
        if (!canApply(code,fT0,fT1)) return 0;
        if (code===3) return Math.min(0.32,bestStProb*1.4);
        if (code===4) return Math.min(0.28,bestStProb*(faster ? 0.35 : 0.75));
        if (code===1) return Math.min(0.18,bestStProb*0.45);
        if (code===5) return Math.min(0.30,bestStProb*1.1);
        if (code===6) return bestStProb*statusRules.confusion;
        return 0;
      };
      statusMit -= bestStCode===7 ? mean(triCodes.map(mitigation)) : mitigation(bestStCode);
    }
    const wear = Math.min(1.25, (foeHits * foeDpt * statusMit) / allyStats.hp);
    return { oa, wear, myDpt, foeDpt, turnsToKill, turnsToDie, faster, ohko: faster && exactTurns <= 1.0 };
  }

  // ==================== 真实敌池预编译缓存 ====================
  let compiledEnv = null;
  let compiledSourceRef = null;
  const R5_MULT = Math.pow(1.15, 5);

  // Gs：完整本系池排除免疫，再取按威力排序的下中位数。
  // 预编译双属性可用的四种组合，避免在每次打分时排序。
  function buildCounters(profile, t0, t1) {
    const all = getCompactMoves(profile, t0, t1, true).slice().sort((a,b) => a.basePower - b.basePower);
    const median = list => list[(list.length - 1) >> 1];
    const stab = all.filter(m => m.tIdx === t0 || m.tIdx === t1);
    return {
      byMask: [null, median(stab.filter(m => m.tIdx === t0)), median(stab.filter(m => m.tIdx === t1)), median(stab)],
      other: all.filter(m => m.tIdx !== t0 && m.tIdx !== t1),
    };
  }

  function bossCounter(foe, t0, t1, chart, best) {
    const mask = (effFlat(chart, foe.t0, t0, t1) ? 1 : 0) |
      (foe.t1 >= 0 && effFlat(chart, foe.t1, t0, t1) ? 2 : 0);
    // En 回退时优先选能打中的最低威力非本系，排除本轮主攻招式。
    return foe.counters.byMask[mask] || foe.counters.other.find(m =>
      m.slug !== best?.slug && effFlat(chart, m.tIdx, t0, t1) > 0) || best;
  }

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

    const buildFoe = (id, mult = 1, hpMult = 1, burstMove = null, powerMult = 1, legendZone = false) => {
      const info = dexById.get(id);
      const prof = data.profiles[id];
      if (!info || !prof) return null;
      const moves = getCompactMoves(prof[4], info.t0, info.t1);
      const stats = calcRealStats(info.stats, mult, null, hpMult, legendZone);
      const weather = legendZone && eng.bossWeather?.[id];
      const field = weather ? TYPE_LIST.map(t => weather[t] ?? 1) : null;
      const counters = legendZone ? buildCounters(prof[4], info.t0, info.t1) : null;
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
        counters,
        burstMove: burstObj, field,
        hpMult,
        powerMult,
        bst: info.stats[0] + info.stats[1] + info.stats[2] + info.stats[3] + info.stats[4] + info.stats[5],
      };
    };

    const bosses = [], chromaBosses = [];
    for (const [id, burst, hp, power, chromaHp, chromaPower] of eng.bosses || []) {
      const b = buildFoe(id, R5_MULT, hp, burst, power, true);
      const c = buildFoe(id, R5_MULT * (1 + eng.eliteCfg.chromaStat), chromaHp, burst, chromaPower, true);
      if (b && c) {
        bosses.push(b);
        chromaBosses.push(c);
      }
    }

    const towerFoes = [], shinyTowerFoes = [];
    const towerMult = R5_MULT * (1 + (eng.towerShiny?.stat || 0));
    for (const id of eng.towerFoes || []) {
      const f = buildFoe(id, R5_MULT);
      const shiny = buildFoe(id, towerMult);
      if (f && shiny) {
        towerFoes.push(f);
        shinyTowerFoes.push(shiny);
      }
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

    compiledEnv = {
      flatChart,
      bosses, chromaBosses,
      towerFoes, shinyTowerFoes,
      ugZones,
      statusMoves: pureById,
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
      const [type, statIndex, basePower, accuracy, , slug, , status] = moves[i];
      const power = expectedPower(slug, basePower);
      const attack = stats[statIndex] * weights[statIndex];
      if (attack <= 0 || power <= 0 || accuracy <= 0) continue;
      const effectivePower = power * accuracy * 0.01;
      const stab = types.includes(type) ? 1.5 : 1;
      const damage = ((2 * level / 5 + 2) * effectivePower * attack / targetDefense / 50 + 2) * stab * level;
      damageByType.set(type, Math.max(damageByType.get(type) ?? 0, damage));
      if (activity === 'boss' && status && status[1] > 0) {
        const [condition, chance] = status;
        const weight = condition==='tri' ? (statusWeights.burn+statusWeights.freeze+statusWeights.paralysis)/3 : statusWeights[condition];
        const benefit = (weight ?? 0) * accuracy * attackChance(slug,chance) / 10000;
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
    const bosses = scenario.boss === 'chroma' ? env.chromaBosses : env.bosses;
    const flatChart = env.flatChart;
    const { team = 6, hpPerAlly = 0.7, counter = 0.3, rage = 8, burst = 1 } = env.eliteCfg;
    const fullTeamHp = 1 + (team - 1) * hpPerAlly;
    const hurt5 = env.eliteCfg?.hurt5 || 60;
    const resist5 = env.eliteCfg?.resist5 ?? 0.60;
    const n = bosses.length;
    const vals = new Float64Array(n);
    let dotSum = 0;
    let immCount = 0;

    for (let i = 0; i < n; i++) {
      const b = bosses[i];
      const myRes = fastExpectedDpt(myStats, myMoves, b.stats, b.t0, b.t1, flatChart, b.field);
      let myDpt = myRes.dpt;

      const incoming = fastExpectedDpt(b.stats, b.moves, myStats, myT0, myT1, flatChart, b.field);
      const regDpt = incoming.dpt;
      let counterDpt = regDpt;
      const cm = bossCounter(b, myT0, myT1, flatChart, incoming.move);
      if (cm) {
        const ce = effFlat(flatChart, cm.tIdx, myT0, myT1);
        counterDpt = ce > 0
          ? (0.84 * cm.basePower * (cm.isPhys ? b.stats.atk : b.stats.spa) / (cm.isPhys ? myStats.def : myStats.spd) + 2) * ce * cm.dmgFactor * (b.field?.[cm.tIdx] ?? 1)
          : 0;
      }
      let burstDpt = regDpt;
      if (b.burstMove) {
        const bm = b.burstMove;
        const be = effFlat(flatChart, bm.tIdx, myT0, myT1);
        if (be > 0) {
          burstDpt = (0.84 * bm.power * (bm.isPhys ? b.stats.atk : b.stats.spa) / (bm.isPhys ? myStats.def : myStats.spd) + 2) * be * bm.dmgFactor * (b.field?.[bm.tIdx] ?? 1);
        }
      }
      // 采用本体 Zt 的满队期望权重。减员后的怒气加速不在此静态估算中。
      const bossDpt = (regDpt / team + counter * counterDpt + team / rage * burst * burstDpt) * (b.powerMult ?? 1);
      if (bossDpt < 15) immCount++;
      const survivalTurns = Math.min(24, myStats.hp / Math.max(1, bossDpt));

      // 真实灼伤/中毒 DOT（6v1 队内单名队员的边际贡献）+ 祸不单行/毒液冲击协同
      let dotProb = 0;
      let poisonProb = 0;
      // 先筛可施加的最后一个变化招式，只有存在合法变化招式才占用攻击机会。
      const pure = statusChoice(id,100,null,b,flatChart);
      const mm = myRes.move;
      const pureShare = pure ? (mm ? statusRules.select : 1) : 0;
      const hitShare = (1-pureShare) * (mm?.stProb || 0);
      if (pure?.code === 1) dotProb += pureShare * pure.prob;
      if (pure?.code === 2) poisonProb += pureShare * pure.prob;
      if (mm?.stCode === 1 && canApply(1,b.t0,b.t1)) dotProb += hitShare;
      if (mm?.stCode === 2 && canApply(2,b.t0,b.t1)) poisonProb += hitShare;
      if (mm?.stCode === 7 && canApply(1,b.t0,b.t1)) dotProb += hitShare / 3;
      dotProb += poisonProb;
      const bossTotalHp = Math.max(1, b.stats.hp * fullTeamHp);
      let dotFrac = 0;
      let statusUptime = 0;
      if (dotProb > 0) {
        const effP = dotProb * resist5;
        statusUptime = (statusRules.bossDot * effP) / (statusRules.bossDot * effP + 1);
        // Boss 单回合 DOT = 1/hurt5 总血量，折算到单个队员槽位权重 0.16
        dotFrac = (1 / hurt5) * statusUptime * survivalTurns * 0.16;
        dotSum += dotFrac * bossTotalHp;
      }
      if (myMoves.conditional?.length) {
        const uptime = (p) => statusRules.bossDot * p * resist5 / (1 + statusRules.bossDot * p * resist5);
        let gain = uptime(poisonProb) * statusGain(myMoves, myStats, b, flatChart, myDpt, 2, 0)
          + (statusUptime - uptime(poisonProb)) * statusGain(myMoves, myStats, b, flatChart, myDpt, 1, 0);
        for (const code of [3,4,5]) {
          if (!canApply(code,b.t0,b.t1)) continue;
          const secondary = mm?.stCode === code ? hitShare : mm?.stCode === 7 && code !== 5 ? hitShare/3 : 0;
          const p = secondary + (pure?.code === code ? pureShare * pure.prob : 0);
          if (p) gain = Math.max(gain, p * resist5 * lockMean * statusGain(myMoves, myStats, b, flatChart, myDpt, code, 0));
        }
        const hit = incoming.move;
        if (hit && canApply(hit.stCode, myT0, myT1)) {
          gain = Math.max(gain, hit.stProb * statusGain(myMoves, myStats, b, flatChart, myDpt, 0, hit.stCode));
        }
        myDpt += Math.max(0, 1 - 1 / survivalTurns) * gain;
      }

      // 归一化为“单槽对本 Boss 总血量的贡献占比”（单 Boss 上限 50%，防止极低血 Boss 主导全榜）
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
    // 兼顾 12 个优势 Boss 对位（65%）与全池 Boss 泛用度（35%）
    const rawScore = 0.65 * top12 + 0.35 * allAvg;
    return {
      score: Math.sqrt(Math.max(0, rawScore)) * 450,
      top12,
      allAvg,
      dotAvg: dotSum / Math.max(1, n),
      immCount, bossCount: n, bossMode: scenario.boss,
    };
  }

  function evaluateTowerReal(myStats, myT0, myT1, myMoves, env) {
    // 先算每个敌人两种状态的战损，再按席位展开。先平均属性会丢失先手和秒杀阈值。
    const shinySlots = scenario.tower;
    const mixed = shinySlots === 1 || shinySlots === 2;
    const n = env.towerFoes.length * (mixed ? 3 : 1);
    const wears = new Float64Array(n);
    let ohkoCount = 0, pos = 0;
    function addPool(foes, copies) {
      if (!copies) return;
      for (const foe of foes) {
        const r = fast1v1Metrics(myStats, myT0, myT1, myMoves, foe, env.flatChart, 0.9);
        for (let j = 0; j < copies; j++) wears[pos++] = r.wear;
        if (r.ohko) ohkoCount += copies;
      }
    }
    addPool(env.towerFoes, mixed ? 3 - shinySlots : Number(!shinySlots));
    addPool(env.shinyTowerFoes, mixed ? shinySlots : Number(!!shinySlots));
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
      shinySlots, foeCount: env.towerFoes.length,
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
    const compactMoves = getCompactMoves(profile[4], t0, t1);
    // v0.6.41 Game.maxHp 在传说区域内不乘通用 HP_BOOST，敌我两侧一致。
    const myStats = calcRealStats(stats, R5_MULT, weights, 1, activity === 'boss');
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
    // 档案比较单项满培养的理论评分。与个体能力预览共用本体口味曲线。
    const training = window.PCTraining;
    const ideal = taste && {
      h: training.keys[taste.down-1],
      up: { [training.keys[taste.up-1]]: window.PC_ENGINE_DATA.tastes.max },
    };
    const stats = entry.stats.map((stat,index) => stat * multiplier *
      (ideal ? training.multiplier(ideal,training.keys[index-1]) : 1));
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

  function buildWeightedRankings(scope, weights, pokemon, data, typeKeys, rarityKeys, excludeMega = false) {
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
    const placements = boardPlacements(scope, sorted, typeKeys, rarityKeys, excludeMega);
    return { scores, placements, bestScore, sorted };
  }

  function boardPlacements(scope, sorted, typeKeys, rarityKeys, excludeMega) {
    const candidates = excludeMega ? sorted.filter((entry) => !entry.isMega || entry.gemRarity === 'supreme') : sorted;
    const placements = [];
    for (const rarity of rarityKeys) {
      for (const [slot, type] of typeKeys) {
        const top = candidates.filter((entry) => entry.gemRarity === rarity && entry.slots.includes(slot)).slice(0, 4);
        placements.push(...top.map((entry, index) => ({ id: entry.id, type, rarity, activity: scope, tier: 'SABC'[index] })));
      }
    }
    return placements;
  }

  global.PCScoring = {
    defaultWeights,
    defaultScenario, setScenario,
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
    getCompactMoves, usableMoves, movePower, turnPower, clearsStatus, pickTurnMove,
    fastExpectedDpt,
    fastExpectedDptNum,
    bossCounter,
    fast1v1Metrics,
    resolveEncounter, struggle, canApply, attackChance, statusChoice,
    statusRules, isLock, lockResist, triCodes,
    ensureCompiledEnv,
    weightedScore,
    validStatWeights,
    scorePokemon,
    recommendTastes,
    comparePokemonScores,
    allocateUndergroundTeams,
    buildWeightedRankings, boardPlacements,
  };
})(window);
