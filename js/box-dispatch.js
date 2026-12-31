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

  function saveShinyDex() {
    clearUnitEvalCache();
    try { localStorage.setItem(SHINYDEX_STORAGE_KEY, JSON.stringify(shinyDexPct)); } catch {}
    window.PCApp?.syncShinyDex?.(shinyDexPct);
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
        if (Number.isFinite(v) && v > 0) up[k] = Math.min(25, Math.round(v * 1e4) / 1e4);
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
          saveBox();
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

  function saveBox() {
    clearUnitEvalCache();
    try { localStorage.setItem(BOX_STORAGE_KEY, JSON.stringify(box)); } catch {}
  }

  function saveBoxMeta() {
    clearUnitEvalCache();
    try { localStorage.setItem(BOX_META_STORAGE_KEY, JSON.stringify(boxMeta)); } catch {}
  }

  function getUnitMeta(unitKey) {
    return boxMeta[unitKey] || null;
  }

  function calcTasteMult(meta, statKey) {
    if (!meta || !statKey || statKey === 'hp') return 1;
    const tCfg = window.PC_ENGINE_DATA?.tastes || { max: 25, cap: 0.2, lin: 0.4, dis0: 0.2 };
    const lv = meta.up?.[statKey] || 0;
    const u = Math.min(Math.max(+lv || 0, 0), tCfg.max) / tCfg.max;
    const eff = lv > 0 ? tCfg.cap * ((1 - tCfg.lin) * (1 - (1 - u) * (1 - u)) + tCfg.lin * u) : 0;
    const dis = statKey === meta.h ? tCfg.dis0 : 0;
    return Math.max(0.5, 1 + eff - dis);
  }

  function calcUnitRealStats(entry, rank, shiny, meta = null, weights = null) {
    const lv = Math.max(1, Math.min(100, Math.round(meta?.level || 100)));
    const mult = getMultiplier(rank, shiny, entry);
    const w0 = weights ? weights[0] : 1;
    const w1 = weights ? weights[1] : 1;
    const w2 = weights ? weights[2] : 1;
    const w3 = weights ? weights[3] : 1;
    const w4 = weights ? weights[4] : 1;
    const w5 = weights ? weights[5] : 1;
    const s = entry.stats;
    const hpBase = Math.max(1, Math.floor((Math.floor(2 * s[0] * w0 * lv / 100) + lv + 10) * mult));
    const hpScale = Math.min(2.5, 1 + 1.5 * lv / 100) * 1.1;
    const statOf = (raw, w, key) => Math.max(1, Math.floor((Math.floor(2 * raw * w * lv / 100) + 5) * mult * calcTasteMult(meta, key)));
    return {
      level: lv,
      hp: Math.max(1, Math.floor(hpBase * hpScale)),
      atk: statOf(s[1], w1, 'atk'),
      def: statOf(s[2], w2, 'def'),
      spa: statOf(s[3], w3, 'spa'),
      spd: statOf(s[4], w4, 'spd'),
      spe: statOf(s[5], w5 > 0 ? w5 : 1, 'spe'),
      useSpeed: w5 > 0,
    };
  }

  function getUnitMoves(entry, meta = null) {
    const profile = weightData.profiles[entry.id];
    if (!profile) return [];
    const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
    const t0 = scoring.TYPE_IDX[defendingTypes[0]] ?? 0;
    const t1 = defendingTypes[1] ? (scoring.TYPE_IDX[defendingTypes[1]] ?? -1) : -1;
    const lv = meta?.level || 100;
    const banSet = meta?.ban?.length ? new Set(meta.ban) : null;
    if (lv >= 100 && !banSet) return scoring.getCompactMoves(profile[4], t0, t1);
    const filtered = profile[4].filter((m) => (m[6] || 1) <= lv && (!banSet || !banSet.has(m[5])));
    const useMoves = filtered.length ? filtered : profile[4];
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

  function importBoxPayload(parsed) {
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
    // 1. 书签一键导出格式 pc-box-1（直接覆盖现有电脑与扩展元数据，并自动同步 6 地区异色图鉴）
    if (parsed.format === 'pc-box-1' && Array.isArray(parsed.mons)) {
      const nextBox = {};
      const nextMeta = {};
      const bestScore = new Map();
      let rawCount = 0;
      let skippedUnknown = 0;
      let withTaste = 0;
      let withBan = 0;

      for (const m of parsed.mons) {
        if (!m || typeof m !== 'object') continue;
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

      box = nextBox;
      boxMeta = nextMeta;
      excludedUnitKeys.clear();
      excludeHistory.length = 0;

      const autoPct = computeShinyDexPctFromIds(parsed.shinyDex);
      if (autoPct) {
        shinyDexPct = autoPct;
        saveShinyDex();
        renderShinyDexPanel();
      }
      saveBox();
      saveBoxMeta();
      boxView = 'owned';
      renderBoxTab();
      renderDispatchPanel();
      notifyBoxChange();
      const totalUnique = getAllOwnedUnits(true).length;
      return {
        format: 'pc-box-1',
        rawCount,
        totalUnique,
        skippedUnknown,
        withTaste,
        withBan,
        autoPct,
      };
    }

    // 2. 本站旧格式 v1/v2/v3 JSON（同样直接覆盖）
    const incoming = parsed.box && typeof parsed.box === 'object' ? parsed.box : parsed;
    box = sanitizeBoxData(incoming);
    boxMeta = parsed.boxMeta && typeof parsed.boxMeta === 'object' ? sanitizeBoxMeta(parsed.boxMeta) : {};
    excludedUnitKeys.clear();
    excludeHistory.length = 0;
    if (Array.isArray(parsed.bays) && parsed.bays.length === 4) {
      bayConfigs = parsed.bays.map((k) => (k === '' || zoneByKey.has(k) ? k : ''));
      saveBays();
      renderBaySelectors();
    }
    if (Array.isArray(parsed.shinyDexPct) && parsed.shinyDexPct.length === 6) {
      shinyDexPct = parsed.shinyDexPct.map((v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0))));
      saveShinyDex();
      renderShinyDexPanel();
    }
    saveBox();
    saveBoxMeta();
    boxView = 'owned';
    renderBoxTab();
    renderDispatchPanel();
    notifyBoxChange();
    return {
      format: 'legacy',
      totalUnique: getAllOwnedUnits(true).length,
    };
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
    const ids = [493, 49301, 49302, 49303, 49304, 49305, 49306, 49307, 49308, 49309, 49310, 49311, 49312, 49313, 49314, 49315, 49316, 49317];
    for (let i = 0; i < ids.length; i++) {
      const rec = box[ids[i]];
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
    const cacheKey = customMeta === undefined ? `${unitKey}:${rank}` : null;
    if (cacheKey && unitEvalCache.has(cacheKey)) return unitEvalCache.get(cacheKey);
    const meta = customMeta === undefined ? getUnitMeta(unitKey) : customMeta;
    const weights = app.getUndergroundWeights ? app.getUndergroundWeights() : scoring.defaultWeights.underground;
    const mult = getMultiplier(rank, isShiny, entry);
    const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
    const t0 = scoring.TYPE_IDX[defendingTypes[0]] ?? 0;
    const t1 = defendingTypes[1] ? (scoring.TYPE_IDX[defendingTypes[1]] ?? -1) : -1;
    const moves = getUnitMoves(entry, meta);
    const realStats = calcUnitRealStats(entry, rank, isShiny, meta, weights);
    const lvFactor = (realStats.level || 100) / 100;

    // 复用 scoring.js v2 真实敌池单卡评分（计入真实等级与口味方块倍率）
    const scaledBaseStats = entry.stats.map((s, idx) => s * (mult / R5_MULT) * lvFactor * (idx === 0 ? 1 : calcTasteMult(meta, STAT_KEYS[idx])));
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
  // v0.6.401：阿尔宙斯进洞时自动读取同色已拥有的全部石板形态，对每只对手取最优切换形态对位
  function attachZoneMatchups(units, zoneKeys) {
    const env = getEnv();
    if (!env) return;
    const flatChart = env.flatChart;
    const arceusIds = [493, 49301, 49302, 49303, 49304, 49305, 49306, 49307, 49308, 49309, 49310, 49311, 49312, 49313, 49314, 49315, 49316, 49317];
    const arceusFacesByVar = { n: null, s: null };
    const getArceusFaces = (variant) => {
      if (arceusFacesByVar[variant]) return arceusFacesByVar[variant];
      const list = [];
      for (let i = 0; i < arceusIds.length; i++) {
        const aid = arceusIds[i];
        const rec = box[aid];
        if (!rec || !rec[variant]) continue;
        const e = pokemonById.get(aid);
        if (!e) continue;
        const ev = evaluatePokemonForUnderground(e, rec[variant].rank, variant === 's');
        if (ev) list.push(ev);
      }
      arceusFacesByVar[variant] = list;
      return list;
    };

    for (const zk of zoneKeys) {
      const pool = env.ugZones[zk];
      if (!pool) continue;
      const W = pool.wild.length;
      const G = pool.guard.length;
      for (let uIdx = 0; uIdx < units.length; uIdx++) {
        const u = units[uIdx];
        if (u.matchups[zk]) continue;
        const faces = isArceusId(u.id) ? getArceusFaces(u.variant) : null;
        const activeFaces = faces && faces.length > 1 ? faces : [u];
        const wOa = new Float32Array(W);
        const wWear = new Float32Array(W);
        for (let i = 0; i < W; i++) {
          let bestM = null;
          for (let fi = 0; fi < activeFaces.length; fi++) {
            const f = activeFaces[fi];
            const m = scoring.fast1v1Metrics(f.realStats, f.t0, f.t1, f.moves, pool.wild[i], flatChart, 0.9);
            if (!bestM || m.oa > bestM.oa) bestM = m;
          }
          wOa[i] = bestM.oa;
          wWear[i] = bestM.wear;
        }
        const gOa = new Float32Array(G);
        const gWear = new Float32Array(G);
        const gCap = new Float32Array(G);
        for (let j = 0; j < G; j++) {
          let bestM = null;
          for (let fi = 0; fi < activeFaces.length; fi++) {
            const f = activeFaces[fi];
            const m = scoring.fast1v1Metrics(f.realStats, f.t0, f.t1, f.moves, pool.guard[j], flatChart, 0.9);
            if (!bestM || m.oa > bestM.oa) bestM = m;
          }
          gOa[j] = bestM.oa;
          gWear[j] = bestM.wear;
          gCap[j] = Math.pow(2, Math.max(-4, Math.min(3, bestM.oa)));
        }
        u.matchups[zk] = { wOa, wWear, gOa, gWear, gCap };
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
      delete boxMeta[`${id}:${variant}`];
      excludedUnitKeys.delete(`${id}:${variant}`);
    } else {
      cur[variant] = { rank: clampRank(rankOrNull) };
    }
    if (!cur.n && !cur.s) delete box[id];
    else box[id] = cur;

    saveBox();
    saveBoxMeta();
    renderBoxTab();
    renderDispatchPanel();
    notifyBoxChange();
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
      slider.step = '1';
      slider.value = String(pct);
      slider.oninput = () => {
        shinyDexPct[idx] = Number(slider.value);
        saveShinyDex();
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
      shinyDexPct = [50, 50, 50, 50, 50, 50];
      saveShinyDex();
      renderShinyDexPanel();
      renderBoxTab();
      renderDispatchPanel();
      notifyBoxChange();
      showToast('已将 6 地区异色图鉴完成度重置为 50% (+10%)');
    };
    renderShinyDexPanel();
    $('box-btn-jump-dispatch').onclick = () => {
      switchTab('tab-underground');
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
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          const info = importBoxPayload(parsed);
          if (info.format === 'pc-box-1') {
            showToast(
              `已覆盖导入 ${info.totalUnique} 只独立个体（原文件 ${info.rawCount} 只 · 保留 ${info.withTaste} 只口味 / ${info.withBan} 只禁招）${info.autoPct ? '，6 地区异色图鉴已自动同步！' : ''}`
            );
          } else {
            showToast(`已覆盖导入 ${info.totalUnique} 只独立个体！`);
          }
        } catch {
          showToast('JSON 文件格式无效，请确认上传的是 pokecatch-box.json 或本站导出的存档');
        }
      };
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
      box = {};
      boxMeta = {};
      excludedUnitKeys.clear();
      excludeHistory.length = 0;
      saveBox();
      saveBoxMeta();
      renderBoxTab();
      renderDispatchPanel();
      notifyBoxChange();
      showToast('已清空宝可梦电脑');
    };

    $('box-btn-export').onclick = () => {
      $('io-title').textContent = '导出我的宝可梦电脑存档 JSON';
      $('io-desc').textContent = '复制以下 JSON 可随时备份或迁移到其他浏览器（含普通/异色、等级、口味与禁招元数据）：';
      $('io-textarea').value = JSON.stringify({ version: 3, box, boxMeta, bays: bayConfigs, shinyDexPct }, null, 2);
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
      $('io-title').textContent = '导入宝可梦电脑存档 JSON（覆盖当前电脑）';
      $('io-desc').textContent = '粘贴书签导出的 pokecatch-box.json（pc-box-1）或本站导出的存档 JSON，确认后将直接覆盖现有电脑数据：';
      $('io-textarea').value = '';
      $('io-action-btn').textContent = '✅ 确认覆盖导入';
      $('io-action-btn').onclick = () => {
        try {
          const parsed = JSON.parse($('io-textarea').value);
          const info = importBoxPayload(parsed);
          $('io-dialog').close();
          if (info.format === 'pc-box-1') {
            showToast(`已覆盖导入 ${info.totalUnique} 只个体（含 ${info.withTaste} 只口味 / ${info.withBan} 只禁招）并自动同步 6 地区异色图鉴！`);
          } else {
            showToast(`已覆盖导入 ${info.totalUnique} 只独立个体！`);
          }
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
        `已按 v0.6.35 12 主题实机 autoSwitch 联防模型规划 ${activeBays.length} 支最优队伍（已派 ${filled}/${slotCount} 席 · 四队实机均层约 ${num1.format(avgFloorAll)} 层` +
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
        `我的电脑 12 主题实力概览（v0.6.35 真实野怪+守卫池）· 最强主题：${strongest.z.icon}${strongest.z.name}（前三均分 ${num1.format(strongest.top3Avg)}）· 最需补强：${weakest.z.icon}${weakest.z.name}（前三均分 ${num1.format(weakest.top3Avg)}）`;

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
    calcTasteMult,
    calcUnitRealStats,
    getUnitMoves,
    isValidTeam,
    importBoxPayload,
    loadStarterBox,
    evaluatePokemonForUnderground,
    computeOptimalDispatch,
    simulateTeamFloors,
    getMultiplier,
    getRegionGen,
    getShinyBonusFactor,
  };

  computeReferenceScore();
  loadBox();
  initBoxTab();
  initDispatchPanel();
})();
