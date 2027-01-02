'use strict';

// 💻 宝可梦电脑 + 🤖 地下探险协同派遣引擎 v3（基于 v0.6.401 源码 12 主题实机 autoSwitch 模型）
// 严格遵循 PokéCatch v0.6.401 源码规则：
// - 全员（含传说、洛托姆、超级进化）可分别拥有 1 只普通个体(n) + 1 只异色个体(s)，Rank(★0–★5) 独立养成
// - 异色加成按所属地区异色图鉴完成度计算：每满 10% +2%，最高 +20%（×1.00 ~ ×1.20）
// - v0.6.401 阿尔宙斯新规：全 18 形态共享每日 1 次出勤（普通/异色分开计次）、每队最多 1 只阿尔宙斯、进洞后对每只对手自动切换已拥有的同色最优石板形态、每满 1 形态 ★5 全阿尔宙斯 +1%（全 18 形态 ★5 共 +20%，与闪光图鉴乘算）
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
  const BOX_META_STORAGE_KEY = 'pokecatch-zh-box-meta-v1';
  const IMPORT_BACKUP_KEY = 'pokecatch-zh-box-before-import-v1';
  const LEGACY_BOX_KEY = 'pokecatch-zh-box-v1';
  const BAY_STORAGE_KEY = 'pokecatch-zh-bays-v1';
  const SHINYDEX_STORAGE_KEY = 'pokecatch-zh-shinydex-v1';
  const REGION_NAMES = ['关都', '城都', '丰缘', '神奥', '合众', '卡洛斯'];
  const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  const TASTE_STAT_LABELS = { atk: '攻', def: '防', spa: '特攻', spd: '特防', spe: '速' };
  const BOOKMARKLET_URL = 'javascript:(function%20S0(e)%7Bif(location.origin!%3D%3D%22https%3A%2F%2Fpokecatch-online.app%22)return%20alert(%22%E8%AF%B7%E5%9C%A8%E6%B8%B8%E6%88%8F%E9%A1%B5%E4%BD%BF%E7%94%A8%20%2F%20Open%20the%20game%20first%22)%3Bconst%20a%3DlocalStorage.getItem(%22gachamon-save-v1%22)%3Bif(!a)return%20alert(%22%E6%9C%AA%E6%89%BE%E5%88%B0%E6%9C%AC%E6%9C%BA%E5%AD%98%E6%A1%A3%20%2F%20No%20local%20save%22)%3Bconst%20r%3Dnew%20Blob(%5BJSON.stringify(e(JSON.parse(a)))%5D%2C%7Btype%3A%22application%2Fjson%22%7D)%2Ct%3Ddocument.createElement(%22a%22)%3Bt.href%3DURL.createObjectURL(r)%2Ct.download%3D%22pokecatch-box.json%22%2Ct.click()%2CsetTimeout(()%3D%3EURL.revokeObjectURL(t.href)%2C3e4)%7D)(function%20g1(e)%7Bvar%20k%2Cu%2Cg%2Cp%2Cs%2Cy%2Ch%2Cj%3Bconst%20a%3D%5B%5D%2Cr%3D%5B%5D%2Ct%3Dnew%20Map%2Ci%3D(k%3De.candy)%3D%3Dnull%3Fvoid%200%3Ak.run%2Cd%3D%5B%22atk%22%2C%22spa%22%2C%22def%22%2C%22spd%22%2C%22spe%22%5D%3Bfunction%20l(b%2Cz)%7Bvar%20v%2Cx%2CS%2CA%3Bif(b.lent)return%3Bz%3D%3D%3D%22box%22%26%26b.uid!%3Dnull%26%26t.set(b.uid%2Ca.length)%2Cz%3D%3D%3D%22box%22%26%26i%26%26b.uid!%3Dnull%26%26i.mons.some(R%3D%3ER.src%3D%3D%3Db.uid)%26%26r.push(a.length)%3Bconst%20q%3Db.reg%3D%3D%3D%22kanto2%22%3F%22johto%22%3Ab.reg%7C%7C%22kanto%22%2CI%3D%7B%7D%3Bfor(const%20R%20of%20d)(x%3D(v%3Db.taste)%3D%3Dnull%3Fvoid%200%3Av.up)!%3Dnull%26%26x%5BR%5D%26%26(I%5BR%5D%3DNumber(b.taste.up%5BR%5D))%3Ba.push(%7Bid%3ANumber(b.id)%2Clevel%3ANumber(b.level)%2Crank%3ANumber(b.rank%3F%3F0)%2Cshiny%3A!!b.shiny%2Csource%3Az%2Caway%3Aq%3D%3D%3D((S%3De.link)%3D%3Dnull%3Fvoid%200%3AS.to)%2Cup%3AI%2Ch%3Ad.includes((A%3Db.taste)%3D%3Dnull%3Fvoid%200%3AA.h)%3Fb.taste.h%3A%22%22%2Cban%3A(b.ban%3F%3F%5B%5D).filter(R%3D%3E%2F%5E%5Ba-z0-9-%5D%2B%24%2F.test(R)%26%26typeof%20R%3D%3D%22string%22)%7D)%7Dfor(const%20b%20of%20e.mons)l(b%2C%22box%22)%3Bfor(const%20b%20of((u%3De.under)%3D%3Dnull%3Fvoid%200%3Au.slots)%3F%3F%5B%5D)for(const%20z%20of%20b.mons%3F%3F%5B%5D)l(z%2C%22under%22)%3Bfor(const%20b%20of((g%3De.pension)%3D%3Dnull%3Fvoid%200%3Ag.mons)%3F%3F%5B%5D)l(b.mon%2C%22daycare%22)%3Bconst%20n%3DObject.keys(e.dex%3F%3F%7B%7D).filter(b%3D%3E%7Bvar%20z%3Breturn(z%3De.dex%5Bb%5D)%3D%3Dnull%3Fvoid%200%3Az.shiny%7D).map(Number)%3Blet%20o%3Bif(e.dex%26%26e.seen)%7Bconst%20b%3Dnew%20Set(a.map(v%3D%3Ev.id))%2Cz%3Dnew%20Set(a.filter(v%3D%3Ev.shiny).map(v%3D%3Ev.id))%3Bfor(const%20v%20of%5Be.tradeOut%2Ce.tradeIn%2C...e.worldOuts%3F%3F%5B%5D%2C...e.mktOut%3F%3F%5B%5D%5D)v!%3Dnull%26%26v.mon%26%26b.add(Number(v.mon.id))%2C(p%3Dv%3D%3Dnull%3Fvoid%200%3Av.mon)!%3Dnull%26%26p.shiny%26%26z.add(Number(v.mon.id))%3Bfor(const%20v%20of%5Bb%2Cz%5D)for(const%20x%20of%20v)x%3E%3D49301%26%26x%3C%3D49317%26%26v.add(493)%3Bconst%20q%3D%5B%5D%2CI%3D%5B%5D%3Bfor(const%20v%20of%20new%20Set(%5B...Object.keys(e.dex)%2C...Object.keys(e.seen)%5D))e.dex%5Bv%5D%26%26b.has(Number(v))%3Fq.push(Number(v))%3A(e.dex%5Bv%5D%7C%7Ce.seen%5Bv%5D)%26%26I.push(Number(v))%3Bif(o%3D%7Bcaught%3Aq%2Cseen%3AI%7D%2Ce.seenShiny)%7Bconst%20v%3Dnew%20Set(%5B...n%2C...Object.keys(e.seenShiny).filter(x%3D%3Ee.seenShiny%5Bx%5D).map(Number)%5D)%3Bo.shiny%3D%7Bcaught%3A%5B...z%5D%2Cseen%3A%5B...v%5D.filter(x%3D%3E!z.has(x))%7D%7D%7Dconst%20f%3De.under%2Cw%3Df%26%26%7Bextra%3Af.extra%3F%3F0%2Cslots%3AMath.max(1%2B(f.extra%3F%3F0)%2C((s%3Df.slots)%3D%3Dnull%3Fvoid%200%3As.length)%3F%3F0)%2Cbest%3Af.best%3F%3F0%7D%3Bif(w)%7Bconst%20b%3Dv%3D%3EArray.isArray(v)%3Fv.filter(x%3D%3Et.has(x)).map(x%3D%3Et.get(x))%3A%5B%5D%2Cz%3Db(e.road)%2Cq%3D%5B...new%20Set(Object.entries(e.eventTeams%3F%3F%7B%7D).flatMap((%5Bv%2Cx%5D)%3D%3Ev.startsWith(%22raid%3A%22)%3Fb(x)%3A%5B%5D))%5D%2CI%3DArray.from(%7Blength%3Aw.slots%7D%2C(v%2Cx)%3D%3E%7Bvar%20S%3Breturn%20b((S%3De.eventTeams)%3D%3Dnull%3Fvoid%200%3AS%5B%22under%3A%22%2Bx%5D)%7D)%3B(z.length%7C%7Cq.length%7C%7CI.some(v%3D%3Ev.length))%26%26(w.assignments%3D%7Broad%3Az%2Craid%3Aq%2Cdrafts%3AI%7D)%7Dlet%20c%3Bif(%22adv%22in%20e%7C%7Ce.elite%7C%7Ce.eliteLeague)%7Bconst%20b%3D%5B1%2C2%2C3%2C4%2C5%5D%2Cz%3D%7B%7D%2Cq%3D%7B%7D%3Bfor(const%5BI%2Cv%5Dof%20Object.entries(e.elite%3F%3F%7B%7D))%7Bif(!v%7C%7C!Number.isInteger(Number(I)))continue%3Bconst%20x%3Db.map(S%3D%3E%7Bvar%20A%3Breturn%5B%22gem%22%2C%22item%22%2C%22frame%22%2C%22capture%22%2C%22shiny%22%5D.includes((A%3Dv.got)%3D%3Dnull%3Fvoid%200%3AA%5BS%5D)%3Fv.got%5BS%5D%3A%22%22%7D)%3Bz%5BI%5D%3D%7Bbest%3Av.r%3Fv.r.t%3F%3F0%3Av.t%3F%3F0%2Cgot%3Ax%2Ccaptured%3A!!((y%3Dv.mc)!%3Dnull%26%26y.caught)%7C%7Cx%5B0%5D%3D%3D%3D%22capture%22%7D%7Dfor(const%5BI%2Cv%5Dof%20Object.entries(e.eliteLeague%3F%3F%7B%7D))%7Bif(!v%7C%7C!%5B%22kanto%22%2C%22johto%22%2C%22hoenn%22%2C%22sinnoh%22%2C%22unova%22%2C%22kalos%22%5D.includes(I))continue%3Bconst%20x%3Db.map(S%3D%3E%7Bvar%20A%2CR%3Breturn((A%3Dv.gems)%3D%3Dnull%3Fvoid%200%3AA%5BS%5D)%3D%3D%3Dnull%3Fnull%3A((R%3Dv.gems)%3D%3Dnull%3Fvoid%200%3AR%5BS%5D)%3F%3F%22%22%7D)%3Bq%5BI%5D%3D%7Bbest%3Av.t%3F%3F0%2Cgems%3Ax%7D%7Dif(c%3D%7Bzones%3Az%2Cleagues%3Aq%7D%2C%22adv%22in%20e)%7Bconst%20I%3D((h%3De.adv)%3D%3Dnull%3Fvoid%200%3Ah.badges)%3F%3F%5B%5D%2Cx%3D%5B%5B%22kanto%22%2C13%2C%22Ma%C3%AEtre%22%5D%2C%5B%22johto%22%2C29%2C%22Ma%C3%AEtre%20Johto%22%5D%2C%5B%22hoenn%22%2C47%2C%22Ma%C3%AEtre%20Hoenn%22%5D%2C%5B%22sinnoh%22%2C64%2C%22Ma%C3%AEtre%20Sinnoh%22%5D%2C%5B%22unova%22%2C82%2C%22Ma%C3%AEtre%20Unys%22%5D%2C%5B%22kalos%22%2C100%2C%22Ma%C3%AEtre%20Kalos%22%5D%5D.filter((%5B%2CS%2CA%5D)%3D%3E%7Bvar%20R%3Breturn((R%3De.adv)%3D%3Dnull%3Fvoid%200%3AR.unlocked)%3ES%7C%7CI.includes(A)%7D).map((%5BS%5D)%3D%3ES)%3Bc.access%3D%7Bunderground%3AI.includes(%22For%C3%AAt%22)%2Cregions%3Ax%2Cforms%3A%5B386%2C38601%2C38602%2C38603%5D.every(S%3D%3E%7Bvar%20A%3Breturn!!((A%3De.dex)!%3Dnull%26%26A%5BS%5D)%7D)%7D%7D%7Dreturn%7Bformat%3A%22pc-box-1%22%2CownedOnly%3A!0%2Cmons%3Aa%2CshinyDex%3An%2C...o%26%26%7BdexDisplay%3Ao%7D%2C...c%26%26%7BeliteProgress%3Ac%7D%2CautoSwitch%3Ae.autoSwitch!%3D%3D!1%2ClinkTo%3A((j%3De.link)%3D%3Dnull%3Fvoid%200%3Aj.to)%3F%3Fnull%2C...w%26%26%7Bunderground%3Aw%7D%2C...i%26%26%7BfactoryIndices%3Ar%7D%7D%7D)';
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
    { idx: 0,  key: 'volcanic',   name: '火山区', en: 'Volcanic',   icon: '🌋', color: '#fb923c', foes: ['fire', 'rock', 'ground'] },
    { idx: 1,  key: 'flooded',    name: '浸水区', en: 'Flooded',    icon: '🌊', color: '#38bdf8', foes: ['water', 'grass', 'electric'] },
    { idx: 2,  key: 'shadowy',    name: '暗影区', en: 'Shadowy',    icon: '🌑', color: '#a78bfa', foes: ['ghost', 'dark', 'poison'] },
    { idx: 3,  key: 'crystal',    name: '水晶区', en: 'Crystal',    icon: '💎', color: '#60a5fa', foes: ['ice', 'psychic', 'steel'] },
    { idx: 4,  key: 'tunnels',    name: '隧道区', en: 'Tunnels',    icon: '⛏️', color: '#f59e0b', foes: ['normal', 'bug', 'flying'] },
    { idx: 5,  key: 'ancient',    name: '远古区', en: 'Ancient',    icon: '🏛️', color: '#facc15', foes: ['dragon', 'fighting', 'fairy'] },
    { idx: 6,  key: 'lush',       name: '繁茂区', en: 'Lush',       icon: '🌿', color: '#22c55e', foes: ['grass', 'bug', 'fairy'] },
    { idx: 7,  key: 'industrial', name: '工业区', en: 'Industrial', icon: '⚙️', color: '#94a3b8', foes: ['electric', 'steel', 'poison'] },
    { idx: 8,  key: 'frozen',     name: '冰封区', en: 'Frozen',     icon: '❄️', color: '#0ea5e9', foes: ['ice', 'water', 'flying'] },
    { idx: 9,  key: 'ossuary',    name: '骸骨区', en: 'Ossuary',    icon: '💀', color: '#a8a29e', foes: ['ghost', 'ground', 'rock'] },
    { idx: 10, key: 'hideout',    name: '巢穴区', en: 'Hideout',    icon: '🐾', color: '#f43f5e', foes: ['fighting', 'dark', 'normal'] },
    { idx: 11, key: 'meteor',     name: '陨石区', en: 'Meteor',     icon: '☄️', color: '#c084fc', foes: ['dragon', 'fire', 'psychic'] },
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

  function saveShinyDex(next) {
    if (!trySave([[SHINYDEX_STORAGE_KEY, next]], '异色图鉴未保存')) return false;
    shinyDexPct = next;
    clearUnitEvalCache();
    window.PCApp?.syncShinyDex?.(shinyDexPct);
    return true;
  }

  function clampRank(val) {
    return Math.max(0, Math.min(5, Math.round(Number(val) || 0)));
  }

  // ==================== 状态与持久化 ====================
  let box = {};
  let boxMeta = {}; // { [unitKey]: { level?: number, up?: Record<string,number>, h?: string, ban?: string[] } }
  let boxView = 'owned';
  let boxLimit = 60;
  const unitEvalCache = new Map();
  function clearUnitEvalCache() { unitEvalCache.clear(); }
  const changeListeners = [];
  function notifyBoxChange() {
    for (const fn of changeListeners) {
      try { fn(); } catch {}
    }
  }

  let bayConfigs = ['flooded', 'volcanic', 'crystal', 'tunnels'];
  let dispatchView = 'bays';
  const START_FLOORS = [1, 25, 50, 75, 100, 150];
  const MAX_FLOOR = 1000;
  let simulationStart = 150;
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

  function sanitizeMetaEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const lv = Math.max(1, Math.min(100, Math.round(Number(raw.level) || 100)));
    const up = {};
    if (raw.up && typeof raw.up === 'object') {
      for (const k of ['atk', 'def', 'spa', 'spd', 'spe']) {
        const v = Number(raw.up[k]);
        if (Number.isFinite(v) && v > 0) up[k] = Math.min(25, Math.round(v * 1e6) / 1e6);
      }
    }
    const h = ['atk', 'def', 'spa', 'spd', 'spe'].includes(raw.h) ? raw.h : '';
    const ban = Array.isArray(raw.ban)
      ? [...new Set(raw.ban.filter((s) => typeof s === 'string' && /^[a-z0-9-]+$/.test(s)))]
      : [];
    const hasUp = Object.keys(up).length > 0;
    if (lv >= 100 && !hasUp && !h && !ban.length) return null;
    const out = {};
    if (lv < 100) out.level = lv;
    if (hasUp) out.up = up;
    if (h) out.h = h;
    if (ban.length) out.ban = ban;
    return out;
  }

  function sanitizeBoxMeta(rawObj) {
    const clean = {};
    if (!rawObj || typeof rawObj !== 'object') return clean;
    for (const [k, v] of Object.entries(rawObj)) {
      const m = sanitizeMetaEntry(v);
      if (m) clean[k] = m;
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
          trySave([[BOX_STORAGE_KEY, box]], '旧版电脑未迁移');
        }
      }
    } catch {}
    try {
      const rawMeta = localStorage.getItem(BOX_META_STORAGE_KEY);
      if (rawMeta) boxMeta = sanitizeBoxMeta(JSON.parse(rawMeta));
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

  function commitBox(nextBox, nextMeta = boxMeta) {
    const changes = [[BOX_STORAGE_KEY, nextBox]];
    if (nextMeta !== boxMeta) changes.push([BOX_META_STORAGE_KEY, nextMeta]);
    if (!trySave(changes, '电脑修改未保存')) return false;
    box = nextBox;
    boxMeta = nextMeta;
    clearUnitEvalCache();
    return true;
  }

  function getUnitMeta(unitKey) {
    return boxMeta[unitKey] || null;
  }

  const calcTasteMult = window.PCTraining.multiplier;

  // 预览只读个体元数据，避免打开方块页时为整个电脑计算地下评分。
  function tasteCandidates() {
    const result = [];
    for (const [id, variants] of Object.entries(box)) {
      const entry = pokemonById.get(Number(id));
      if (!entry) continue;
      for (const variant of ['n','s']) {
        if (!variants[variant]) continue;
        const unitKey = id + ':' + variant;
        const meta = getUnitMeta(unitKey);
        if (meta?.h) result.push({entry,unitKey,meta,rank:variants[variant].rank,shiny:variant === 's'});
      }
    }
    return result;
  }

  // 实战属性由个体决定，地下权重仅用于下方的评分计算。
  function calcUnitRealStats(entry, rank, shiny, meta = null) {
    const lv = Math.max(1, Math.min(100, Math.round(meta?.level || 100)));
    return scaledStats(entry, lv, getMultiplier(rank, shiny, entry), meta);
  }

  function scaledStats(entry, lv, mult, meta = null) {
    const s = entry.stats;
    const hpBase = Math.max(1, Math.floor((Math.floor(2 * s[0] * lv / 100) + lv + 10) * mult));
    const hpScale = Math.min(2.5, 1 + 1.5 * lv / 100) * 1.1;
    const statOf = (raw, key) => Math.max(1, Math.floor((Math.floor(2 * raw * lv / 100) + 5) * mult * calcTasteMult(meta, key)));
    return {
      level: lv,
      hp: Math.max(1, Math.floor(hpBase * hpScale)),
      atk: statOf(s[1], 'atk'),
      def: statOf(s[2], 'def'),
      spa: statOf(s[3], 'spa'),
      spd: statOf(s[4], 'spd'),
      spe: statOf(s[5], 'spe'),
      useSpeed: true,
    };
  }

  function getUnitMoves(entry, meta = null) {
    const profile = weightData.profiles[entry.id];
    if (!profile) return [];
    const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
    const t0 = scoring.TYPE_IDX[defendingTypes[0]] ?? 0;
    const t1 = defendingTypes[1] ? (scoring.TYPE_IDX[defendingTypes[1]] ?? -1) : -1;
    const useMoves = scoring.usableMoves(profile[4], meta?.level, meta?.ban, entry.id);
    return scoring.getCompactMoves(useMoves, t0, t1);
  }

  function computeShinyDexPctFromIds(shinyIds) {
    const regions = window.PC_ENGINE_DATA?.shinyDexRegions;
    if (!Array.isArray(regions) || regions.length !== 6 || !Array.isArray(shinyIds)) return null;
    const ownedSet = new Set();
    for (const rawId of shinyIds) {
      const id = Number(rawId);
      if (!Number.isFinite(id)) continue;
      ownedSet.add(id);
      const entry = pokemonById.get(id);
      if (entry?.baseId && !entry.isMega) {
        // 异形态（如彩粉蝶花纹、坚盾剑怪刀剑、花蓓蓓花色、雌性火炎狮/超能妙喵、南瓜精尺寸等）归并回基础物种 ID
        ownedSet.add(entry.baseId);
      } else if (id >= 20101 && id <= 20127) {
        // 未知图腾未入库字母形态归并回基础 ID #201
        ownedSet.add(201);
      }
    }
    return regions.map((ids) => {
      if (!ids.length) return 0;
      let got = 0;
      for (let i = 0; i < ids.length; i++) if (ownedSet.has(ids[i])) got++;
      return Math.max(0, Math.min(100, Math.floor((100 * got) / ids.length)));
    });
  }

  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const isId = value => (typeof value === 'number' || typeof value === 'string') && /^[1-9]\d*$/.test(value);
  const isRank = value => (typeof value === 'number' || typeof value === 'string') && /^[0-5]$/.test(value);

  function validateLegacyBox(parsed) {
    const wrapped = 'box' in parsed;
    const incoming = wrapped ? parsed.box : parsed;
    if (!isRecord(incoming) || (wrapped && 'version' in parsed && ![1, 2, 3].includes(parsed.version))) {
      throw new Error('无法识别电脑存档版本');
    }
    for (const [id, rec] of Object.entries(incoming)) {
      if (!isId(id) || !isRecord(rec)) throw new Error('请使用电脑存档，不能导入评分器配置或其他文件');
      if ('n' in rec || 's' in rec) {
        for (const variant of ['n', 's']) {
          if (!(variant in rec)) continue;
          if (!isRecord(rec[variant]) || !isRank(rec[variant].rank)) throw new Error('普通或异色个体的等阶无效');
        }
      } else if (!isRank(rec.rank) || ('shiny' in rec && typeof rec.shiny !== 'boolean')) {
        throw new Error('旧版个体记录无效');
      }
    }
    if ('boxMeta' in parsed && (!isRecord(parsed.boxMeta) || Object.entries(parsed.boxMeta)
      .some(([key, meta]) => !/^\d+:[ns]$/.test(key) || !isRecord(meta)))) throw new Error('电脑扩展数据格式无效');
    if ('bays' in parsed && (!Array.isArray(parsed.bays) || parsed.bays.length !== 4 ||
      parsed.bays.some(k => k !== '' && !zoneByKey.has(k)))) throw new Error('探险位配置无效');
    if ('shinyDexPct' in parsed && (!Array.isArray(parsed.shinyDexPct) || parsed.shinyDexPct.length !== 6 ||
      parsed.shinyDexPct.some(v => !Number.isFinite(v) || v < 0 || v > 100))) throw new Error('异色图鉴进度无效');
    return incoming;
  }

  function prepareBoxImport(parsed) {
    if (!isRecord(parsed)) throw new Error('请选择电脑存档 JSON');
    if ('format' in parsed) {
      if (parsed.format !== 'pc-box-1' || !Array.isArray(parsed.mons)) throw new Error('无法识别书签存档格式');
      if ('shinyDex' in parsed && (!Array.isArray(parsed.shinyDex) || !parsed.shinyDex.every(isId))) {
        throw new Error('异色图鉴编号无效');
      }
      const nextBox = {};
      const nextMeta = {};
      const bestScore = new Map();
      let rawCount = 0;
      let skippedUnknown = 0;
      let withTaste = 0;
      let withBan = 0;

      for (const m of parsed.mons) {
        if (!isRecord(m) || !isId(m.id) || ('rank' in m && !isRank(m.rank)) ||
            ('shiny' in m && typeof m.shiny !== 'boolean') ||
            ('level' in m && (!Number.isInteger(m.level) || m.level < 1 || m.level > 100))) {
          throw new Error('书签存档中的个体记录无效');
        }
        rawCount++;
        const id = Number(m.id);
        const entry = pokemonById.get(id);
        if (!entry) { skippedUnknown++; continue; }
        const isShiny = Boolean(m.shiny && canHaveShiny(entry));
        const variant = isShiny ? 's' : 'n';
        const rank = clampRank(m.rank);
        const lv = Math.max(1, Math.min(100, Math.round(Number(m.level) || 100)));
        const meta = sanitizeMetaEntry({ level: lv, up: m.up, h: m.h, ban: m.ban });
        const upSum = meta?.up ? Object.values(meta.up).reduce((a, b) => a + b, 0) : 0;
        const banCnt = meta?.ban?.length || 0;
        const unitKey = `${id}:${variant}`;
        // 重复个体自动保留最强一只（高阶 > 高级 > 口味拉满 > 禁招优化）
        const qual = rank * 1e6 + lv * 1e3 + upSum * 10 + (banCnt > 0 ? 1 : 0);
        if (bestScore.has(unitKey) && qual <= bestScore.get(unitKey)) continue;
        bestScore.set(unitKey, qual);
        if (!nextBox[id]) nextBox[id] = {};
        nextBox[id][variant] = { rank };
        if (meta) nextMeta[unitKey] = meta;
        else delete nextMeta[unitKey];
      }

      for (const meta of Object.values(nextMeta)) {
        if (meta.up || meta.h) withTaste++;
        if (meta.ban?.length) withBan++;
      }

      return {
        nextBox, nextMeta,
        info: {
          format: 'pc-box-1', rawCount, totalUnique: bestScore.size, skippedUnknown,
          withTaste, withBan, autoPct: computeShinyDexPctFromIds(parsed.shinyDex),
          duplicates: rawCount - skippedUnknown - bestScore.size,
        },
      };
    }

    const incoming = validateLegacyBox(parsed);
    const nextBox = sanitizeBoxData(incoming);
    return {
      nextBox, nextMeta: sanitizeBoxMeta(parsed.boxMeta), bays: parsed.bays,
      info: {
        format: 'legacy', totalUnique: countUnits(nextBox), autoPct: parsed.shinyDexPct,
        skippedUnknown: Object.keys(incoming).length - Object.keys(nextBox).length,
        duplicates: 0,
      },
    };
  }

  function countUnits(records) {
    return Object.values(records).reduce((n, rec) => n + Number(!!rec.n) + Number(!!rec.s), 0);
  }

  function boxSnapshot() {
    return { version: 3, box, boxMeta, bays: bayConfigs, shinyDexPct };
  }

  // 仅在导入时保留一份可恢复的 v3 快照。先读完原文，所有写入成功后再替换内存状态。
  function persistImport({ nextBox, nextMeta, bays, info }) {
    const changes = [];
    if (countUnits(box)) changes.push([IMPORT_BACKUP_KEY, boxSnapshot()]);
    changes.push([BOX_STORAGE_KEY, nextBox], [BOX_META_STORAGE_KEY, nextMeta]);
    if (bays) changes.push([BAY_STORAGE_KEY, { bays, teamSize, strictNoDupSpecies }]);
    if (info.autoPct) changes.push([SHINYDEX_STORAGE_KEY, info.autoPct]);

    writeChanges(changes, '未导入');
  }

  function trySave(changes, action) {
    try {
      writeChanges(changes, action);
      return true;
    } catch (err) {
      showToast(err.message);
      return false;
    }
  }

  // 多键操作先保存原始字符串，失败时只逆序恢复已经写成功的键。
  function writeChanges(changes, action) {
    let written = 0;
    const previous = [];
    try {
      if (changes.length > 1) {
        for (const [key] of changes) previous.push(localStorage.getItem(key));
      }
      for (const [key, value] of changes) {
        localStorage.setItem(key, JSON.stringify(value));
        written++;
      }
    } catch {
      let restored = true;
      while (written > 0) {
        const i = --written;
        const key = changes[i][0];
        try {
          if (previous[i] === null) localStorage.removeItem(key);
          else localStorage.setItem(key, previous[i]);
        } catch { restored = false; }
      }
      if (!restored) {
        const warning = $('box-storage-warning');
        if (warning) warning.hidden = false;
      }
      throw new Error(restored
        ? action + '，原存档已保留。请检查浏览器存储空间和权限'
        : '写入和回滚均遇到错误，请先导出当前电脑备份，不要刷新页面');
    }
  }

  function importBoxPayload(parsed, ask = false) {
    const plan = prepareBoxImport(parsed);
    const { nextBox, nextMeta, bays, info } = plan;
    if (!info.totalUnique) throw new Error('没有可导入的有效个体，已保留原电脑');
    if (ask) {
      const message = [
        `当前 ${countUnits(box)} 只，导入后 ${info.totalUnique} 只。`,
        `跳过未知编号 ${info.skippedUnknown} 条，合并重复个体 ${info.duplicates} 条。`,
        info.autoPct ? '将同步六地区异色图鉴。' : '未提供异色图鉴，将保留当前进度。',
        bays ? '将同步四个探险位。' : '将保留当前探险位。',
        '确定覆盖电脑吗？可恢复最近一次导入前的非空电脑。',
      ].join('\n');
      if (!confirm(message)) return null;
    }

    persistImport(plan);
    box = nextBox;
    boxMeta = nextMeta;
    if (bays) bayConfigs = bays;
    if (info.autoPct) shinyDexPct = info.autoPct;
    clearUnitEvalCache();
    excludedUnitKeys.clear();
    excludeHistory.length = 0;
    boxView = 'owned';
    try {
      if (bays) renderBaySelectors();
      if (info.autoPct) {
        app.syncShinyDex?.(shinyDexPct);
        renderShinyDexPanel();
      }
      renderBoxTab();
      renderDispatchPanel();
      notifyBoxChange();
    } catch (err) {
      console.error(err);
      throw new Error('电脑已保存，界面更新失败，请刷新后查看');
    }
    return info;
  }

  function importBoxText(text, paste = false) {
    try {
      const info = importBoxPayload(JSON.parse(text), true);
      if (!info) return;
      if (paste) $('io-dialog').close();
      const detail = info.format === 'pc-box-1' ? `（口味 ${info.withTaste} 只，禁招 ${info.withBan} 只）` : '';
      showToast(`已导入 ${info.totalUnique} 只个体${detail}`);
    } catch (err) {
      const message = err instanceof SyntaxError ? 'JSON 格式无效，已保留原电脑' : err.message;
      if (paste) $('io-desc').textContent = message;
      else showToast(message);
    }
  }

  function saveBays(patch) {
    const next = { bays: bayConfigs, teamSize, strictNoDupSpecies, ...patch };
    if (!trySave([[BAY_STORAGE_KEY, next]], '派遣设置未保存')) return false;
    ({ bays: bayConfigs, teamSize, strictNoDupSpecies } = next);
    deepSimRuns = 16;
    return true;
  }

  // ==================== 真实引擎单卡评估与对位向量缓存 ====================
  const ARCEUS_IDS = [493, ...Array.from({ length: 17 }, (_, i) => 49301 + i)];
  function isArceusId(id) {
    return id === 493 || (id >= 49301 && id <= 49317);
  }

  function dispatchSlotKey(u) {
    return isArceusId(u.id) ? (u.shiny ? 'arceus:s' : 'arceus:n') : u.unitKey;
  }

  function isUnitExcluded(id, variant) {
    if (excludedUnitKeys.has(`${id}:${variant}`)) return true;
    if (isArceusId(id)) {
      for (const k of excludedUnitKeys) {
        const idx = k.lastIndexOf(':');
        if (idx > 0 && k.slice(idx + 1) === variant && isArceusId(Number(k.slice(0, idx)))) return true;
      }
    }
    return false;
  }

  // v0.6.401 阿尔宙斯神格加成：电脑中每拥有 1 个 ★5 阿尔宙斯形态（不限普通/异色）+1%，集齐全部 18 形态 ★5 直接 +20%
  function getArceusGodStatBonus() {
    let count = 0;
    for (const id of ARCEUS_IDS) {
      const rec = box[id];
      if (rec && ((rec.n && rec.n.rank >= 5) || (rec.s && rec.s.rank >= 5))) count++;
    }
    return count >= 18 ? 0.20 : count * 0.01;
  }

  function getMultiplier(rank, shiny, entry = null) {
    const sFactor = shiny ? (entry ? getShinyBonusFactor(entry) : 1.10) : 1.00;
    const godFactor = entry && isArceusId(entry.id) ? (1 + getArceusGodStatBonus()) : 1.00;
    return sFactor * godFactor * Math.pow(1.15, rank);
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

  function evaluatePokemonForUnderground(entry, rank = 0, shiny = false, customMeta = undefined) {
    const profile = weightData.profiles[entry.id];
    if (!profile) return null;
    const isShiny = Boolean(shiny && canHaveShiny(entry));
    const variant = isShiny ? 's' : 'n';
    const unitKey = `${entry.id}:${variant}`;
    const weights = app.getUndergroundWeights ? app.getUndergroundWeights() : scoring.defaultWeights.underground;
    const cacheKey = customMeta === undefined ? `${unitKey}:${rank}:${weights.join(",")}` : null;
    if (cacheKey && unitEvalCache.has(cacheKey)) return unitEvalCache.get(cacheKey);
    const meta = customMeta === undefined ? getUnitMeta(unitKey) : customMeta;
    const mult = getMultiplier(rank, isShiny, entry);
    const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
    const t0 = scoring.TYPE_IDX[defendingTypes[0]] ?? 0;
    const t1 = defendingTypes[1] ? (scoring.TYPE_IDX[defendingTypes[1]] ?? -1) : -1;
    const legal = scoring.usableMoves(profile[4], meta?.level, meta?.ban, entry.id);
    const moves = scoring.getCompactMoves(legal, t0, t1);
    const realStats = calcUnitRealStats(entry, rank, isShiny, meta);
    const lvFactor = (realStats.level || 100) / 100;

    // 复用 scoring.js v2 真实敌池单卡评分（计入真实等级与口味方块倍率）
    const scaledBaseStats = entry.stats.map((s, idx) => s * (mult / R5_MULT) * lvFactor * (idx === 0 ? 1 : calcTasteMult(meta, STAT_KEYS[idx])));
    const activeProfile = legal === profile[4] ? profile : [...profile];
    if (activeProfile !== profile) activeProfile[4] = legal;
    const res = scoring.weightedScore('underground', weights, scaledBaseStats, activeProfile, weightData.chart, defendingTypes, entry.id, weightData, scoringTypes);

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
    const result = {
      entry,
      id: entry.id,
      speciesId: entry.baseId ?? entry.id,
      rank,
      level: realStats.level,
      shiny: isShiny,
      variant,
      unitKey,
      meta,
      mult,
      t0,
      t1,
      types: defendingTypes,
      moves,
      realStats,
      battleMoves: scoring.getCompactMoves(legal, t0, t1, true),
      zones,
      bestZone,
      avgPower,
      matchups: {},
    };
    if (cacheKey) unitEvalCache.set(cacheKey, result);
    return result;
  }

  function getAllOwnedUnits(ignoreExcluded = false) {
    const units = [];
    for (const [idStr, rec] of Object.entries(box)) {
      const id = Number(idStr);
      const entry = pokemonById.get(id);
      if (!entry) continue;
      if (rec.n) {
        if (ignoreExcluded || !isUnitExcluded(id, 'n')) {
          const ev = evaluatePokemonForUnderground(entry, rec.n.rank, false);
          if (ev) units.push(ev);
        }
      }
      if (rec.s && canHaveShiny(entry)) {
        if (ignoreExcluded || !isUnitExcluded(id, 's')) {
          const ev = evaluatePokemonForUnderground(entry, rec.s.rank, true);
          if (ev) units.push(ev);
        }
      }
    }
    return units;
  }

  // 为指定活跃区域预计算每个个体的完整 wild + 2×guard 对位向量（供 autoSwitch 协同与蒙特卡洛共用）
  // 地下沙盒会复制同色已拥有形态。每个形态保留自己的等级、星级、口味、属性和禁招。
  function dispatchFaces(unit) {
    if (!isArceusId(unit.id)) return [unit];
    const faces = [unit];
    for (const id of ARCEUS_IDS) {
      const rec = box[id]?.[unit.variant];
      if (!rec || id === unit.id) continue;
      const face = evaluatePokemonForUnderground(pokemonById.get(id), rec.rank, unit.shiny);
      if (face) faces.push(face);
    }
    return faces;
  }

  // 本体 Xt / Aa 的单敌对位。双方视为满血无异常，计入命中、等级差和伤害取整。
  // 这里不套用实战训练家伤害的 0.9 倍，也不按当前剩余 HP 重新计算。
  function openingTurns(att, moves, t0, t1, def, d0, d1, chart) {
    const level = att.level ?? 100;
    const m = scoring.pickTurnMove(att, moves, def, d0, d1, chart, 1, 1, 0, 0, level)
      || (moves.length ? scoring.struggle : null);
    if (!m) return 1000;
    const eff = m.typeless ? 1 : scoring.effFlat(chart, m.tIdx, d0, d1);
    const stab = !m.typeless && (m.tIdx === t0 || m.tIdx === t1) ? 1.5 : 1;
    const power = scoring.turnPower(m, 1, 1, 0, 0);
    const atk = m.isPhys ? att.atk : att.spa;
    const defense = m.isPhys ? def.def : def.spd;
    const raw = (2 * level / 5 + 2) * power * atk / defense / 50 + 2;
    const gap = 1.06 ** (level - (def.level ?? 100));
    const dmg = Math.max(1, Math.floor(raw * stab * eff * gap * 0.925)) * m.acc / 100;
    return dmg > 0 ? Math.max(1, def.hp / dmg) : 1000;
  }

  function openingScore(face, foe, chart) {
    const stats = foe.stats || foe;
    const moves = face.battleMoves || face.moves;
    const outTurns = openingTurns(face.realStats, moves, face.t0, face.t1, stats, foe.t0, foe.t1, chart);
    const inTurns = openingTurns(stats, foe.moves, foe.t0, foe.t1, face.realStats, face.t0, face.t1, chart);
    return Math.log2(inTurns / outTurns);
  }

  // Ws 先选形态，当前形态仅在本次比较中加 0.05，不能把加分带入队员排序。
  function chooseFace(current, faces, getScore) {
    const initial = getScore(current);
    let best = current, bestScore = initial + 0.05;
    for (const face of faces) {
      if (face === current) continue;
      const value = getScore(face);
      if (value > bestScore) { best = face; bestScore = value; }
    }
    return { face: best, oa: best === current ? initial : bestScore };
  }

  // 状态和计数属于本趟探险的队伍位置。切换不写入电脑，也不复活已倒下的队员。
  function changeFace(slot, next) {
    if (slot.hp <= 0 || slot.face === next) return false;
    const fraction = Math.min(1, slot.hp / slot.face.realStats.hp);
    slot.hp = Math.max(1, Math.round(next.realStats.hp * fraction));
    slot.face = next;
    return true;
  }

  function healTeam(mons) {
    for (const slot of mons) {
      slot.face = slot.origin;
      slot.hp = slot.origin.realStats.hp;
      slot.status = slot.bit = slot.sleep = slot.confused = slot.locks = 0;
    }
  }

  // 预选用标准满阶敌池；逐层模拟按实际对手和当时形态重新选择。
  function attachZoneMatchups(units, zoneKeys) {
    const env = getEnv();
    if (!env) return;
    const chart = env.flatChart;
    const facesByColor = new Map();
    for (const zk of zoneKeys) {
      const pool = env.ugZones[zk];
      if (!pool) continue;
      const preview = new Map();
      for (const unit of units) {
        if (unit.matchups[zk]) continue;
        let faces = null;
        if (isArceusId(unit.id)) {
          if (!facesByColor.has(unit.variant)) facesByColor.set(unit.variant, dispatchFaces(unit));
          faces = facesByColor.get(unit.variant);
        }
        const measure = (foe, index, values, wear, cap) => {
          let selected = unit;
          if (faces && faces.length > 1) {
            let scores = preview.get(foe);
            if (!scores) preview.set(foe, scores = new Map());
            const choice = chooseFace(unit, faces, face => {
              if (!scores.has(face)) scores.set(face, openingScore(face, foe, chart));
              return scores.get(face);
            });
            selected = choice.face;
            values[index] = choice.oa;
          } else {
            values[index] = openingScore(unit, foe, chart);
          }
          wear[index] = scoring.fast1v1Metrics(selected.realStats, selected.t0, selected.t1, selected.moves, foe, chart, 0.9).wear;
          if (cap) cap[index] = 2 ** Math.max(-4, Math.min(3, values[index]));
        };
        const wOa = new Float32Array(pool.wild.length), wWear = new Float32Array(pool.wild.length);
        const gOa = new Float32Array(pool.guard.length), gWear = new Float32Array(pool.guard.length);
        const gCap = new Float32Array(pool.guard.length);
        pool.wild.forEach((foe, i) => measure(foe, i, wOa, wWear));
        pool.guard.forEach((foe, i) => measure(foe, i, gOa, gWear, gCap));
        unit.matchups[zk] = { wOa, wWear, gOa, gWear, gCap };
      }
    }
  }

  // ==================== 源码硬规则校验（v0.6.401 TEAM_APART + single + 1 Mega + 1 Arceus） ====================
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
    let arceusCount = 0;
    const singles = new Set();
    const species = noDupSpecies ? new Set() : null;
    const singleMap = env?.singleMap || {};
    for (let i = 0; i < teamUnits.length; i++) {
      const u = teamUnits[i];
      if (u.entry.isMega) {
        megaCount++;
        if (megaCount > 1) return false;
      }
      if (isArceusId(u.id)) {
        arceusCount++;
        if (arceusCount > 1) return false;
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

  // v0.6.41 MULTI_HIT。招式表存的是合计期望威力，2–5 段的平均段数为 3.1。
  const multiHit = new Map([
    ...'double-kick bonemerang twineedle double-hit dual-chop gear-grind twin-beam double-iron-bash dragon-darts dual-wingbeat'.split(' ').map(k => [k, 2]),
    ['surging-strikes',3], ['triple-dive',3], ['triple-kick',[10,20,30]], ['triple-axel',[20,40,60]],
    ...'fury-attack fury-swipes pin-missile bullet-seed icicle-spear rock-blast arm-thrust bone-rush double-slap comet-punch spike-cannon barrage tail-slap water-shuriken scale-shot'.split(' ').map(k => [k, '2-5']),
  ]);

  function trainerActions(env, rand) {
    function hits(move) {
      const mode = multiHit.get(move.slug);
      if (!mode || Array.isArray(mode)) return mode;
      if (mode !== '2-5') return Array(mode).fill(move.basePower / mode);
      const r = rand();
      return Array(r < 0.35 ? 2 : r < 0.7 ? 3 : r < 0.85 ? 4 : 5).fill(Math.round(move.basePower / 3.1));
    }

    // Fs → zo 在实际行动时按最低伤害判断能否击倒，再按命中率、威力破同分。
    function choose(actor, target, selected, ally) {
      const a = actor.attackFace || actor.face, d = target.face;
      const att = a.realStats, def = d.realStats;
      const gap = 1.06 ** (att.level - def.level);
      let finisher = null;
      for (const move of a.battleMoves || a.moves) {
        if (finisher && (move.acc < finisher.acc || (move.acc === finisher.acc && move.basePower <= finisher.basePower))) continue;
        const eff = scoring.effFlat(env.flatChart, move.tIdx, d.t0, d.t1);
        if (!eff) continue;
        const stab = move.tIdx === a.t0 || move.tIdx === a.t1 ? 1.5 : 1;
        const power = multiHit.get(move.slug) === '2-5' ? 2 * Math.round(move.basePower / 3.1)
          : scoring.turnPower(move, actor.hp / actor.face.realStats.hp, target.hp / def.hp, actor.status, target.status);
        const atk = move.isPhys ? att.atk * (actor.status === 1 && !move.condition?.fullAtk ? 0.75 : 1)
          : att.spa * (actor.status === 2 ? 0.75 : 1);
        const defense = (move.isPhys ? def.def : def.spd) * (target.status === (move.isPhys ? 5 : 3) ? 0.75 : 1);
        const raw = (2 * att.level / 5 + 2) * power * atk / defense / 50 + 2;
        const min = Math.max(1, Math.floor(raw * stab * eff * gap * 0.85));
        if ((ally ? min : Math.max(1, Math.round(min * 0.9))) >= target.hp) finisher = move;
      }
      if (finisher) return finisher;
      // 本体 _n 读取本体形态的变化招式，攻击借用的对方形态只用于伤害计算。
      const source=actor.face;
      const status=scoring.statusChoice(source.id,source.realStats.level ?? 100,source.meta?.ban,target,env.flatChart);
      if (status && (rand() < scoring.statusRules.select || selected?.typeless)) return status;
      return selected;
    }
    return { choose, hits };
  }

  // 地下与糖果共用单敌训练家战。由调用方管理阵容、换人、营地与跨场状态。
  // 每次命中后只判一次附加异常，多段攻击不重复抽。控制抗性按本场成功次数共用。
  function applyEffect(target,code,chance,rand) {
    if (!code || !(chance>0) || target.hp<=0) return false;
    if (code===7) code=scoring.triCodes[Math.floor(rand()*3)];
    const lock=scoring.isLock(code);
    if (rand() >= chance * (lock ? scoring.lockResist(target.locks||0) : 1)) return false;
    if (!scoring.canApply(code,target.face.t0,target.face.t1)) return false;
    if (code===6) {
      if (target.confused) return false;
      target.confused=2+Math.floor(rand()*4);
      return true;
    }
    if (target.status) return false;
    target.status=code;
    target.bit=0;
    if (lock) target.locks=(target.locks||0)+1;
    if (code===5) target.sleep=1+Math.floor(rand()*3);
    return true;
  }

  function createTrainerFight(flatChart, rand, onSend, actions = null) {
    function chooseMove(actor, target) {
      const a = actor.attackFace || actor.face, d = target.face;
      return scoring.pickTurnMove(a.realStats, a.battleMoves || a.moves, d.realStats, d.t0, d.t1, flatChart,
        actor.hp / actor.face.realStats.hp, target.hp / d.realStats.hp, actor.status, target.status, a.realStats.level ?? 100);
    }

    const rules=scoring.statusRules;
    function finishTurn(actor) {
      if (actor.status === 4 && actor.bit >= rules.paraTurns) actor.status = actor.bit = 0;
      if (actor.status === 1 || actor.status === 2) {
        actor.hp -= Math.max(1, Math.floor(actor.face.realStats.hp / 8));
        if (++actor.bit >= rules.dot) actor.status = actor.bit = 0;
      }
    }

    function strike(actor, target, move, isAlly) {
      if (actor.status === 5) {
        if (actor.sleep > 0) { actor.sleep--; return; }
        actor.status = 0;
      } else if (actor.status === 3) {
        if (rand() >= rules.thaw) return;
        actor.status = 0;
      } else if (actor.status === 4) {
        actor.bit++;
        if (rand() < rules.para) {
          finishTurn(actor);
          return;
        }
      }
      if (actor.confused && --actor.confused>0 && rand()<rules.confusion) {
        const stats=actor.face.realStats;
        actor.hp-=Math.max(1,Math.floor((2*(stats.level??100)/5+2)*40*stats.atk/stats.def/50+2));
        finishTurn(actor);
        return;
      }
      const a = actor.attackFace || actor.face, d = target.face;
      if (actions) move = actions.choose(actor, target, move, isAlly);
      if (move?.statusOnly) {
        applyEffect(target,move.code,move.prob,rand);
      } else if (move && (actor.missed || rand() * 100 <= move.acc)) {
        actor.missed = false;
        const att = a.realStats, def = d.realStats;
        const power = scoring.turnPower(move, actor.hp / actor.face.realStats.hp, target.hp / def.hp, actor.status, target.status);
        const atk = move.isPhys ? att.atk * (actor.status === 1 && !move.condition?.fullAtk ? 0.75 : 1)
          : att.spa * (actor.status === 2 ? 0.75 : 1);
        const defense = (move.isPhys ? def.def : def.spd) * (target.status === (move.isPhys ? 5 : 3) ? 0.75 : 1);
        const stab = !move.typeless && (move.tIdx === a.t0 || move.tIdx === a.t1) ? 1.5 : 1;
        const eff = move.typeless ? 1 : scoring.effFlat(flatChart, move.tIdx, d.t0, d.t1);
        const level = att.level ?? 100;
        const gap = 1.06 ** (level - (def.level ?? 100));
        const hits = actions?.hits(move);
        for (let h = 0; h < (hits?.length ?? 1); h++) {
          const crit = rand() < 1 / 24 ? 1.5 : 1;
          const raw = (2 * level / 5 + 2) * (hits ? hits[h] : power) * atk / defense / 50 + 2;
          const damage = Math.max(1, Math.floor(raw * stab * eff * gap * crit * (0.85 + rand() * 0.15)));
          target.hp -= isAlly ? damage : Math.max(1, Math.round(damage * 0.9));
        }
        if (target.hp>0) {
          if (target.status===3 && move.tIdx===scoring.TYPE_IDX.fire) target.status=target.bit=0;
          if (scoring.clearsStatus(move,target.status)) target.status=target.bit=target.sleep=0;
          applyEffect(target,move.stCode,move.onHit,rand);
        }
      } else if (move) actor.missed = true;
      finishTurn(actor);
    }

    function fight1v1(ally, foe, fallback) {
      const face = ally.face;
      let aMove = fallback || chooseMove(ally, foe);
      if (!aMove) return null;
      onSend?.(ally);
      for (let turn = 0; turn < 200 && ally.hp > 0 && foe.hp > 0; turn++) {
        if (turn && !fallback) aMove = chooseMove(ally, foe);
        const fMove = chooseMove(foe, ally) || ((foe.attackFace?.battleMoves || foe.face.moves).length ? scoring.struggle : null);
        const aSpe = face.realStats.spe * (ally.status === 4 ? 0.25 : 1);
        const fSpe = foe.face.realStats.spe * (foe.status === 4 ? 0.25 : 1);
        const first = aSpe > fSpe || (aSpe === fSpe && rand() < 0.5);
        if (first) strike(ally, foe, aMove, true);
        if (foe.hp > 0 && ally.hp > 0) strike(foe, ally, fMove, false);
        if (!first && foe.hp > 0 && ally.hp > 0) strike(ally, foe, aMove, true);
      }
      return foe.hp <= 0;
    }

    return fight1v1;
  }

  // v0.6.401 UNDERGROUND / ht / ae / Be：100 层前无星级，350 层后额外强化。
  function floorConfig(floor) {
    const progress = Math.max(0, (floor - 100) / 50);
    return {
      level: Math.min(100, Math.round(30 + (floor - 1) * 0.7)),
      rank: Math.min(5, Math.floor(progress)),
      high: floor < 100 ? 0 : Math.min(5, Math.floor(progress) + 1),
      chance: progress >= 5 ? 0 : progress % 1,
      over: 1 + Math.max(0, floor - 350) * 0.01,
      extra: 2 * Math.max(0, Math.min(1, (floor - 250) / 150)),
    };
  }

  function simulateTeamFloors(team, zoneKey, env, runs = 16, startFloor = 150) {
    const pool = env?.ugZones?.[zoneKey];
    if (!team.length || !pool?.wild.length || !pool.guard.length) return null;
    if (!Number.isInteger(runs) || runs < 1 || !Number.isInteger(startFloor) || startFloor < 1 || startFloor > MAX_FLOOR) {
      throw new RangeError('模拟轮数或起始层无效');
    }
    const flatChart = env.flatChart;
    const seedKey = `${zoneKey}|${runs}|${team.map((u) => `${u.unitKey}:${u.rank}:${u.mult.toFixed(3)}`).sort().join(',')}`;
    const rand = makeRng(hashSeed(seedKey));
    const slots = team.map(origin => ({ origin, faces: dispatchFaces(origin) }));
    const formUses = new Map();
    const killerCount = new Map();
    const floors = [];
    let switches = 0, cappedRuns = 0, firstFloorLosses = 0;

    // 同一趟模拟只缓存相同等级、星级和强化倍率的满血对位，不能缓存“该切哪一面”。
    const enemyCache = new Map();
    function buildEnemy(base, cfg, guard) {
      const rank = (guard || (cfg.chance && rand() < cfg.chance)) ? cfg.high : cfg.rank;
      const mult = (1.15 ** rank) * cfg.over * (guard ? 2 : 1);
      const key = `${base.id}:${cfg.level}:${mult}:${Number(guard)}`;
      if (base.id && enemyCache.has(key)) return enemyCache.get(key);
      const entry = pokemonById.get(base.id);
      const profile = weightData.profiles[base.id];
      const stats = entry ? scaledStats(entry, cfg.level, mult) : base.stats;
      const moves = profile ? scoring.getCompactMoves(scoring.usableMoves(profile[4], cfg.level), base.t0, base.t1, true) : base.moves;
      const enemy = { id: base.id, name: base.name, t0: base.t0, t1: base.t1,
        realStats: stats, stats, moves, scores: new Map() };
      if (base.id) enemyCache.set(key, enemy);
      return enemy;
    }

    const fight1v1 = createTrainerFight(flatChart, rand, ally => {
      ally.missed = false;
      const id = ally.face.id;
      if (isArceusId(id)) formUses.set(id, (formUses.get(id) || 0) + 1);
    }, trainerActions(env,rand));

    function encounter(base, cfg, guard) {
      const enemy = buildEnemy(base, cfg, guard);
      const getScore = face => {
        if (!enemy.scores.has(face)) enemy.scores.set(face, openingScore(face, enemy, flatChart));
        return enemy.scores.get(face);
      };
      // 每次遭遇只判定一次，包括尚未上场的阿尔宙斯。队员倒下后不可借切换复活。
      for (const slot of slots) {
        if (slot.hp <= 0) continue;
        if (slot.faces.length > 1) {
          const next = chooseFace(slot.face, slot.faces, getScore);
          if (changeFace(slot, next.face)) switches++;
          slot.oa = next.oa;
        } else slot.oa = getScore(slot.face);
      }
      const foe = { face: enemy, hp: enemy.realStats.hp, status: 0, bit: 0, sleep: 0, missed: false };
      // 每个地下节点是独立战斗，主异常跨场保留，控制抗性和混乱从头计。
      for (const slot of slots) slot.locks = slot.confused = 0;
      const won = scoring.resolveEncounter(slots, foe, slot => slot.oa, fight1v1);
      if (!won) {
        const killer = (guard ? '守卫·' : '') + enemy.name;
        killerCount.set(killer, (killerCount.get(killer) || 0) + 1);
      }
      return won;
    }

    for (let run = 0; run < runs; run++) {
      healTeam(slots);
      let reached = startFloor - 1;
      for (let fl = startFloor; fl <= MAX_FLOOR; fl++) {
        const cfg = floorConfig(fl);
        const count = 1 + Math.floor(cfg.extra) + Number(rand() < cfg.extra % 1);
        let alive = true;
        for (let f = 0; f < count && alive; f++) {
          alive = encounter(pool.wild[Math.floor(rand() * pool.wild.length)], cfg, false);
        }
        if (!alive) break;
        const camp = rand() < 0.17;
        const guard = fl % 10 === 0;
        if (camp || guard) healTeam(slots);
        if (guard && !encounter(pool.guard[Math.floor(rand() * pool.guard.length)], cfg, true)) break;
        reached = fl;
      }
      if (reached === MAX_FLOOR) cappedRuns++;
      if (reached < startFloor) firstFloorLosses++;
      floors.push(reached);
    }
    floors.sort((a, b) => a - b);
    let topKiller = null, topKC = 0;
    for (const [kn, kc] of killerCount) {
      if (kc > topKC) { topKC = kc; topKiller = kn; }
    }
    return {
      runs, startFloor, maxFloor: MAX_FLOOR, cappedRuns, firstFloorLosses, switches,
      formUses: Object.fromEntries(formUses),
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
      // 每个颜色至少保留一个阿尔宙斯入口，防止单形态初筛漏掉切换收益。
    for (const variant of ['n', 's']) {
      const arc = byPower.find(u => isArceusId(u.id) && u.variant === variant);
      if (arc) addUnit(arc);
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

    // 1. 轮转贪心初始化：按最大边际协同增益逐位填充各队（v0.6.401 阿尔宙斯全 18 形态按普通/异色各限 1 席）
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
          if (used.has(dispatchSlotKey(u))) continue;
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
            if (used.has(dispatchSlotKey(u))) continue;
            const nextTeam = [...cur, u];
            if (!isValidTeam(nextTeam, env, strictNoDupSpecies)) continue;
            const gain = evalTeamSynergy(nextTeam, zk, env, softDupPenalty).score - curScore;
            if (gain > bestGain) { bestGain = gain; bestU = u; }
          }
        }
        if (bestU) {
          cur.push(bestU);
          used.add(dispatchSlotKey(bestU));
        }
      }
    }

    // 2. 多轮局部搜索（替补替换 + 跨队 2-opt 交换）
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
          const oldSlot = dispatchSlotKey(oldU);
          let bestSwap = null;
          let bestScore = bayScores[bi] + 1e-6;
          for (let ci = 0; ci < cands.length; ci++) {
            const candU = cands[ci];
            const candSlot = dispatchSlotKey(candU);
            if (candSlot !== oldSlot && used.has(candSlot)) continue;
            if (candU.unitKey === oldU.unitKey) continue;
            cur[pos] = candU;
            if (isValidTeam(cur, env, strictNoDupSpecies)) {
              const sc = evalTeamSynergy(cur, zk, env, softDupPenalty).score;
              if (sc > bestScore) { bestScore = sc; bestSwap = candU; }
            }
          }
          if (bestSwap) {
            cur[pos] = bestSwap;
            used.delete(oldSlot);
            used.add(dispatchSlotKey(bestSwap));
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
          if (!used.has(dispatchSlotKey(u))) pool.push(u);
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
                if (dispatchSlotKey(ca) === dispatchSlotKey(cb)) continue;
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
          used.delete(dispatchSlotKey(cur[p1]));
          used.delete(dispatchSlotKey(cur[p2]));
          cur[p1] = ca;
          cur[p2] = cb;
          used.add(dispatchSlotKey(ca));
          used.add(dispatchSlotKey(cb));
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
      teams[bi].sim = simulateTeamFloors(members, zk, env, deepSimRuns, simulationStart);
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
    const nextBox = { ...box };
    const cur = { ...box[id] };
    let nextMeta = boxMeta;
    const key = `${id}:${variant}`;
    if (rankOrNull === null) {
      delete cur[variant];
      nextMeta = { ...boxMeta };
      delete nextMeta[key];
    } else {
      cur[variant] = { rank: clampRank(rankOrNull) };
    }
    if (!cur.n && !cur.s) delete nextBox[id];
    else nextBox[id] = cur;

    if (!commitBox(nextBox, nextMeta)) return false;
    if (rankOrNull === null) excludedUnitKeys.delete(key);
    renderBoxTab();
    renderDispatchPanel();
    notifyBoxChange();
    return true;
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
    const nextBox = { ...box };
    for (const [id, rec] of presets) {
      if (!nextBox[id] && pokemonById.has(id)) nextBox[id] = rec;
    }
    if (!commitBox(nextBox)) return;
    boxView = 'owned';
    renderBoxTab();
    renderDispatchPanel();
    notifyBoxChange();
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
      if (setBoxVariant(entry.id, variant, owned ? null : 0) && onAfterChange) onAfterChange();
    };

    const rankBar = el('div', '', 'box-rank-bar');
    for (let r = 0; r <= 5; r++) {
      const rb = el('button', `★${r}`, 'box-rank-btn' + (owned && cur.rank === r ? ' active' : '') + (isShiny && owned && cur.rank === r ? ' shiny-rank' : ''));
      rb.type = 'button';
      const mult = getMultiplier(r, isShiny, entry);
      rb.title = `${isShiny ? `异色(+${shinyBonusPct}%)` : '普通'} 等阶 ★${r}（总能力倍率 ×${num2.format(mult)}）`;
      rb.onclick = () => {
        if (setBoxVariant(entry.id, variant, r) && onAfterChange) onAfterChange();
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
      slider.step = '1';
      slider.value = String(pct);
      slider.oninput = () => {
        const next = shinyDexPct.slice();
        next[idx] = Number(slider.value);
        if (!saveShinyDex(next)) {
          slider.value = String(shinyDexPct[idx]);
          return;
        }
        bonusSpan.textContent = `${shinyDexPct[idx]}% → +${Math.floor(shinyDexPct[idx] / 10) * 2}%`;
        renderBoxTab();
        renderDispatchPanel();
        notifyBoxChange();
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
      if (!saveShinyDex([50, 50, 50, 50, 50, 50])) return;
      renderShinyDexPanel();
      renderBoxTab();
      renderDispatchPanel();
      notifyBoxChange();
      showToast('已将 6 地区异色图鉴完成度重置为 50% (+10%)');
    };
    renderShinyDexPanel();
    $('box-btn-jump-dispatch').onclick = () => {
      switchTab('tab-underground');
      $('ug-dispatch-tab').click();
      if (dispatchView !== 'bays') {
        dispatchView = 'bays';
        renderDispatchPanel();
      }
      setTimeout(() => $('ug-dispatch-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    };
    $('box-btn-jump-daily').onclick = () => {
      switchTab('tab-daily');
    };

    // 📎 浏览器书签一键导出与 JSON 文件拖拽覆盖导入
    const bmLink = $('box-bookmarklet-link');
    bmLink.href = BOOKMARKLET_URL;
    bmLink.onclick = (e) => {
      e.preventDefault();
      showToast('请按住此按钮直接【拖拽】到浏览器书签栏，再切到游戏页面点击该书签即可导出 JSON！');
    };
    $('box-btn-copy-bm').onclick = async () => {
      try {
        await navigator.clipboard.writeText(BOOKMARKLET_URL);
        showToast('已复制书签代码！在浏览器新建书签并将网址粘贴为刚复制的代码即可');
      } catch {
        $('io-title').textContent = '复制一键导出书签代码';
        $('io-desc').textContent = '在浏览器新建书签，名称填「导出 PokéCatch Box」，网址粘贴下面全部内容：';
        $('io-textarea').value = BOOKMARKLET_URL;
        $('io-action-btn').textContent = '全选文本';
        $('io-action-btn').onclick = () => { $('io-textarea').select(); showToast('请按 Ctrl+C 复制'); };
        $('io-dialog').showModal();
      }
    };

    const handleImportFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => importBoxText(String(reader.result || ''));
      reader.onerror = () => showToast('读取文件失败，已保留原电脑');
      reader.readAsText(file);
    };

    const fileInput = $('box-file-input');
    const dropzone = $('box-dropzone');
    fileInput.onchange = () => {
      const f = fileInput.files?.[0];
      if (f) handleImportFile(f);
      fileInput.value = '';
    };
    dropzone.onclick = () => fileInput.click();
    dropzone.ondragover = (e) => { e.preventDefault(); dropzone.classList.add('dragover'); };
    dropzone.ondragleave = () => dropzone.classList.remove('dragover');
    dropzone.ondrop = (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      const f = e.dataTransfer?.files?.[0];
      if (f) handleImportFile(f);
    };

    $('box-btn-clear').onclick = () => {
      const cnt = getAllOwnedUnits(true).length;
      if (!cnt) { showToast('电脑当前已为空'); return; }
      if (!confirm(`确定要清空宝可梦电脑中已录入的 ${cnt} 只宝可梦吗？（建议先导出备份）`)) return;
      if (!commitBox({}, {})) return;
      excludedUnitKeys.clear();
      excludeHistory.length = 0;
      renderBoxTab();
      renderDispatchPanel();
      notifyBoxChange();
      showToast('已清空宝可梦电脑');
    };

    $('box-btn-export').onclick = () => {
      $('io-title').textContent = '导出我的宝可梦电脑存档 JSON';
      $('io-desc').textContent = '复制以下 JSON 可随时备份或迁移到其他浏览器（含普通/异色、等级、口味与禁招元数据）：';
      $('io-textarea').value = JSON.stringify(boxSnapshot(), null, 2);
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

    $('box-btn-restore').onclick = () => {
      let backup;
      try { backup = localStorage.getItem(IMPORT_BACKUP_KEY); }
      catch { showToast('无法读取本地备份，请检查浏览器存储权限'); return; }
      if (!backup) { showToast('暂无导入前的电脑备份'); return; }
      importBoxText(backup);
    };

    $('box-btn-import').onclick = () => {
      $('io-title').textContent = '导入宝可梦电脑存档 JSON';
      $('io-desc').textContent = '粘贴书签导出的 pokecatch-box.json 或本站的电脑存档，预览并确认后才会覆盖。';
      $('io-textarea').value = '';
      $('io-action-btn').textContent = '预览导入';
      $('io-action-btn').onclick = () => importBoxText($('io-textarea').value, true);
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
    let tasteCount = 0;
    let banCount = 0;
    for (const meta of Object.values(boxMeta)) {
      if (meta.up || meta.h) tasteCount++;
      if (meta.ban?.length) banCount++;
    }
    const totalUnits = normalCount + shinyCount;
    $('box-stats-pills').innerHTML = `
      <span class="metric-badge">📦 电脑总计：<strong>${totalUnits}</strong> 只（普通 ${normalCount} · ✨异色 ${shinyCount}）</span>
      <span class="metric-badge">⭐ 已升阶：<strong>${rankedCount}</strong> 只</span>
      <span class="metric-badge">👑 满阶 ★5：<strong>${maxRankCount}</strong> 只</span>
      ${tasteCount ? `<span class="metric-badge">🍬 含口味加成：<strong>${tasteCount}</strong> 只</span>` : ''}
      ${banCount ? `<span class="metric-badge">🚫 含禁招优化：<strong>${banCount}</strong> 只</span>` : ''}
    `;
  }

  function renderBoxTab() {
    if (app.deferTab?.('tab-box', renderBoxTab)) return;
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
      if (evalN) subInfo.push(`普×${num2.format(evalN.mult)}${evalN.level < 100 ? `(Lv.${evalN.level})` : ''}`);
      if (evalS) subInfo.push(`异×${num2.format(evalS.mult)}${evalS.level < 100 ? `(Lv.${evalS.level})` : ''}`);
      const topMeta = topEval?.meta;
      if (topMeta?.up) {
        const upTags = Object.entries(topMeta.up).map(([k, v]) => `${TASTE_STAT_LABELS[k] || k}+${Math.round(v)}`).join('/');
        if (upTags) subInfo.push(`🍬${upTags}`);
      }
      if (topMeta?.ban?.length) subInfo.push(`🚫禁${topMeta.ban.length}招`);
      const subLine = subInfo.length ? `${subInfo.join(' · ')} · 最优${bestMeta?.name || ''}` : p.en;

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

    const startSelect = $('dispatch-start-floor');
    for (const floor of START_FLOORS) startSelect.add(new Option(String(floor), String(floor)));
    startSelect.value = String(simulationStart);
    startSelect.onchange = () => {
      const value = Number(startSelect.value);
      if (!START_FLOORS.includes(value)) return;
      simulationStart = value;
      deepSimRuns = 16;
      renderDispatchPanel();
    };

    $('dispatch-team-size').value = String(teamSize);
    $('dispatch-team-size').onchange = (e) => {
      if (!saveBays({ teamSize: Number(e.target.value) || 3 })) {
        e.target.value = String(teamSize);
        return;
      }
      renderDispatchPanel();
    };

    $('dispatch-no-dup-species').checked = strictNoDupSpecies;
    $('dispatch-no-dup-species').onchange = (e) => {
      if (!saveBays({ strictNoDupSpecies: e.target.checked })) {
        e.target.checked = strictNoDupSpecies;
        return;
      }
      renderDispatchPanel();
    };

    $('dispatch-btn-deep-sim').onclick = () => {
      if (!lastComputedTeams.length) return;
      deepSimRuns = 60;
      renderDispatchPanel();
      showToast(`已从第 ${simulationStart} 层起模拟 60 轮，计入已录入口味`);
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
        const bays = bayConfigs.slice();
        if (nextVal) {
          const dupIdx = bayConfigs.findIndex((k, i) => i !== idx && k === nextVal);
          if (dupIdx !== -1) bays[dupIdx] = bays[idx];
        }
        bays[idx] = nextVal;
        if (!saveBays({ bays })) {
          sel.value = zKey;
          return;
        }
        renderBaySelectors();
        renderDispatchPanel();
      };
      lbl.append(sel);
      wrap.append(lbl);
      bar.append(wrap);
    });
  }

  function renderDispatchPanel() {
    if (app.deferTab?.('tab-underground', renderDispatchPanel)) return;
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
    $('dispatch-start-control').hidden = dispatchView !== 'bays';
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

      const simulated = teams.filter(t => t.sim);
      const caps = simulated.reduce((sum, t) => sum + t.sim.cappedRuns, 0);
      $('dispatch-summary').textContent = simulated.length
        ? `已派 ${filled}/${slotCount} 席 · ${simulated.length} 队从第 ${simulationStart} 层出发 · 每队 ${deepSimRuns} 轮 · 平均通过 ${num1.format(avgFloorAll)} 层`
          + (caps ? ` · ${caps} 轮达到 ${MAX_FLOOR} 层上限` : '')
          + (strictNoDupSpecies ? ' · 严禁同物种同队' : ' · 优先拆分同物种')
        : '没有可用队员，请检查排除项和电脑。';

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
        if (team.sim) {
          const sim = team.sim;
          if (team.picks.length < 3) {
            card.append(el('div', '不足 3 只，仅供模拟参考。游戏内需补齐队员。', 'dispatch-bay-foot'));
          }
          if (sim.firstFloorLosses) {
            card.append(el('div', `${sim.firstFloorLosses}/${sim.runs} 轮未通过起始层（第 ${sim.startFloor} 层）`, 'dispatch-bay-foot'));
          }
          if (sim.cappedRuns) card.append(el('div', `${sim.cappedRuns}/${sim.runs} 轮达到 ${sim.maxFloor} 层上限`, 'dispatch-bay-foot'));
          if (team.picks.some(p => isArceusId(p.unit.id))) {
            const detail = el('details', '', 'dispatch-bay-foot');
            const forms = Object.entries(sim.formUses).sort((a, b) => b[1] - a[1]);
            detail.append(el('summary', `阿尔宙斯 · 场均切换 ${num1.format(sim.switches / sim.runs)} 次`));
            detail.append(el('div', forms.length
              ? '实际出战次数（全部轮次） ' + forms.map(([id, count]) => pokemonById.get(Number(id)).name + ' ×' + count).join('、')
              : '本次模拟未上场。'));
            detail.append(el('div', '切换次数包含候场时的变化。卡片显示初始形态和单体战力。'));
            card.append(detail);
          }
        }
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
        `12 主题单体实力（按录入形态独立评分，不含自动切换）· 最强主题：${strongest.z.icon}${strongest.z.name}（前三均分 ${num1.format(strongest.top3Avg)}）· 最需补强：${weakest.z.icon}${weakest.z.name}（前三均分 ${num1.format(weakest.top3Avg)}）`;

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
      clearUnitEvalCache();
      computeReferenceScore();
      renderBoxTab();
      renderDispatchPanel();
      notifyBoxChange();
    },
    onBoxChange(fn) {
      if (typeof fn === 'function') changeListeners.push(fn);
    },
    getAllOwnedUnits,
    getUnitMeta,
    calcTasteMult, tasteCandidates,
    calcUnitRealStats,
    getUnitMoves,
    isValidTeam,
    importBoxPayload,
    loadStarterBox,
    evaluatePokemonForUnderground,
    computeOptimalDispatch,
    simulateTeamFloors,
    trainer: { trainerActions, applyEffect, createTrainerFight, scaledStats, openingTurns },
    underground: { chooseFace, changeFace, healTeam, floorConfig, openingScore, dispatchFaces },
    getMultiplier,
    getRegionGen,
    getShinyBonusFactor,
  };

  computeReferenceScore();
  loadBox();
  initBoxTab();
  initDispatchPanel();
})();
