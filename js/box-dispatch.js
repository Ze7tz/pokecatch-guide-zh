'use strict';

// 💻 宝可梦电脑 + 🤖 地下探险智能派遣引擎（v0.6.0 离线持久化）
// 严格遵循 PokéCatch v0.6.0 规则：
// - 全员（含传说、洛托姆、超级进化）可分别拥有 1 只普通个体(n) + 1 只异色个体(s)，Rank(★0–★5) 独立养成
// - 异色加成按所属地区异色图鉴完成度计算：每满 10% +2%，最高 +20%（×1.00 ~ ×1.20）
// - 属性倍率：普通 = 1.15^rank；异色 = shinyBonus(region) × 1.15^rank
// - 地下探险联合派遣自动遵守「每支队伍最多 1 只超级宝可梦」规则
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

  const ZONES = [
    { idx: 0, key: 'volcanic', name: '火山区', en: 'Volcanic', icon: '🌋', color: '#fb923c', foes: ['fire', 'rock', 'ground'] },
    { idx: 1, key: 'flooded',  name: '浸水区', en: 'Flooded',  icon: '🌊', color: '#38bdf8', foes: ['water', 'grass', 'electric'] },
    { idx: 2, key: 'shadowy',  name: '暗影区', en: 'Shadowy',  icon: '🌑', color: '#a78bfa', foes: ['ghost', 'dark', 'poison'] },
    { idx: 3, key: 'crystal',  name: '水晶区', en: 'Crystal',  icon: '💎', color: '#60a5fa', foes: ['ice', 'psychic', 'steel'] },
    { idx: 4, key: 'tunnels',  name: '隧道区', en: 'Tunnels',  icon: '⛏️', color: '#f59e0b', foes: ['normal', 'bug', 'flying'] },
    { idx: 5, key: 'ancient',  name: '远古区', en: 'Ancient',  icon: '🏛️', color: '#facc15', foes: ['dragon', 'fighting', 'fairy'] },
  ];
  const zoneByKey = new Map(ZONES.map((z) => [z.key, z]));

  // v0.6.251 Rank 5 地下模拟榜快速查询表（含综合 / 无传说 / 超级进化三行榜）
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

  // v0.6.0 已解禁传说与超级进化异色形态，全部宝可梦均支持独立普通/异色录入
  function canHaveShiny(entry) {
    return Boolean(entry);
  }

  // 获取宝可梦所属地区（超级进化与特殊形态归属本体世代）
  function getRegionGen(entry) {
    if (!entry) return 1;
    const base = entry.baseId ? pokemonById.get(entry.baseId) : null;
    const g = base ? base.generation : entry.generation;
    return Math.max(1, Math.min(6, g || 1));
  }

  // 各地区异色图鉴完成度（0..100，默认 50% 即 +10%）
  let shinyDexPct = [50, 50, 50, 50, 50, 50];

  function getShinyBonusFactor(entry) {
    const pct = shinyDexPct[getRegionGen(entry) - 1] ?? 50;
    const steps = Math.max(0, Math.min(10, Math.floor(pct / 10)));
    return 1 + steps * 0.02; // 1.00 .. 1.20
  }

  function saveShinyDex() {
    try { localStorage.setItem(SHINYDEX_STORAGE_KEY, JSON.stringify(shinyDexPct)); } catch {}
    window.PCApp?.syncShinyDex?.(shinyDexPct);
  }

  function clampRank(val) {
    return Math.max(0, Math.min(5, Math.round(Number(val) || 0)));
  }

  // ==================== 状态与持久化 ====================
  // box: { [id]: { n?: { rank: 0..5 }, s?: { rank: 0..5 } } }
  let box = {};
  let boxView = 'owned'; // 'owned' | 'quick'
  let boxLimit = 60;

  let bayConfigs = ['flooded', 'volcanic', 'crystal', 'tunnels'];
  let dispatchView = 'bays'; // 'bays' | 'all6'
  let teamSize = 3;
  let useSimBoost = true;
  const excludedUnitKeys = new Set(); // 精确到单个个体："id:n" 或 "id:s"
  const excludeHistory = []; // 每次排除的 unitKey 列表，支持逐步撤销
  let currentDispatchedKeys = []; // 当前已规划出的全部探险位个体 unitKey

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

      // 新格式：{ n?: {rank}, s?: {rank} }
      if ('n' in v || 's' in v) {
        if (v.n && typeof v.n === 'object') rec.n = { rank: clampRank(v.n.rank) };
        if (allowS && v.s && typeof v.s === 'object') rec.s = { rank: clampRank(v.s.rank) };
      } else {
        // 兼容旧版 v1 格式：{ rank, shiny, qty }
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
        if (typeof parsed.useSimBoost === 'boolean') useSimBoost = parsed.useSimBoost;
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
        useSimBoost,
      }));
    } catch {}
  }

  // ==================== 真实战力计算引擎 ====================
  function getMultiplier(rank, shiny, entry = null) {
    const sFactor = shiny ? (entry ? getShinyBonusFactor(entry) : 1.10) : 1.00;
    return sFactor * Math.pow(1.15, rank);
  }

  let baseReferenceScore = 0;
  function computeReferenceScore() {
    let best = 0;
    const weights = app.getUndergroundWeights ? app.getUndergroundWeights() : scoring.defaultWeights.underground;
    for (const entry of pokemon) {
      const profile = weightData.profiles[entry.id];
      if (!profile) continue;
      const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
      const res = scoring.weightedScore('underground', weights, entry.stats, profile, weightData.chart, defendingTypes);
      if (res.score > best) best = res.score;
    }
    baseReferenceScore = best || 200;
  }

  function evaluatePokemonForUnderground(entry, rank = 0, shiny = false, applySim = true) {
    const profile = weightData.profiles[entry.id];
    if (!profile) return null;
    const isShiny = Boolean(shiny && canHaveShiny(entry));
    const weights = app.getUndergroundWeights ? app.getUndergroundWeights() : scoring.defaultWeights.underground;
    const mult = getMultiplier(rank, isShiny, entry);
    const realStats = entry.stats.map((s) => s * mult);
    const defendingTypes = entry.slots.map((s) => scoringTypes.get(s));
    const res = scoring.weightedScore('underground', weights, realStats, profile, weightData.chart, defendingTypes);

    const zones = ZONES.map((z) => {
      const zRes = res.zones[z.idx];
      let power = baseReferenceScore > 0 ? (100 * zRes.score / baseReferenceScore) : zRes.score;
      const sim = simMap.get(z.key)?.get(entry.id) || null;
      if (applySim && sim) {
        // Rank 5 满阶模拟榜（约 179–315 层）与 Rank 0 榜兼容校准
        const delta = sim.fl >= 150
          ? Math.max(-0.12, Math.min(0.22, (sim.fl - 210) * 0.0022))
          : Math.max(-0.15, Math.min(0.22, (sim.fl - 100) * 0.012));
        power *= (1 + delta);
      }
      return {
        zoneKey: z.key,
        zoneIdx: z.idx,
        power,
        rawScore: zRes.score,
        weaknessFactor: zRes.weaknessFactor,
        sim,
      };
    });

    const bestZone = zones.reduce((a, b) => (b.power > a.power ? b : a));
    const avgPower = zones.reduce((s, z) => s + z.power, 0) / zones.length;
    return {
      entry,
      rank,
      shiny: isShiny,
      variant: isShiny ? 's' : 'n',
      unitKey: `${entry.id}:${isShiny ? 's' : 'n'}`,
      mult,
      zones,
      bestZone,
      avgPower,
    };
  }

  // 展开电脑中全部独立可派遣个体（普通个体与异色个体各自独立）
  function getAllOwnedUnits(applySim = true, ignoreExcluded = false) {
    const units = [];
    for (const [idStr, rec] of Object.entries(box)) {
      const id = Number(idStr);
      const entry = pokemonById.get(id);
      if (!entry) continue;
      if (rec.n) {
        const key = `${id}:n`;
        if (ignoreExcluded || !excludedUnitKeys.has(key)) {
          const ev = evaluatePokemonForUnderground(entry, rec.n.rank, false, applySim);
          if (ev) units.push(ev);
        }
      }
      if (rec.s && canHaveShiny(entry)) {
        const key = `${id}:s`;
        if (ignoreExcluded || !excludedUnitKeys.has(key)) {
          const ev = evaluatePokemonForUnderground(entry, rec.s.rank, true, applySim);
          if (ev) units.push(ev);
        }
      }
    }
    return units;
  }

  // ==================== 矩形匈牙利算法（多探险位全局最优联合分配） ====================
  function solveAssignment(slotCount, candidateCount, costFn) {
    const u = Array(slotCount + 1).fill(0);
    const v = Array(candidateCount + 1).fill(0);
    const p = Array(candidateCount + 1).fill(0);
    const way = Array(candidateCount + 1).fill(0);
    for (let i = 1; i <= slotCount; i++) {
      p[0] = i;
      let j0 = 0;
      const minv = Array(candidateCount + 1).fill(Infinity);
      const used = Array(candidateCount + 1).fill(false);
      do {
        used[j0] = true;
        const i0 = p[j0];
        let delta = Infinity;
        let j1 = 0;
        for (let j = 1; j <= candidateCount; j++) {
          if (used[j]) continue;
          const cur = costFn(i0 - 1, j - 1) - u[i0] - v[j];
          if (cur < minv[j]) {
            minv[j] = cur;
            way[j] = j0;
          }
          if (minv[j] < delta) {
            delta = minv[j];
            j1 = j;
          }
        }
        for (let j = 0; j <= candidateCount; j++) {
          if (used[j]) {
            u[p[j]] += delta;
            v[j] -= delta;
          } else {
            minv[j] -= delta;
          }
        }
        j0 = j1;
      } while (p[j0] !== 0);
      do {
        const j1 = way[j0];
        p[j0] = p[j1];
        j0 = j1;
      } while (j0 !== 0);
    }
    const result = Array(slotCount).fill(-1);
    for (let j = 1; j <= candidateCount; j++) {
      if (p[j] > 0) result[p[j] - 1] = j - 1;
    }
    return result;
  }

  function computeOptimalDispatch(activeZoneKeys, perBayCount = 3, applySim = true) {
    const units = getAllOwnedUnits(applySim, false);
    const slots = [];
    activeZoneKeys.forEach((zk, bayPos) => {
      const zIdx = zoneByKey.get(zk).idx;
      for (let s = 0; s < perBayCount; s++) slots.push({ bayPos, zoneKey: zk, zoneIdx: zIdx });
    });

    const teams = activeZoneKeys.map((zk) => ({ zoneKey: zk, picks: [], totalPower: 0 }));
    if (!slots.length || !units.length) return { teams, unitCount: units.length, slotCount: slots.length };

    // 迭代求解：先全局最优分配；若某支探险队包含 >=2 只超级宝可梦，则该队只允许保留最强的 1 只超级，其余超级在该队内禁止并重跑全局最优分配
    const forbidden = new Set(); // `${bayPos}:${unitKey}`
    const candCount = Math.max(units.length, slots.length);
    let assignment = [];

    for (let iter = 0; iter < 12; iter++) {
      assignment = solveAssignment(slots.length, candCount, (slotIdx, candIdx) => {
        if (candIdx >= units.length) return 0;
        const slot = slots[slotIdx];
        const unit = units[candIdx];
        if (forbidden.has(`${slot.bayPos}:${unit.unitKey}`)) return 1e6;
        return -unit.zones[slot.zoneIdx].power;
      });

      const bayMegas = activeZoneKeys.map(() => []);
      assignment.forEach((candIdx, slotIdx) => {
        if (candIdx < 0 || candIdx >= units.length) return;
        const slot = slots[slotIdx];
        const unit = units[candIdx];
        if (forbidden.has(`${slot.bayPos}:${unit.unitKey}`)) return;
        if (unit.entry.isMega) {
          bayMegas[slot.bayPos].push({ unit, power: unit.zones[slot.zoneIdx].power });
        }
      });

      let violated = false;
      bayMegas.forEach((megas, bayPos) => {
        if (megas.length > 1) {
          violated = true;
          megas.sort((a, b) => b.power - a.power);
          for (let k = 1; k < megas.length; k++) {
            forbidden.add(`${bayPos}:${megas[k].unit.unitKey}`);
          }
        }
      });
      if (!violated) break;
    }

    assignment.forEach((candIdx, slotIdx) => {
      if (candIdx < 0 || candIdx >= units.length) return;
      const slot = slots[slotIdx];
      const unit = units[candIdx];
      if (forbidden.has(`${slot.bayPos}:${unit.unitKey}`)) return;
      const zMetric = unit.zones[slot.zoneIdx];
      teams[slot.bayPos].picks.push({ unit, metric: zMetric });
    });

    for (const team of teams) {
      team.picks.sort((a, b) => b.metric.power - a.metric.power);
      team.totalPower = team.picks.reduce((s, p) => s + p.metric.power, 0);
    }

    return { teams, unitCount: units.length, slotCount: slots.length };
  }

  // ==================== 电脑独立个体增删改操作 ====================
  // variant: 'n' (普通) | 's' (异色)
  // rankOrNull: 0..5 表示设置/录入该个体星级；null 表示移除该个体
  function setBoxVariant(id, variant, rankOrNull) {
    const entry = pokemonById.get(id);
    if (!entry) return;
    if (variant === 's' && !canHaveShiny(entry)) {
      showToast(`${entry.name}（传说宝可梦）在游戏中没有异色形态`);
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
    // 传说仅限普通 1 只，热门非传说示范独立普通/异色录入
    const presets = [
      // 传说（无异色，限 1 只）
      [64602, { n: { rank: 2 } }],
      [483,   { n: { rank: 2 } }],
      [643,   { n: { rank: 1 } }],
      [382,   { n: { rank: 1 } }],
      [250,   { n: { rank: 2 } }],
      [484,   { n: { rank: 1 } }],
      [48701, { n: { rank: 1 } }],
      [486,   { n: { rank: 0 } }],
      [249,   { n: { rank: 0 } }],
      [244,   { n: { rank: 0 } }],
      // 非传说（普通与异色独立养成）
      [289, { n: { rank: 0 }, s: { rank: 3 } }], // 请假王：普通★0 + 异色★3 独立养成示例
      [445, { s: { rank: 3 } }],
      [376, { s: { rank: 3 } }],
      [130, { n: { rank: 0 }, s: { rank: 3 } }],
      [248, { s: { rank: 2 } }],
      [609, { s: { rank: 2 } }],
      [365, { s: { rank: 2 } }],
      [464, { s: { rank: 2 } }],
      [462, { s: { rank: 2 } }],
      [598, { s: { rank: 2 } }],
      [555, { s: { rank: 2 } }],
      [560, { s: { rank: 3 } }],
      [589, { s: { rank: 2 } }],
      [373, { s: { rank: 1 } }],
    ];
    for (const [id, rec] of presets) {
      if (!box[id] && pokemonById.has(id)) box[id] = rec;
    }
    boxView = 'owned';
    saveBox();
    renderBoxTab();
    renderDispatchPanel();
    showToast('已导入热门主力预设（含普通/异色独立养成示例），可自由修改！');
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

  // 构建单个养成槽（普通行 或 异色行）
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
      const cnt = getAllOwnedUnits(false, true).length;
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
      $('io-desc').textContent = '粘贴之前导出的宝可梦电脑 JSON（兼容 v1/v2 格式）并点击导入：';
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
          showToast(`成功导入 ${getAllOwnedUnits(false, true).length} 只独立个体！`);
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
      const evalN = rec?.n ? evaluatePokemonForUnderground(p, rec.n.rank, false, useSimBoost) : null;
      const evalS = rec?.s && canHaveShiny(p) ? evaluatePokemonForUnderground(p, rec.s.rank, true, useSimBoost) : null;
      const baseEval = !evalN && !evalS ? evaluatePokemonForUnderground(p, 0, false, useSimBoost) : null;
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
      const allowShiny = canHaveShiny(p);
      const card = el('div', '', 'box-card' + (ownedAny ? ' owned' : '') + (rec?.s ? ' is-shiny' : ''));

      // 头部：拥有状态概要 + 最高战力分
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

      // 主体：点击打开深度档案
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

      // 独立养成控制区：普通个体行 + 异色个体行（v0.6.0 全员开放异色）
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

  // ==================== 渲染：🤖 地下探险智能派遣面板 ====================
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
      saveBays();
      renderDispatchPanel();
    };

    $('dispatch-sim-boost').checked = useSimBoost;
    $('dispatch-sim-boost').onchange = (e) => {
      useSimBoost = e.target.checked;
      saveBays();
      renderDispatchPanel();
      renderBoxTab();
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
        `已一键排除当前 ${activeCount} 队共 ${count} 只宝可梦，已自动规划下一批队伍`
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
      renderDispatchPanel();
      if (restored > 0) showToast(`已撤销上一步排除（恢复 ${restored} 只宝可梦）`);
    };
    $('dispatch-btn-clear-excl').onclick = () => {
      excludedUnitKeys.clear();
      excludeHistory.length = 0;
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

    const allUnits = getAllOwnedUnits(false, true);
    const totalUnits = allUnits.length;
    const shinyUnits = allUnits.filter((u) => u.shiny).length;
    const emptyBoxEl = $('dispatch-empty-notice');
    const contentEl = $('dispatch-content');
    const exclAllBtn = $('dispatch-btn-excl-all');
    const undoBtn = $('dispatch-btn-undo-excl');
    const exclBtn = $('dispatch-btn-clear-excl');
    currentDispatchedKeys = [];
    exclBtn.hidden = excludedUnitKeys.size === 0;
    undoBtn.hidden = excludedUnitKeys.size === 0 || excludeHistory.length === 0;
    if (excludedUnitKeys.size > 0) exclBtn.textContent = `↺ 恢复已排除 (${excludedUnitKeys.size})`;

    $('dispatch-box-badge').textContent = `电脑共 ${totalUnits} 只（普通 ${totalUnits - shinyUnits} · ✨异色 ${shinyUnits}）`;

    if (totalUnits === 0) {
      emptyBoxEl.hidden = false;
      contentEl.hidden = true;
      return;
    }
    emptyBoxEl.hidden = true;
    contentEl.hidden = false;

    $('dispatch-bay-controls-wrap').hidden = dispatchView !== 'bays';
    const out = $('dispatch-result-grid');
    out.replaceChildren();

    if (dispatchView === 'bays') {
      const activeBays = bayConfigs.filter(Boolean);
      if (!activeBays.length) {
        exclAllBtn.disabled = true;
        exclAllBtn.textContent = '🚫 一键排除当前队伍';
        $('dispatch-summary').textContent = '请至少启用 1 个探险位并选择主题。';
        return;
      }
      const { teams, unitCount, slotCount } = computeOptimalDispatch(activeBays, teamSize, useSimBoost);
      const grandTotal = teams.reduce((s, t) => s + t.totalPower, 0);
      const filled = teams.reduce((s, t) => s + t.picks.length, 0);
      currentDispatchedKeys = teams.flatMap((t) => t.picks.map((p) => p.unit.unitKey));
      exclAllBtn.disabled = currentDispatchedKeys.length === 0;
      exclAllBtn.textContent = currentDispatchedKeys.length > 0
        ? `🚫 一键排除当前 ${activeBays.length} 队 (${currentDispatchedKeys.length}只)`
        : '🚫 一键排除当前队伍';
      $('dispatch-summary').textContent =
        `已为 ${activeBays.length} 个探险位规划全局最优派遣（总战力 ${num1.format(grandTotal)} · 已派 ${filled}/${slotCount} 席；普通与异色个体按实际养成独立分配` +
        (unitCount < slotCount ? ` · 提示：当前可用仅 ${unitCount} 只，建议继续录入` : '') + '）';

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
        right.append(el('span', num1.format(team.totalPower)), el('small', ' 队总战力'));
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
          team.picks.forEach(({ unit, metric }, pos) => {
            const row = el('div', '', 'dispatch-pick-row');
            const infoBtn = el('button', '', 'dispatch-pick-main');
            infoBtn.type = 'button';
            infoBtn.onclick = () => openProfile(unit.entry.id, z.idx);

            const metaLine = el('div', '', 'dispatch-pick-tags');
            if (unit.entry.isMega) metaLine.append(el('span', '⚡超级', 'dp-tag dp-mega'));
            metaLine.append(el('span', unit.shiny ? '✨异色' : '普通', 'dp-tag ' + (unit.shiny ? 'dp-shiny' : '')));
            metaLine.append(el('span', `★${unit.rank}`, 'dp-tag dp-rank'));
            metaLine.append(el('span', `×${num2.format(unit.mult)}`, 'dp-tag'));
            if (metric.sim) metaLine.append(el('span', `模拟#${metric.sim.rank}·${metric.sim.fl}层`, 'dp-tag dp-sim'));
            if (metric.weaknessFactor < 1) metaLine.append(el('span', '有弱点', 'dp-tag dp-warn'));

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
        out.append(card);
      });
    } else {
      const evaluated = getAllOwnedUnits(useSimBoost, true);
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
        `我的电脑六区实力概览 · 最强主题：${strongest.z.icon}${strongest.z.name}（前三均分 ${num1.format(strongest.top3Avg)}）· 最需补强：${weakest.z.icon}${weakest.z.name}（前三均分 ${num1.format(weakest.top3Avg)}）`;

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
    const allowShiny = canHaveShiny(entry);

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
    getMultiplier,
  };

  computeReferenceScore();
  loadBox();
  initBoxTab();
  initDispatchPanel();
})();
