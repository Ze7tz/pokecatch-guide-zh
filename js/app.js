'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const scoring = window.PCScoring;
  const weightData = window.PC_WEIGHT_DATA;
  const guides = window.PC_GUIDES;
  const moveZhMap = window.PC_MOVE_ZH || {};

  // 18 属性标准简中与配色（已同步 v0.5.19 宝石玻璃弹珠双色调整：恶系深紫、格斗系砖红）
  const TYPES = [
    [4, 'poison', '毒', '#da91ce', '#9b4d96'], [13, 'electric', '电', '#ffe27c', '#eab308'],
    [7, 'bug', '虫', '#ccd983', '#84a92c'], [18, 'fairy', '妖精', '#f5add7', '#ec4899'],
    [9, 'steel', '钢', '#bbcadc', '#64748b'], [14, 'psychic', '超能力', '#ff93bb', '#e11d74'],
    [8, 'ghost', '幽灵', '#b49be9', '#6d4aff'], [11, 'water', '水', '#8bc6ff', '#2563eb'],
    [5, 'ground', '地面', '#eac392', '#b45309'], [17, 'dark', '恶', '#9e7bb5', '#4c1d6e'],
    [2, 'fighting', '格斗', '#df806e', '#a83226'], [3, 'flying', '飞行', '#c2c7ff', '#6366f1'],
    [12, 'grass', '草', '#a8de92', '#16a34a'], [16, 'dragon', '龙', '#b4a0ff', '#5b21b6'],
    [10, 'fire', '火', '#ffb283', '#ea580c'], [15, 'ice', '冰', '#a7ebef', '#06b6d4'],
    [1, 'normal', '一般', '#ded0c7', '#8c7d73'], [6, 'rock', '岩石', '#dcc48a', '#92702a'],
  ].map(([id, key, name, color, color2]) => ({ id, key, name, color, color2 }));

  const typeById = new Map(TYPES.map((t) => [t.id, t]));
  const typeByKey = new Map(TYPES.map((t) => [t.key, t]));
  const scoringTypes = new Map(TYPES.map(({ id, key }) => [id, key]));

  const REGIONS = ['关都', '城都', '丰缘', '神奥', '合众', '卡洛斯'];
  const TIERS = ['S', 'A', 'B', 'C'];
  const RARITIES = new Map([
    ['supreme', ['至尊', 'var(--rarity-supreme)']],
    ['legendary', ['传说', 'var(--rarity-legendary)']],
    ['rare', ['稀有', 'var(--rarity-rare)']],
    ['uncommon', ['罕见', 'var(--rarity-uncommon)']],
    ['common', ['普通', 'var(--rarity-common)']],
  ]);
  // v0.6.401 至尊宝石扩展至全 18 属性（8 只传说超级 + 18 形态阿尔宙斯）；其中以下 9 属性可由至尊晶洞开出，其余 9 属性仅限阿尔宙斯精英掉落
  const SUPREME_GEODE_TYPES = new Set(['psychic', 'fighting', 'dragon', 'flying', 'water', 'ground', 'fire', 'rock', 'fairy']);
  const ACTIVITIES = new Map([
    ['boss', ['Boss 战', 'B']],
    ['underground', ['地下探险', '地']],
    ['tower', ['对战塔', '塔']],
  ]);
  const STAT_LABELS = ['HP', '攻击', '防御', '特攻', '特防', '速度'];
  const TASTE_LABELS = ['', '辣味', '酸味', '涩味', '苦味', '甜味'];
  const BLOCK_COLORS = ['', '红色', '黄色', '蓝色', '绿色', '粉色'];
  const STATUS_ZH = {
    burn: '灼伤', paralysis: '麻痹', poison: '中毒',
    freeze: '冰冻', sleep: '睡眠', confusion: '混乱', tri: '灼伤/麻痹/冰冻',
  };

  const numInt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
  const num2 = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const numPct = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  const numSign = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0, signDisplay: 'exceptZero' });

  // 解析 880 条宝可梦数据（1–6 世代 + 50 超级进化 + 18 阿尔宙斯 · v0.6.401 数值与稀有度同步）
  const pokemon = (window.PC_DEX || []).map((row) => {
    const [id, zh, en, fr, slug, gen, slots, stats, finalEvo, gemRarity, spriteBounds, baseId, legendary, spriteId, isMega] = row;
    const bst = stats.reduce((a, b) => a + b, 0);
    return {
      id, name: zh, en, fr, slug, generation: gen, slots, stats, bst,
      finalEvolution: Boolean(finalEvo), gemRarity, spriteBounds,
      baseId: baseId ?? undefined,
      legendary: Boolean(legendary),
      spriteId: spriteId ?? undefined,
      isMega: Boolean(isMega),
      search: [zh, en, fr, slug.replaceAll('-', ' '), String(id), String(baseId ?? '')].join(' ').toLowerCase(),
    };
  });
  const pokemonById = new Map(pokemon.map((p) => [p.id, p]));
  for (const p of pokemon) {
    const base = p.baseId ? pokemonById.get(p.baseId) : null;
    p.regionGen = Math.max(1, Math.min(6, (base ? base.generation : p.generation) || 1));
  }

  // 状态管理（带本地离线持久化）
  const STORAGE_KEY = 'pokecatch-zh-offline-v1';
  const SHINYDEX_STORAGE_KEY = 'pokecatch-zh-shinydex-v1';
  let shinyMode = 'shinydex'; // 'shinydex' | 'flat20' | 'flat10' | 'none'
  let shinyDexPct = [50, 50, 50, 50, 50, 50];
  let currentTab = 'tab-scorer';
  let rarity = 'legendary';
  let activity = 'boss';
  let selectedForPlace = null;
  let draggedId = null;
  let hiddenTypes = new Set();
  let dexLimit = 72;
  let profileId = null;
  let profileZoneIndex = null;
  let farmSort = 'xp';
  let farmDetail = null;
  let farmMode = 'online';
  let ugFilter = 'all';
  let ugMode = 'dispatch';
  let msCat = 'all';
  let excludeMegaInBoard = false;

  let weightsByActivity = {
    boss: [...scoring.defaultWeights.boss],
    underground: [...scoring.defaultWeights.underground],
    tower: [...scoring.defaultWeights.tower],
  };
  // 自定义覆盖的格子：key = `${rarity}/${activity}/${typeKey}/${tier}` -> pokemonId | null
  let customBoardOverrides = {};

  let scenario = { ...scoring.defaultScenario };
  const shinyModes = ['shinydex', 'flat20', 'flat10', 'none'];
  const isRecord = (obj) => obj != null && typeof obj === 'object' && !Array.isArray(obj);
  const validScenario = (obj) => isRecord(obj) && ['elite', 'chroma'].includes(obj.boss) &&
    [0, 1, 2, 3].includes(obj.tower);

  function parseScorerConfig(parsed) {
    if (!isRecord(parsed) || parsed.format || parsed.mons ||
        (parsed.weights === undefined && parsed.overrides === undefined)) return null;
    const weights = { ...weightsByActivity };
    if (parsed.weights !== undefined) {
      if (!isRecord(parsed.weights) || !Object.keys(parsed.weights).length) return null;
      for (const [scope, values] of Object.entries(parsed.weights)) {
        if (!ACTIVITIES.has(scope) || !scoring.validStatWeights(values)) return null;
        weights[scope] = values;
      }
    }
    if (parsed.overrides !== undefined) {
      if (!isRecord(parsed.overrides)) return null;
      for (const [cell, id] of Object.entries(parsed.overrides)) {
        const keys = cell.split('/');
        const [r, a, type, tier] = keys;
        if (keys.length !== 4 || !RARITIES.has(r) || !ACTIVITIES.has(a) ||
            !typeByKey.has(type) || !TIERS.includes(tier)) return null;
        const entry = pokemonById.get(id);
        if (id !== null && (!entry || entry.gemRarity !== r || !entry.slots.includes(typeByKey.get(type).id))) return null;
      }
    }
    if (parsed.scenario !== undefined && !validScenario(parsed.scenario)) return null;
    if (parsed.shinyMode !== undefined && !shinyModes.includes(parsed.shinyMode)) return null;
    return { weights, overrides: parsed.overrides ?? customBoardOverrides,
      scenario: parsed.scenario ?? scenario, shinyMode: parsed.shinyMode ?? shinyMode };
  }

  function loadStorage() {
    try {
      const rawSd = localStorage.getItem(SHINYDEX_STORAGE_KEY);
      if (rawSd) {
        const arr = JSON.parse(rawSd);
        if (Array.isArray(arr) && arr.length === 6) {
          shinyDexPct = arr.map((v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0))));
        }
      }
    } catch {}
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.weights) {
          for (const scope of ACTIVITIES.keys()) {
            if (scoring.validStatWeights(saved.weights[scope])) {
              weightsByActivity[scope] = saved.weights[scope];
            }
          }
        }
        if (validScenario(saved.scenario)) scenario = saved.scenario;
        if (isRecord(saved.overrides)) {
          customBoardOverrides = saved.overrides;
        }
        if (shinyModes.includes(saved.shinyMode)) {
          shinyMode = saved.shinyMode;
        }
      }
    } catch {}
    scoring.setScenario(scenario);
    scoring.setShinyConfig({ mode: shinyMode, shinyDexPct });
  }

  function scorerConfig() {
    return { weights: weightsByActivity, overrides: customBoardOverrides, scenario, shinyMode };
  }

  function commitScorer(patch) {
    const next = { ...scorerConfig(), ...patch };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      showToast('评分配置未保存，已保留原设置。请检查浏览器存储空间和权限');
      return false;
    }
    weightsByActivity = next.weights;
    customBoardOverrides = next.overrides;
    scenario = next.scenario;
    shinyMode = next.shinyMode;
    if (patch.scenario) scoring.setScenario(scenario);
    if (patch.shinyMode) scoring.setShinyConfig({ mode: shinyMode, shinyDexPct });
    return true;
  }

  // 输入时即时保存配置，合并连续重算。切换玩法或导入时一并处理尚未刷新的权重。
  const pendingScopes = new Set();
  let refreshTimer;
  function flushScoring() {
    clearTimeout(refreshTimer);
    if (!pendingScopes.size) return;
    const refreshBox = pendingScopes.has('underground');
    for (const scope of pendingScopes) recalculateScope(scope);
    pendingScopes.clear();
    renderScorer();
    renderDex();
    if (refreshBox) window.PCBox?.refreshOnWeightChange();
    if ($('pokemon-dialog')?.open && profileId != null) openProfile(profileId, profileZoneIndex);
  }

  function updateScoring(scopes, defer = false) {
    for (const scope of scopes) pendingScopes.add(scope);
    clearTimeout(refreshTimer);
    if (defer) refreshTimer = setTimeout(flushScoring, 160);
    else flushScoring();
  }

  function syncShinyDex(newPct) {
    if (Array.isArray(newPct) && newPct.length === 6) {
      shinyDexPct = newPct.map((v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0))));
    }
    scoring.setShinyConfig({ mode: shinyMode, shinyDexPct });
    for (const scope of ACTIVITIES.keys()) recalculateScope(scope);
    renderScorer();
    renderDex();
    const dlg = $('pokemon-dialog');
    if (dlg && dlg.open && profileId != null) openProfile(profileId, profileZoneIndex);
  }

  const computedScores = new Map();
  const sortedByActivity = new Map();
  const scoreReferences = new Map();
  let suggestedPlacements = [];
  let rankings = new Map();

  function recalculateScope(scope) {
    const res = scoring.buildWeightedRankings(
      scope, weightsByActivity[scope], pokemon, weightData, scoringTypes, RARITIES.keys(), excludeMegaInBoard
    );
    computedScores.set(scope, res.scores);
    sortedByActivity.set(scope, res.sorted);
    scoreReferences.set(scope, res.bestScore);
    suggestedPlacements = [...suggestedPlacements.filter((r) => r.activity !== scope), ...res.placements];
    rebuildRankingsMap();
  }

  function rebuildRankingsMap() {
    rankings = new Map();
    const cellMap = new Map();
    for (const p of suggestedPlacements) {
      cellMap.set(`${p.rarity}/${p.activity}/${p.type}/${p.tier}`, p.id);
    }
    for (const [cellKey, pokeId] of Object.entries(customBoardOverrides)) {
      if (excludeMegaInBoard && !cellKey.startsWith('supreme/') && pokemonById.get(pokeId)?.isMega) continue;
      if (pokeId === null) cellMap.delete(cellKey);
      else if (pokemonById.has(pokeId)) cellMap.set(cellKey, pokeId);
    }
    for (const [cellKey, pokeId] of cellMap.entries()) {
      const [r, a, type, tier] = cellKey.split('/');
      const boardKey = `${r}/${a}`;
      if (!rankings.has(boardKey)) rankings.set(boardKey, new Map());
      rankings.get(boardKey).set(`${type}/${tier}`, { id: pokeId, type, tier, rarity: r, activity: a });
    }
  }

  function ratingAverage(id) {
    const vals = [...ACTIVITIES.keys()].map((k) => computedScores.get(k)?.get(id)?.rating);
    if (vals.every(Number.isFinite)) return vals.reduce((s, v) => s + v, 0) / vals.length;
    return undefined;
  }

  // DOM 辅助
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null && text !== '') node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  let toastTimer;
  function showToast(msg) {
    clearTimeout(toastTimer);
    const t = $('toast');
    // 详情弹窗位于顶层，外部提示会被它挡住。
    const parent = $('pokemon-dialog')?.open ? $('pokemon-dialog') : document.body;
    if (t.parentNode !== parent) parent.append(t);
    t.textContent = msg;
    t.hidden = false;
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  // 可选自定义精灵图源（优先级：window.PC_SPRITE_BASE > ?sprites=... > localStorage > 原站 > PokeAPI > 属性色徽标）
  const SPRITE_BASE_STORAGE_KEY = 'pokecatch-zh-sprite-base';
  const DEFAULT_SPRITE_BASE = 'https://pokecatch-online.pages.dev/assets/pokemon';
  const POKEAPI_SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

  function normalizeSpriteBase(raw) {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (!trimmed) return '';
    if (/^(https?:\/\/|\/|\.\.?\/)/i.test(trimmed)) return trimmed;
    return '';
  }

  const CUSTOM_SPRITE_BASE = (() => {
    try {
      const fromGlobal = normalizeSpriteBase(window.PC_SPRITE_BASE);
      if (fromGlobal) return fromGlobal;
      const params = new URLSearchParams(window.location.search || '');
      if (params.has('sprites')) {
        const raw = (params.get('sprites') || '').trim();
        if (!raw || raw === 'default' || raw === 'reset') {
          try {
            localStorage.removeItem(SPRITE_BASE_STORAGE_KEY);
            return '';
          } catch { showToast('精灵图源未重置，请检查浏览器存储权限'); }
        }
        const normalized = normalizeSpriteBase(raw);
        if (normalized) {
          try {
            localStorage.setItem(SPRITE_BASE_STORAGE_KEY, normalized);
            return normalized;
          } catch { showToast('精灵图源未保存，请检查浏览器存储空间和权限'); }
        }
      }
      return normalizeSpriteBase(localStorage.getItem(SPRITE_BASE_STORAGE_KEY) || '');
    } catch (_) {
      return '';
    }
  })();

  // 精灵图（优先自定义/同源地址 -> 原站 -> PokeAPI，离线或加载失败优雅降级为高颜值属性徽标，绝无裂图）
  function createSprite(id, size = '') {
    const entry = pokemonById.get(id);
    const wrap = el('span', '', 'poke-sprite' + (size ? ' ' + size : ''));
    const primaryType = entry ? typeById.get(entry.slots[0]) : null;
    const secondaryType = entry && entry.slots[1] ? typeById.get(entry.slots[1]) : null;
    const bg = secondaryType
      ? `linear-gradient(135deg, ${primaryType.color}, ${secondaryType.color})`
      : (primaryType?.color || '#94a3b8');

    const showFallback = () => {
      wrap.replaceChildren();
      const fb = el('span', '', 'sprite-fallback');
      fb.style.background = bg;
      const shortName = entry ? entry.name.replace(/（.*）/, '').slice(0, 4) : '#' + id;
      fb.append(
        el('span', '#' + String(entry?.baseId ?? id).padStart(3, '0')),
        el('span', shortName)
      );
      wrap.append(fb);
    };

    const spriteFile = (entry?.spriteId ?? id) + '.png';
    const fallbackFile = (entry?.baseId ?? id) + '.png';
    const candidates = [];
    if (CUSTOM_SPRITE_BASE) candidates.push(CUSTOM_SPRITE_BASE + '/' + spriteFile);
    candidates.push(DEFAULT_SPRITE_BASE + '/' + spriteFile);
    candidates.push(POKEAPI_SPRITE_BASE + '/' + fallbackFile);
    const urls = [...new Set(candidates)];

    const img = document.createElement('img');
    let urlIdx = 0;
    img.src = urls[0];
    img.alt = entry?.name || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.onerror = () => {
      urlIdx += 1;
      if (urlIdx < urls.length) {
        img.src = urls[urlIdx];
      } else {
        showFallback();
      }
    };
    wrap.append(img);
    return wrap;
  }

  // 属性徽章 + 实时克制浮窗
  const tooltipEl = $('type-tooltip');
  let tooltipAnchor = null;
  let tooltipTimer = null;

  function hideTooltip() {
    clearTimeout(tooltipTimer);
    tooltipEl.hidden = true;
    tooltipAnchor?.removeAttribute('aria-describedby');
    tooltipAnchor = null;
  }

  function showTypeTooltip(anchor, type) {
    const chart = weightData?.chart;
    if (!chart) return;
    clearTimeout(tooltipTimer);
    if (tooltipAnchor !== anchor) tooltipAnchor?.removeAttribute('aria-describedby');
    tooltipAnchor = anchor;
    const container = anchor.closest('dialog') || document.body;
    if (tooltipEl.parentNode !== container) container.append(tooltipEl);
    anchor.setAttribute('aria-describedby','type-tooltip');
    tooltipEl.replaceChildren();
    const head = el('div', '', 'types-row');
    head.append(typeBadge(type, false), el('strong', ' 属性攻防克制表'));
    tooltipEl.append(head);

    const sections = [
      ['进攻端（使用此属性招式）', (other) => chart[type.key][other.key] ?? 1, [
        [2, '效果绝佳 ×2', 'var(--emerald)'],
        [0.5, '效果不好 ×0.5', 'var(--rose)'],
        [0, '毫无效果 ×0', 'var(--text-muted)'],
      ]],
      ['防御端（受到招式攻击）', (other) => chart[other.key][type.key] ?? 1, [
        [2, '弱点 ×2', 'var(--rose)'],
        [0.5, '抵抗 ×0.5', 'var(--emerald)'],
        [0, '免疫 ×0', 'var(--primary-text)'],
      ]],
    ];

    for (const [secTitle, fn, rows] of sections) {
      const sec = el('div', '', 'tooltip-sec');
      sec.append(el('strong', secTitle));
      for (const [factor, label, color] of rows) {
        const matches = TYPES.filter((o) => fn(o) === factor);
        if (!matches.length) continue;
        const row = el('div', '', 'tooltip-row');
        const lbl = el('span', label, 'lbl');
        lbl.style.color = color;
        const list = el('div', '', 'types-row');
        for (const m of matches) list.append(typeBadge(m, false));
        row.append(lbl, list);
        sec.append(row);
      }
      tooltipEl.append(sec);
    }

    tooltipEl.hidden = false;
    const rect = anchor.getBoundingClientRect();
    const tw = tooltipEl.offsetWidth;
    const th = tooltipEl.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.max(8, Math.min(rect.left, vw - tw - 8));
    const top = rect.bottom + 8 + th <= vh ? rect.bottom + 8 : Math.max(8, rect.top - th - 8);
    tooltipEl.style.left = left + 'px';
    tooltipEl.style.top = top + 'px';
  }

  function typeBadge(type, interactive = true) {
    const node = el(interactive ? 'button' : 'span', type.name, 'type-badge');
    node.style.setProperty('--type', type.color);
    if (interactive) {
      node.type = 'button';
      node.addEventListener('focus', () => showTypeTooltip(node, type));
      node.addEventListener('blur', () => { if (tooltipAnchor === node) hideTooltip(); });
      node.addEventListener('keydown', e => {
        if (e.key === 'Escape' && tooltipAnchor === node) { e.preventDefault(); e.stopPropagation(); hideTooltip(); }
      });
      node.addEventListener('mouseenter', () => showTypeTooltip(node, type));
      node.addEventListener('mouseleave', () => {
        tooltipTimer = setTimeout(hideTooltip, 160);
      });
      node.addEventListener('click', (e) => {
        e.stopPropagation();
        showTypeTooltip(node, type);
      });
    }
    return node;
  }

  tooltipEl.addEventListener('mouseenter', () => clearTimeout(tooltipTimer));
  tooltipEl.addEventListener('mouseleave', () => { tooltipTimer = setTimeout(hideTooltip, 150); });
  document.addEventListener('click', (e) => {
    if (tooltipAnchor && !tooltipAnchor.contains(e.target) && !tooltipEl.contains(e.target)) hideTooltip();
  });

  // Tab 切换
  // 隐藏页只登记一次初始化或刷新，打开时读取最新状态。数据和档案入口始终可用。
  const pendingTabs = new Map();
  function deferTab(id, task) {
    if (id === currentTab) return false;
    if (!pendingTabs.has(id)) pendingTabs.set(id, new Set());
    pendingTabs.get(id).add(task);
    return true;
  }

  function switchTab(tabId) {
    currentTab = tabId;
    hideTooltip();
    for (const btn of $('main-nav').querySelectorAll('.nav-tab')) {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    }
    for (const panel of document.querySelectorAll('.tab-panel')) {
      panel.classList.toggle('active', panel.id === tabId);
    }
    const pending = pendingTabs.get(tabId);
    if (pending) {
      for (const task of pending) {
        task();
        pending.delete(task);
      }
      pendingTabs.delete(tabId);
    }
    if (tabId === 'tab-tastes') refreshTasteCandidates();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== 板块 1：交互式宝石评分器 ====================
  function setupScorerNav() {
    const rNav = $('rarity-nav');
    for (const [key, [name, color]] of RARITIES) {
      const btn = el('button', key === 'supreme' ? '✨ 至尊宝石' : name + '宝石', 'btn compact');
      btn.type = 'button';
      btn.dataset.rarity = key;
      btn.style.setProperty('--scope', color);
      btn.onclick = () => {
        rarity = key;
        selectedForPlace = null;
        renderScorer();
      };
      rNav.append(btn);
    }
    const aNav = $('activity-nav');
    for (const [key, [name]] of ACTIVITIES) {
      const btn = el('button', name, 'btn compact');
      btn.type = 'button';
      btn.dataset.activity = key;
      btn.onclick = () => {
        activity = key;
        selectedForPlace = null;
        renderScorer();
      };
      aNav.append(btn);
    }

    // 权重输入框
    const wf = $('weight-fields');
    STAT_LABELS.forEach((label, idx) => {
      const wrap = el('label', label);
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '1000';
      input.step = '0.05';
      input.dataset.statIndex = idx;
      input.oninput = () => {
        const val = input.valueAsNumber;
        if (!Number.isFinite(val) || val < 0 || val > 1000) return;
        const row = weightsByActivity[activity].slice();
        row[idx] = val;
        if (!commitScorer({ weights: { ...weightsByActivity, [activity]: row } })) {
          input.value = String(weightsByActivity[activity][idx]);
          return;
        }
        updateScoring([activity], true);
      };
      input.onchange = flushScoring;
      input.onblur = renderWeightControls;
      wrap.append(input);
      wf.append(wrap);
    });

    $('weight-toggle').onclick = () => {
      const panel = $('weight-panel');
      panel.hidden = !panel.hidden;
      $('weight-toggle').setAttribute('aria-expanded', String(!panel.hidden));
    };

    $('reset-weights').onclick = () => {
      if (!commitScorer({ weights: { ...weightsByActivity, [activity]: [...scoring.defaultWeights[activity]] } })) return;
      updateScoring([activity]);
      showToast('已恢复当前玩法的默认种族值权重');
    };

    // 属性列显隐控制
    const colPanel = $('column-options');
    const showAllBtn = el('button', '全部显示', 'btn compact');
    showAllBtn.type = 'button';
    showAllBtn.onclick = () => {
      hiddenTypes.clear();
      for (const cb of colPanel.querySelectorAll('input')) cb.checked = true;
      renderBoard();
    };
    colPanel.append(showAllBtn);
    for (const type of TYPES) {
      const lbl = el('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = true;
      cb.value = type.key;
      cb.onchange = () => {
        if (!cb.checked && hiddenTypes.size === TYPES.length - 1) {
          cb.checked = true;
          showToast('至少保留一个属性列可见');
          return;
        }
        if (cb.checked) hiddenTypes.delete(type.key);
        else hiddenTypes.add(type.key);
        renderBoard();
      };
      lbl.append(cb, typeBadge(type, false));
      colPanel.append(lbl);
    }

    $('scroll-left').onclick = () => $('board-scroll').scrollBy({ left: -360, behavior: 'smooth' });
    $('scroll-right').onclick = () => $('board-scroll').scrollBy({ left: 360, behavior: 'smooth' });
    $('zone-rarity-filter').onchange = renderZoneAllocation;
    $('scorer-exclude-mega').onchange = (e) => {
      excludeMegaInBoard = e.target.checked;
      suggestedPlacements = [...sortedByActivity].flatMap(([scope, sorted]) =>
        scoring.boardPlacements(scope, sorted, scoringTypes, RARITIES.keys(), excludeMegaInBoard));
      rebuildRankingsMap();
      selectedForPlace = null;
      renderScorer();
    };
    for (const scope of ['boss', 'tower']) {
      const select = $('scorer-' + scope + '-mode');
      select.onchange = () => {
        const next = { ...scenario, [scope]: scope === 'tower' ? Number(select.value) : select.value };
        if (!commitScorer({ scenario: next })) {
          select.value = String(scenario[scope]);
          return;
        }
        updateScoring([scope]);
      };
    }
    const shinySelect = $('scorer-shiny-mode');
    if (shinySelect) {
      shinySelect.value = shinyMode;
      shinySelect.onchange = (e) => {
        if (!commitScorer({ shinyMode: e.target.value })) {
          shinySelect.value = shinyMode;
          return;
        }
        for (const scope of ACTIVITIES.keys()) recalculateScope(scope);
        renderScorer();
        renderDex();
        const modeLabels = {
          shinydex: '按地区异色图鉴加成（与宝可梦电脑联动）',
          flat20: '全员满闪（统一 +20%）',
          flat10: '统一闪光（+10%）',
          none: '无闪光（基础种族值）',
        };
        showToast(`评分器闪光加成已切换为：${modeLabels[shinyMode] || shinyMode}`);
      };
    }

    $('btn-reset-custom').onclick = () => {
      const weights = {
        boss: [...scoring.defaultWeights.boss],
        underground: [...scoring.defaultWeights.underground],
        tower: [...scoring.defaultWeights.tower],
      };
      if (!commitScorer({ overrides: {}, weights })) return;
      updateScoring(ACTIVITIES.keys());
      showToast('已全部恢复为系统推荐梯队与默认权重');
    };

    // 导入/导出
    $('btn-export-custom').onclick = () => {
      $('io-title').textContent = '导出本地自定义梯队与权重配置';
      $('io-desc').textContent = '复制以下 JSON 即可备份或分享给其他离线用户：';
      $('io-textarea').value = JSON.stringify(scorerConfig(), null, 2);
      $('io-action-btn').textContent = '📋 复制到剪贴板';
      $('io-action-btn').onclick = async () => {
        try {
          await navigator.clipboard.writeText($('io-textarea').value);
          showToast('配置已复制到剪贴板');
        } catch {
          $('io-textarea').select();
          showToast('请按 Ctrl+C 复制选中内容');
        }
      };
      $('io-dialog').showModal();
    };

    $('btn-import-custom').onclick = () => {
      $('io-title').textContent = '导入自定义配置 JSON';
      $('io-desc').textContent = '粘贴之前导出的 JSON 配置并点击导入：';
      $('io-textarea').value = '';
      $('io-action-btn').textContent = '✅ 确认导入';
      $('io-action-btn').onclick = () => {
        let config;
        try {
          config = parseScorerConfig(JSON.parse($('io-textarea').value));
        } catch {}
        if (!config) {
          $('io-desc').textContent = '配置无效。请使用评分器导出的 JSON，检查权重和自定义格子。原配置未变更。';
          return;
        }
        if (!commitScorer(config)) {
          $('io-desc').textContent = '本地存储写入失败，原配置未变更。';
          return;
        }
        updateScoring(ACTIVITIES.keys());
        $('io-dialog').close();
        showToast('配置导入成功');
      };
      $('io-dialog').showModal();
    };
  }

  function canPlace(pokeId, typeKey) {
    const entry = pokemonById.get(pokeId);
    return Boolean(entry && !(excludeMegaInBoard && rarity !== 'supreme' && entry.isMega) && entry.gemRarity === rarity && entry.slots.includes(typeByKey.get(typeKey)?.id));
  }

  function placePokemon(pokeId, typeKey, tier) {
    const entry = pokemonById.get(pokeId);
    if (!canPlace(pokeId, typeKey)) {
      showToast(`${entry?.name || '该宝可梦'} 无法放入「${RARITIES.get(rarity)[0]} · ${typeByKey.get(typeKey).name}」格子`);
      return;
    }
    const overrides = { ...customBoardOverrides };
    // 清除同列旧位置避免重复
    for (const t of TIERS) {
      const k = `${rarity}/${activity}/${typeKey}/${t}`;
      const cur = rankings.get(`${rarity}/${activity}`)?.get(`${typeKey}/${t}`);
      if (cur && cur.id === pokeId && t !== tier) {
        overrides[k] = null;
      }
    }
    overrides[`${rarity}/${activity}/${typeKey}/${tier}`] = pokeId;
    if (!commitScorer({ overrides })) return;
    rebuildRankingsMap();
    selectedForPlace = null;
    renderScorer();
    showToast(`已将 ${entry.name} 放入 ${typeByKey.get(typeKey).name} ${tier} 档`);
  }

  function renderWeightControls() {
    $('weight-heading').textContent = `种族值权重设置 · ${ACTIVITIES.get(activity)[0]}`;
    for (const input of $('weight-fields').querySelectorAll('input')) {
      const idx = Number(input.dataset.statIndex);
      const ignored = activity === 'boss' && idx === 5;
      if (input !== document.activeElement || ignored) input.value = ignored ? 0 : weightsByActivity[activity][idx];
      input.disabled = ignored;
    }
  }

  function renderSelectionBar() {
    const bar = $('selection-bar');
    bar.replaceChildren();
    bar.hidden = !selectedForPlace;
    if (!selectedForPlace) return;
    const entry = pokemonById.get(selectedForPlace);
    bar.append(
      createSprite(entry.id, 'sm'),
      el('strong', `正在放置：${entry.name}`),
      el('span', '请点击下方高亮兼容格子，或快捷定位至属性列：')
    );
    for (const slot of entry.slots) {
      const type = typeById.get(slot);
      const btn = el('button', type.name, 'btn compact');
      btn.type = 'button';
      btn.onclick = () => {
        hiddenTypes.delete(type.key);
        renderBoard();
        const th = $('board').querySelector(`thead th[data-type="${type.key}"]`);
        th?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      };
      bar.append(btn);
    }
    const cancel = el('button', '取消放置', 'btn compact');
    cancel.type = 'button';
    cancel.onclick = () => { selectedForPlace = null; renderScorer(); };
    bar.append(cancel);
  }

  function renderBoard() {
    const cols = TYPES.filter((t) => !hiddenTypes.has(t.key));
    const boardCells = rankings.get(`${rarity}/${activity}`) || new Map();

    const thead = document.createElement('thead');
    const hRow = document.createElement('tr');
    const corner = el('th', '梯队', 'corner');
    hRow.append(corner);
    for (const type of cols) {
      const th = document.createElement('th');
      th.dataset.type = type.key;
      const btn = el('button', '', 'col-head-btn');
      btn.type = 'button';
      const dot = el('span', '', 'gem-dot');
      dot.style.setProperty('--type', type.color);
      dot.style.setProperty('--type2', type.color2 || type.color);
      btn.append(dot, el('span', type.name));
      btn.addEventListener('mouseenter', () => showTypeTooltip(btn, type));
      btn.addEventListener('mouseleave', () => { tooltipTimer = setTimeout(hideTooltip, 160); });
      btn.addEventListener('click', (e) => { e.stopPropagation(); showTypeTooltip(btn, type); });
      th.append(btn);
      hRow.append(th);
    }
    thead.append(hRow);

    const tbody = document.createElement('tbody');
    for (const tier of TIERS) {
      const tr = document.createElement('tr');
      const rTh = el('th', tier, 'rank');
      rTh.dataset.tier = tier;
      tr.append(rTh);
      for (const type of cols) {
        const td = el('td', '', 'cell');
        td.dataset.type = type.key;
        const isTarget = Boolean(selectedForPlace && canPlace(selectedForPlace, type.key));
        if (isTarget) td.classList.add('target');

        const placement = boardCells.get(`${type.key}/${tier}`);
        if (placement) {
          const entry = pokemonById.get(placement.id);
          const scoreObj = computedScores.get(activity)?.get(entry.id);
          const btn = el('button', '', 'ranked-btn');
          btn.type = 'button';
          btn.title = `${entry.name} (${entry.en}) · 评分 ${scoreObj ? num2.format(scoreObj.rating) : '—'}`;
          btn.append(
            createSprite(entry.id, 'sm'),
            el('span', entry.name, 'ranked-name'),
            el('span', scoreObj ? num2.format(scoreObj.rating) : '—', 'ranked-score')
          );
          btn.draggable = true;
          btn.ondragstart = (e) => {
            draggedId = entry.id;
            e.dataTransfer.setData('text/plain', String(entry.id));
            for (const c of $('board').querySelectorAll('.cell')) {
              if (canPlace(entry.id, c.dataset.type)) c.classList.add('target');
            }
          };
          btn.ondragend = () => {
            draggedId = null;
            for (const c of $('board').querySelectorAll('.cell')) {
              c.classList.remove('over');
              c.classList.toggle('target', Boolean(selectedForPlace && canPlace(selectedForPlace, c.dataset.type)));
            }
          };
          btn.onclick = (e) => {
            e.stopPropagation();
            if (isTarget) placePokemon(selectedForPlace, type.key, tier);
            else openProfile(entry.id);
          };
          td.append(btn);
        } else {
          const slotBtn = el('button', isTarget ? '+' : '·', 'slot-btn');
          slotBtn.type = 'button';
          slotBtn.disabled = !isTarget;
          slotBtn.onclick = () => { if (isTarget) placePokemon(selectedForPlace, type.key, tier); };
          td.append(slotBtn);
        }

        if (isTarget) td.onclick = () => placePokemon(selectedForPlace, type.key, tier);
        td.ondragover = (e) => {
          if (draggedId && canPlace(draggedId, type.key)) {
            e.preventDefault();
            td.classList.add('over');
          }
        };
        td.ondragleave = () => td.classList.remove('over');
        td.ondrop = (e) => {
          e.preventDefault();
          td.classList.remove('over');
          const id = draggedId;
          draggedId = null;
          if (id && canPlace(id, type.key)) placePokemon(id, type.key, tier);
        };
        tr.append(td);
      }
      tbody.append(tr);
    }
    $('board').replaceChildren(thead, tbody);
  }

  function renderZoneAllocation() {
    const sec = $('zone-alloc-section');
    const scores = computedScores.get('underground');
    sec.hidden = activity !== 'underground' || !scores;
    if (sec.hidden) return;
    const activeOnly = $('zone-rarity-filter').value === 'active';
    const eligible = pokemon.filter((p) => p.finalEvolution && scores.has(p.id) && (!activeOnly || p.gemRarity === rarity));
    const teams = scoring.allocateUndergroundTeams(eligible, scores);
    const total = teams.flat().reduce((sum, item) => sum + item.zone.rating, 0);
    const totalSlots = scoring.undergroundZones.length * scoring.undergroundCandidatesPerZone;
    $('zone-plan-score').textContent = `12 主题候选总评分：${num2.format(total)}（已分配 ${teams.flat().length} / ${totalSlots} 个位置，跨形态无物种重复）`;

    const grid = $('zone-alloc-grid');
    grid.replaceChildren();
    scoring.undergroundZones.forEach((zoneTypes, idx) => {
      const meta = scoring.undergroundZoneNames[idx];
      const card = el('div', '', 'zone-alloc-card');
      const head = el('div', '', 'zone-alloc-title');
      head.append(el('strong', `${meta.icon} ${meta.zh} (${meta.en})`));
      const tRow = el('div', '', 'types-row');
      for (const tk of zoneTypes) tRow.append(typeBadge(typeByKey.get(tk)));
      head.append(tRow);

      const ol = el('ol', '', 'zone-alloc-list');
      teams[idx].forEach(({ entry, zone }, rank) => {
        const li = document.createElement('li');
        const btn = el('button', '', 'zone-pick-btn');
        btn.type = 'button';
        btn.append(
          el('span', String(rank + 1), 'zone-pick-rank'),
          createSprite(entry.id, 'sm'),
          el('span', entry.name, 'zone-pick-name'),
          el('span', num2.format(zone.rating), 'zone-pick-score')
        );
        btn.onclick = () => openProfile(entry.id, idx);
        li.append(btn);
        ol.append(li);
      });
      card.append(head, ol);
      grid.append(card);
    });
  }

  function renderScorer() {
    if (deferTab('tab-scorer', renderScorer)) return;
    for (const btn of $('rarity-nav').querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.rarity === rarity));
    }
    for (const btn of $('activity-nav').querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.activity === activity));
    }
    $('scorer-shiny-mode').value = shinyMode;
    for (const scope of ['boss', 'tower']) {
      const select = $('scorer-' + scope + '-mode');
      select.hidden = activity !== scope;
      select.value = String(scenario[scope]);
    }
    const currencyTitle = rarity === 'supreme' ? '✨ 至尊宝石梯度表（8 传说超级 + 18 阿尔宙斯 · 全 18 属性）' : `${RARITIES.get(rarity)[0]}宝石梯度表`;
    $('board-title').textContent = `${currencyTitle} · ${ACTIVITIES.get(activity)[0]}`;
    $('board-subtitle').textContent = rarity === 'supreme'
      ? 'v0.6.401 新规：全部 18 形态阿尔宙斯已升格至尊稀有度（与 8 只传说超级共 26 形态）。其中超/斗/龙/飞/水/地/火/岩/妖 9 种属性可开至尊晶洞获取，其余 9 种属性目前仅由阿尔宙斯精英团战（6 周轮换）掉落。'
      : '点击任意宝可梦查看详细数据与招式；点击属性表头可查看攻防克制表。分数以当前玩法全图鉴最高分为 100，筛选仅改变榜单。';
    renderWeightControls();
    renderSelectionBar();
    renderBoard();
    renderZoneAllocation();
  }

  // ==================== 板块 2：传说宝石榜 ====================
  function initLegendaryTab() {
    const data = guides.legendaryTiers;
    $('leg-ver').textContent = `${data.version} · ${data.date}`;
    $('leg-summary').textContent = data.summary;
    $('leg-footnote').textContent = data.footnote;

    const ch = $('leg-changes');
    for (const c of data.changes) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', c.title), el('span', c.text));
      ch.append(box);
    }

    const sel = $('leg-type-filter');
    for (const t of TYPES) sel.add(new Option(t.name, String(t.id)));

    $('leg-search').oninput = renderLegendaryTiers;
    $('leg-type-filter').onchange = renderLegendaryTiers;
    $('leg-tier-filter').onchange = renderLegendaryTiers;

    // 传说榜 / 阿尔宙斯世界 Boss / 基格尔德细胞 子页签切换
    for (const btn of document.querySelectorAll('[data-leg-sub]')) {
      btn.onclick = () => {
        const sub = btn.dataset.legSub;
        for (const b of document.querySelectorAll('[data-leg-sub]')) b.classList.toggle('active', b === btn);
        $('leg-sub-tiers').hidden = sub !== 'tiers';
        $('leg-sub-arceus').hidden = sub !== 'arceus';
        $('leg-sub-zygarde').hidden = sub !== 'zygarde';
      };
    }

    renderLegendaryTiers();
    window.PCRaids.init({ $, el, pokemonById, createSprite, openProfile });
    initZygardeSubTab();
  }

  function initZygardeSubTab() {
    const data = guides.zygardeCellsGuide;
    if (!data) return;
    $('zyg-ver').textContent = data.version;
    $('zyg-history').textContent = '卡洛斯路线历史样本 · ' + data.sampleVersion;
    $('zyg-sub').textContent = data.subtitle;
    const wins = $('zyg-wins'), minutes = $('zyg-minutes'), held = $('zyg-held');
    const eligible = $('zyg-eligible');
    const fmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 });
    const show = n => n > 0 && n < 0.001 ? '不足 0.001' : fmt.format(n);
    function estimate() {
      const count = held.valueAsNumber;
      if (!Number.isInteger(count) || count < 0 || count > data.need) return '已有细胞请填 0–100 的整数。';
      if (count === data.need) return '已集齐 100 个细胞，停止掉落。';
      if (!eligible.checked) return '尚未满足持有条件，每小时掉落 0 个。';
      const remaining = (data.need - count) / data.rate;
      const goal = '还需 ' + (data.need - count) + ' 个，平均需要 ' + fmt.format(remaining) + ' 场有效胜利。';
      if (wins.value === '') return goal + ' 填写有效胜场后可估算耗时。';
      const n = wins.valueAsNumber, time = minutes.valueAsNumber;
      if (!Number.isSafeInteger(n) || n < 0 || !Number.isFinite(time) || time < 0.01 || time > Number.MAX_SAFE_INTEGER) {
        return '请检查数值范围。胜场请填非负整数，实际分钟至少为 0.01。';
      }
      if (!n) return goal + ' 当前没有有效胜场，无法估算耗时。';
      const speed = n * 60 / time;
      return goal + ' 每小时约 ' + show(speed) + ' 场，未满时平均每小时 ' +
        show(speed * data.rate) + ' 个。按此速度，预计还需 ' + show(remaining / speed) + ' 小时。';
    }
    const update = () => { $('zyg-howlong').textContent = estimate(); };
    for (const input of [wins, minutes, held]) input.oninput = update;
    eligible.onchange = update;
    update();
    $('zyg-footnote').textContent = data.footnote;

    const rWrap = $('zyg-rules');
    for (const r of data.rules) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', `${r.icon} ${r.title}`), el('span', r.text));
      rWrap.append(box);
    }

    const pWrap = $('zyg-places');
    for (const pl of data.places) {
      const row = el('div', '', 'zyg-place-row' + (pl.top ? ' top' : ''));
      const left = el('div', '', 'zyg-place-main');
      left.append(
        el('div', `${pl.name}（${pl.en}）`, 'ms-stone-name'),
        el('div', pl.routes, 'ms-stone-sub')
      );
      const stats = el('div', '', 'zyg-place-stats');
      stats.append(
        el('span', pl.wilds, 'metric-badge'),
        el('span', pl.perHr, 'metric-badge win-badge'),
        el('span', `满 100 个 ${pl.hrs100}`, 'metric-badge')
      );
      row.append(el('span', String(pl.rank), 'zyg-rank'), left, stats);
      pWrap.append(row);
    }

    const tWrap = $('zyg-tips');
    for (const tip of data.tips) {
      const box = el('div', '', 'change-item' + (tip.warn ? ' warn-card' : ''));
      box.append(el('strong', `${tip.icon} ${tip.title}`), el('span', tip.text));
      tWrap.append(box);
    }
  }

  function initMegaTab() {
    window.PCRaids.init({ $, el, pokemonById, createSprite, openProfile }, 'mega');
    const data = guides.megaTop20;
    if (!data) return;
    $('mega-ver').textContent = `${data.version} · ${data.date}`;
    $('mega-summary').textContent = data.summary;
    $('mega-footnote').textContent = data.footnote;

    const rulesWrap = $('mega-rules');
    for (const r of data.rules) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', r.title), el('span', r.text));
      rulesWrap.append(box);
    }

    const renderModeTop5 = (containerId, list, accent) => {
      const wrap = $(containerId);
      for (const item of list || []) {
        const p = pokemonById.get(item.id);
        if (!p) continue;
        const box = el('button', '', 'invest-card' + (item.rank <= 3 ? ' top3' : ''));
        box.type = 'button';
        box.style.setProperty('--accent', accent);
        box.onclick = () => openProfile(p.id);
        const tRow = el('div', '', 'types-row');
        for (const s of p.slots) tRow.append(typeBadge(typeById.get(s), false));
        box.append(
          el('span', '#' + item.rank, 'rank-corner'),
          createSprite(p.id, 'sm'),
          el('div', p.name + (item.takesLeg ? ' ★' : ''), 'poke-card-name'),
          tRow
        );
        if (item.takesLeg) {
          const noteEl = el('div', '★ 传说超级（占传说位）', 'invest-note');
          noteEl.style.color = 'var(--gold)';
          noteEl.style.fontWeight = '700';
          box.append(noteEl);
        }
        wrap.append(box);
      }
    };
    renderModeTop5('mega-ug-top5', data.bestUnderground, '#f59e0b');
    renderModeTop5('mega-el-top5', data.bestElite, '#38bdf8');
    renderModeTop5('mega-cx-top5', data.bestChroma, '#bc70b3');

    const tiersWrap = $('mega-tiers-container');
    for (const group of data.tiers || []) {
      const row = el('div', '', 'tier-row');
      const left = el('div', '', 'tier-badge-col');
      left.style.background = group.color;
      left.append(el('div', group.tier, 'tier-letter'), el('div', group.label, 'tier-sub'));

      const grid = el('div', '', 'tier-cards');
      for (const item of group.items) {
        const p = pokemonById.get(item.id);
        if (!p) continue;
        const card = el('button', '', 'poke-tier-card');
        card.type = 'button';
        card.style.position = 'relative';
        card.onclick = () => openProfile(p.id);

        const tRow = el('div', '', 'types-row');
        for (const s of p.slots) tRow.append(typeBadge(typeById.get(s), false));
        const rMeta = RARITIES.get(p.gemRarity);
        if (rMeta) {
          const rTag = el('span', rMeta[0], 'rarity-tag');
          rTag.style.color = rMeta[1];
          tRow.append(rTag);
        }

        card.append(
          el('span', '#' + item.rank, 'rank-corner'),
          createSprite(p.id),
          el('div', p.name + (item.takesLeg ? ' ★' : ''), 'poke-card-name'),
          el('div', p.en, 'poke-card-en'),
          tRow
        );
        if (item.note) {
          const noteEl = el('div', item.note, 'invest-note');
          if (item.takesLeg) {
            noteEl.style.color = 'var(--rose)';
            noteEl.style.fontWeight = '700';
          }
          card.append(noteEl);
        }
        grid.append(card);
      }
      row.append(left, grid);
      tiersWrap.append(row);
    }

    const nextRow = $('mega-next');
    nextRow.append(el('strong', '单模式顶尖（未入综合 Top 20）：'));
    for (const it of data.nextUp) {
      const p = pokemonById.get(it.id);
      if (!p) continue;
      const b = el('button', `${p.name} · ${it.label || ''}`, 'btn compact');
      b.type = 'button';
      b.onclick = () => openProfile(p.id);
      nextRow.append(b);
    }

    // 超级 Top 20 / 异色传说超级团战榜 / 超级石获取指南 / 超级团体战概率 子页签切换
    for (const btn of document.querySelectorAll('[data-mega-sub]')) {
      btn.onclick = () => {
        const sub = btn.dataset.megaSub;
        for (const b of document.querySelectorAll('[data-mega-sub]')) b.classList.toggle('active', b === btn);
        $('mega-sub-top20').hidden = sub !== 'top20';
        $('mega-sub-shinyRaids').hidden = sub !== 'shinyRaids';
        $('mega-sub-stones').hidden = sub !== 'stones';
        $('mega-sub-raids').hidden = sub !== 'raids';
      };
    }

    initShinyLegMegaSubTab();
    initMegaStonesSubTab();
    initMegaRaidsSubTab();
  }

  function initShinyLegMegaSubTab() {
    const data = guides.shinyLegendaryMegaRaids;
    if (!data) return;
    $('slm-ver').textContent = `${data.version} · ${data.date}`;
    $('slm-sub').textContent = data.subtitle;
    $('slm-method').textContent = data.method;
    $('slm-footnote').textContent = data.footnote;

    const bossWrap = $('slm-bosses');
    bossWrap.replaceChildren();
    for (const id of data.bosses || []) {
      const p = pokemonById.get(id);
      if (!p) continue;
      const chip = el('button', '', 'slm-boss-chip');
      chip.type = 'button';
      chip.title = `点击查看 ${p.name} 档案`;
      chip.onclick = () => openProfile(id);
      chip.append(createSprite(id, 'xs'), el('span', p.name));
      bossWrap.append(chip);
    }

    let slmCat = 'all';
    const renderSections = () => {
      const q = $('slm-search').value.trim().toLowerCase();
      const wrap = $('slm-sections');
      wrap.replaceChildren();
      let shown = 0;

      for (const sec of data.sections || []) {
        if (slmCat !== 'all' && sec.key !== slmCat) continue;
        const secEl = el('div', '', 'slm-sec');
        let secMatches = 0;

        for (const t of sec.tiers) {
          const matched = t.items.filter((it) => {
            const p = pokemonById.get(it.id);
            if (!p) return false;
            if (!q) return true;
            return p.search.includes(q);
          });
          if (!matched.length) continue;
          secMatches += matched.length;
          shown += matched.length;

          const row = el('div', '', 'slm-tier-row');
          const badge = el('div', '', 'slm-tier-badge');
          badge.style.setProperty('--tier-color', t.color);
          badge.append(el('strong', t.tier), el('span', t.label));

          const grid = el('div', '', 'slm-cards-grid');
          for (const it of matched) {
            const p = pokemonById.get(it.id);
            const card = el('button', '', 'slm-card');
            card.type = 'button';
            card.title = `${p.name} (${p.en}) · 最佳对位分 ${it.score}`;
            card.onclick = () => openProfile(p.id);
            if (it.leg) card.append(el('span', '传说', 'slm-leg-tag'));
            card.append(
              createSprite(p.id, 'sm'),
              el('div', p.name, 'slm-card-name'),
              el('div', String(it.score), 'slm-score')
            );
            grid.append(card);
          }
          row.append(badge, grid);
          secEl.append(row);
        }

        if (secMatches > 0) {
          const head = el('div', '', 'slm-sec-head');
          head.append(el('h3', sec.title), el('span', sec.subtitle, 'section-sub'));
          secEl.prepend(head);
          wrap.append(secEl);
        }
      }

      if (!shown) {
        wrap.append(el('p', '未找到匹配的参战宝可梦，请尝试更换搜索词或切换分组。', 'section-sub'));
      }
    };

    $('slm-search').oninput = renderSections;
    for (const btn of document.querySelectorAll('[data-slm-cat]')) {
      btn.onclick = () => {
        slmCat = btn.dataset.slmCat;
        for (const b of document.querySelectorAll('[data-slm-cat]')) b.classList.toggle('active', b === btn);
        renderSections();
      };
    }
    renderSections();
  }

  function initMegaRaidsSubTab() {
    const data = guides.megaRaidsGuide;
    if (!data) return;
    $('mr-ver').textContent = `${data.version} · ${data.date}`;
    $('mr-sub').textContent = data.subtitle;
    $('mr-odds-summary').textContent = data.oddsSummary;
    $('mr-lucario-note').textContent = data.lucarioException;
    $('mr-footnote').textContent = data.footnote;

    const rWrap = $('mr-rules');
    for (const r of data.rules) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', `${r.icon} ${r.title}`), el('span', r.text));
      rWrap.append(box);
    }

    const db = data.dropBreakdown;
    $('mr-drop-flow').innerHTML = `
      <div class="mr-drop-box">
        <div class="goal-want">第一步 · 胜场判定（含保底）</div>
        <div class="mr-drop-big">${db.totalRate}</div>
        <div class="section-sub">${db.totalSub || '每次击败 Lv.100 团体战 Boss 有 3% 掉石（战败无掉落）'}</div>
      </div>
      <div class="mr-drop-box normal">
        <div class="goal-want">普通超级（90% 场次 · 平均出货）</div>
        <div class="mr-drop-big" style="color:var(--emerald);">${db.normalRate}</div>
        <div class="section-sub">${db.normalOneIn}</div>
      </div>
      <div class="mr-drop-box shiny">
        <div class="goal-want">✨ 异色超级（10% → 拿普通石后 100%）</div>
        <div class="mr-drop-big" style="color:var(--gold);">${db.shinyRate}</div>
        <div class="section-sub">${db.shinyOneIn}</div>
      </div>`;

    const dnWrap = $('mr-drop-notes');
    for (const note of db.notes) {
      const box = el('div', '', 'change-item');
      box.append(el('span', note));
      dnWrap.append(box);
    }

    $('mr-odds-table').innerHTML = `
      <thead>
        <tr>
          <th>累计胜场</th>
          <th class="bar-cell">普通石（对普通超级胜场）</th>
          <th>普通石</th>
          <th class="bar-cell">✨ 异色石（对异色超级胜场）</th>
          <th>异色石</th>
        </tr>
      </thead>
      <tbody>${data.oddsTable.map((r) => `
        <tr>
          <td><strong>${r.wins}</strong></td>
          <td class="bar-cell"><div class="bar-bg"><div class="bar-seg" style="width:${r.normal}%;background:#34d399;"></div></div></td>
          <td class="win-val">${r.normalLabel}</td>
          <td class="bar-cell"><div class="bar-bg"><div class="bar-seg" style="width:${r.shiny}%;background:#fbbf24;"></div></div></td>
          <td style="color:var(--gold);font-weight:800;">${r.shinyLabel}</td>
        </tr>`).join('')}
      </tbody>`;

    const listWrap = $('mr-raids-list');
    for (const raid of (guides.megaStoneFinder?.raids || [])) {
      const p = pokemonById.get(raid.id);
      if (!p) continue;
      const card = el('button', '', 'ms-item clickable' + (raid.alwaysShiny ? ' shiny-hl' : ''));
      card.type = 'button';
      card.onclick = () => openProfile(raid.id);
      const left = el('div', '', 'ms-item-left');
      const titles = el('div');
      titles.append(
        el('div', raid.stoneZh, 'ms-stone-name'),
        el('div', `${p.name} · ${raid.stoneEn}`, 'ms-stone-sub')
      );
      left.append(createSprite(raid.id, 'sm'), titles);
      const body = el('div', raid.place, 'ms-item-desc');
      const right = el('div', '', 'ms-item-meta');
      right.append(el('span', raid.cond, 'ms-cond'), el('span', raid.rate, 'ms-rate' + (raid.alwaysShiny ? ' gold' : '')));
      card.append(left, body, right);
      listWrap.append(card);
    }
  }

  function initMegaStonesSubTab() {
    const data = guides.megaStoneFinder;
    if (!data) return;
    $('ms-ver').textContent = `${data.version} · ${data.date}`;
    $('ms-legendary-note').textContent = data.legendaryRaidNote;
    $('ms-footnote').textContent = data.footnote;

    const rulesWrap = $('ms-rules');
    for (const r of data.rules) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', `${r.icon} ${r.title}`), el('span', r.text));
      rulesWrap.append(box);
    }

    $('ms-search').oninput = renderMegaStonesSections;
    for (const btn of document.querySelectorAll('[data-ms-cat]')) {
      btn.onclick = () => {
        msCat = btn.dataset.msCat;
        for (const b of document.querySelectorAll('[data-ms-cat]')) b.classList.toggle('active', b === btn);
        renderMegaStonesSections();
      };
    }

    // A-Z 全 42 种速查索引
    const azGrid = $('ms-az-grid');
    for (const item of data.azIndex) {
      const p = pokemonById.get(item.id);
      if (!p) continue;
      const btn = el('button', '', 'ms-az-card');
      btn.type = 'button';
      btn.title = `${item.zh} (${item.en}) · ${p.name}`;
      btn.onclick = () => openProfile(p.id);
      const txt = el('div', '', 'ms-az-text');
      txt.append(el('strong', item.zh), el('span', item.en));
      const tags = el('span', item.tags.join(' '), 'ms-az-tags');
      btn.append(createSprite(p.id, 'sm'), txt, tags);
      azGrid.append(btn);
    }

    renderMegaStonesSections();
  }

  function renderMegaStonesSections() {
    const data = guides.megaStoneFinder;
    if (!data) return;
    const q = $('ms-search').value.trim().toLowerCase();
    const wrap = $('ms-sections');
    wrap.replaceChildren();

    const matchQuery = (texts, ids) => {
      if (!q) return true;
      const hay = [
        ...texts,
        ...ids.map((id) => pokemonById.get(id)?.search || ''),
      ].join(' ').toLowerCase();
      return hay.includes(q);
    };

    let matchedTotal = 0;

    const addGroup = (key, title, sub, rowsElList) => {
      if (!rowsElList.length) return;
      matchedTotal += rowsElList.length;
      const sec = el('div', '', 'ms-group');
      const head = el('div', '', 'ms-group-head');
      head.append(el('h3', title), el('span', sub, 'section-sub'));
      const grid = el('div', '', 'ms-list' + (key === 'story' ? ' single-col' : ''));
      for (const r of rowsElList) grid.append(r);
      sec.append(head, grid);
      wrap.append(sec);
    };

    if (msCat === 'all' || msCat === 'story') {
      const nodes = [];
      for (const st of data.story) {
        if (!matchQuery([st.stoneZh, st.stoneEn, st.chapter, st.detail], st.ids)) continue;
        const card = el('div', '', 'ms-item');
        const left = el('div', '', 'ms-item-left');
        const sprites = el('div', '', 'ms-sprites-row');
        for (const id of st.ids) {
          const spBtn = el('button', '', 'ms-sprite-btn');
          spBtn.type = 'button';
          spBtn.title = pokemonById.get(id)?.name || '';
          spBtn.onclick = () => openProfile(id);
          spBtn.append(createSprite(id, 'sm'));
          sprites.append(spBtn);
        }
        const titles = el('div');
        titles.append(
          el('div', `${st.stoneZh} (${st.stoneEn})`, 'ms-stone-name'),
          el('div', st.chapter, 'ms-stone-sub')
        );
        left.append(sprites, titles);
        const body = el('div', st.detail, 'ms-item-desc');
        const right = el('div', '', 'ms-item-meta');
        right.append(el('span', '🎁 主线必得', 'metric-badge'));
        card.append(left, body, right);
        nodes.push(card);
      }
      addGroup('story', '🎁 卡洛斯主线剧情（各获得一次）', '通关流程中赠送的普通超级石，后续途径也可再次获取（含异色）', nodes);
    }

    if (msCat === 'all' || msCat === 'wild') {
      const nodes = [];
      for (const w of data.wildDrops) {
        const p = pokemonById.get(w.id);
        if (!matchQuery([w.stoneZh, w.stoneEn, w.family, w.place, w.cond, w.rate], [w.id])) continue;
        const card = el('button', '', 'ms-item clickable');
        card.type = 'button';
        card.onclick = () => openProfile(w.id);
        const left = el('div', '', 'ms-item-left');
        const titles = el('div');
        titles.append(
          el('div', w.stoneZh, 'ms-stone-name'),
          el('div', `${p?.name || ''} · ${w.stoneEn}`, 'ms-stone-sub')
        );
        left.append(createSprite(w.id, 'sm'), titles);
        const body = el('div', '', 'ms-item-desc');
        body.append(el('strong', w.family), el('div', `地点：${w.place}`, 'section-sub'));
        const right = el('div', '', 'ms-item-meta');
        right.append(el('span', w.cond, 'ms-cond'), el('span', w.rate, 'ms-rate'));
        card.append(left, body, right);
        nodes.push(card);
      }
      addGroup('wild', '🌿 野生掉落（剧情章节内击败或捕获对应家族）', '不含区域/活动/对战塔/游走传说 · 需先通关卡洛斯联盟 · v0.6.252 新增保底：1%/1.5%/3% 分别连 100/75/50 次未出后每场 +0.5%', nodes);
    }

    if (msCat === 'all' || msCat === 'raid') {
      const nodes = [];
      for (const r of data.raids) {
        const p = pokemonById.get(r.id);
        if (!matchQuery([r.stoneZh, r.stoneEn, r.place, r.cond, r.rate], [r.id])) continue;
        const card = el('button', '', 'ms-item clickable' + (r.alwaysShiny ? ' shiny-hl' : ''));
        card.type = 'button';
        card.onclick = () => openProfile(r.id);
        const left = el('div', '', 'ms-item-left');
        const titles = el('div');
        titles.append(
          el('div', r.stoneZh, 'ms-stone-name'),
          el('div', `${p?.name || ''} · ${r.stoneEn}`, 'ms-stone-sub')
        );
        left.append(createSprite(r.id, 'sm'), titles);
        const body = el('div', r.place, 'ms-item-desc');
        const right = el('div', '', 'ms-item-meta');
        right.append(el('span', r.cond, 'ms-cond'), el('span', r.rate, 'ms-rate' + (r.alwaysShiny ? ' gold' : '')));
        card.append(left, body, right);
        nodes.push(card);
      }
      addGroup('raid', '⚡ 超级团体战（Mega Raids）', '约每 14 小时刷出 1 小时并伴随对应天气 · 每胜 3% 起，普通石 30 胜后 +0.5%/胜、异色石 10 胜后 +1%/胜（拿普通石后必刷异色，详见「⚔️ 超级团体战机制与概率」）', nodes);
    }

    if (msCat === 'all' || msCat === 'spot') {
      const nodes = [];
      for (const s of data.mapSpots) {
        const p = pokemonById.get(s.id);
        if (!matchQuery([s.stoneZh, s.stoneEn, s.req, s.cond, s.rate], [s.id])) continue;
        const card = el('button', '', 'ms-item clickable');
        card.type = 'button';
        card.onclick = () => openProfile(s.id);
        const left = el('div', '', 'ms-item-left');
        const titles = el('div');
        titles.append(
          el('div', s.stoneZh, 'ms-stone-name'),
          el('div', `${p?.name || ''} · ${s.stoneEn}`, 'ms-stone-sub')
        );
        left.append(createSprite(s.id, 'sm'), titles);
        const body = el('div', s.req, 'ms-item-desc');
        const right = el('div', '', 'ms-item-meta');
        right.append(el('span', s.cond, 'ms-cond'), el('span', s.rate, 'ms-rate'));
        card.append(left, body, right);
        nodes.push(card);
      }
      addGroup('spot', '❓ 地图隐藏点（Map Spots）', '携对应队伍开启章节掷骰 1%（v0.6.252 连 35 次未出后每次 +0.5%，v0.6.25 原为 30 次）；两次掷骰间隔需打 15 场任意战斗，触发后在道路以“?”等待拾取', nodes);
    }

    if (msCat === 'all' || msCat === 'goal') {
      const nodes = [];
      for (const g of data.goalsAndOther) {
        const p = pokemonById.get(g.id);
        if (!matchQuery([g.stoneZh, g.stoneEn, g.catLabel, g.req, g.rate], [g.id])) continue;
        const card = el('button', '', 'ms-item clickable');
        card.type = 'button';
        card.onclick = () => openProfile(g.id);
        const left = el('div', '', 'ms-item-left');
        const titles = el('div');
        titles.append(
          el('div', g.stoneZh, 'ms-stone-name'),
          el('div', `${p?.name || ''} · ${g.stoneEn}`, 'ms-stone-sub')
        );
        left.append(createSprite(g.id, 'sm'), titles);
        const body = el('div', g.req, 'ms-item-desc');
        const right = el('div', '', 'ms-item-meta');
        right.append(el('span', g.catLabel, 'ms-cond'), el('span', g.rate, 'ms-rate'));
        card.append(left, body, right);
        nodes.push(card);
      }
      addGroup('goal', '🏆 目标达成 · 培育屋 · 赌场 · 地下至尊晶洞', '达成目标即 100% 发放；地下 150 层+ 至尊晶洞开启有 10% 概率开出化石翼龙/大钢蛇/勾魂眼石（v0.6.252 连开 10 颗未出后每颗 +2.5%）', nodes);
    }

    $('ms-filter-count').textContent = matchedTotal
      ? `当前共展示 ${matchedTotal} 条超级石获取记录（点击任意卡片查看对应超级宝可梦档案）`
      : '未找到匹配的超级石或条件，请尝试更换搜索词。';
  }

  function renderLegendaryTiers() {
    const q = $('leg-search').value.trim().toLowerCase();
    const typeId = Number($('leg-type-filter').value);
    const tierF = $('leg-tier-filter').value;
    const container = $('leg-tiers-container');
    container.replaceChildren();

    for (const group of guides.legendaryTiers.tiers) {
      if (tierF && group.tier !== tierF) continue;
      const items = group.items.filter((item) => {
        const p = pokemonById.get(item.id);
        if (!p) return false;
        if (typeId && !p.slots.includes(typeId)) return false;
        if (q && !p.search.includes(q)) return false;
        return true;
      });
      if (!items.length) continue;

      const row = el('div', '', 'tier-row');
      const left = el('div', '', 'tier-badge-col');
      left.style.background = group.color;
      left.append(el('div', group.tier, 'tier-letter'), el('div', group.label, 'tier-sub'));

      const grid = el('div', '', 'tier-cards');
      for (const item of items) {
        const p = pokemonById.get(item.id);
        const card = el('button', '', 'poke-tier-card');
        card.type = 'button';
        card.onclick = () => openProfile(p.id);
        const tRow = el('div', '', 'types-row');
        for (const s of p.slots) tRow.append(typeBadge(typeById.get(s), false));

        card.append(
          createSprite(p.id),
          el('div', p.name, 'poke-card-name'),
          el('div', p.en, 'poke-card-en')
        );
        if (item.formNote) {
          const noteEl = el('div', item.formNote, 'invest-note');
          noteEl.style.color = 'var(--primary)';
          noteEl.style.fontWeight = '700';
          card.append(noteEl);
        }
        card.append(tRow);
        grid.append(card);
      }
      row.append(left, grid);
      container.append(row);
    }
  }

  // ==================== 板块 3：稀有与罕见投资榜 ====================
  function initInvestTab() {
    const data = guides.investmentTiers;
    $('inv-ver').textContent = `${data.version} · ${data.date}`;
    $('inv-summary').textContent = data.summary;
    $('inv-footnote').textContent = data.footnote;

    const wrap = $('inv-sections-container');
    for (const sec of data.sections) {
      const card = el('div', '', 'card');
      card.style.borderTop = `3px solid ${sec.accent}`;
      const head = el('div', '', 'section-head');
      const left = el('div');
      const h2 = el('h2', sec.title);
      h2.style.color = sec.accent;
      left.append(h2, el('p', sec.subtitle, 'section-sub'));
      head.append(left);

      const grid = el('div', '', 'invest-grid');
      for (const item of sec.items) {
        const p = pokemonById.get(item.id);
        if (!p) continue;
        const box = el('button', '', 'invest-card' + (item.rank <= 3 ? ' top3' : ''));
        box.type = 'button';
        box.style.setProperty('--accent', sec.accent);
        box.onclick = () => openProfile(p.id);

        const tRow = el('div', '', 'types-row');
        for (const s of p.slots) tRow.append(typeBadge(typeById.get(s), false));

        box.append(
          el('span', '#' + item.rank, 'rank-corner'),
          createSprite(p.id),
          el('div', p.name, 'poke-card-name'),
          el('div', p.en, 'poke-card-en')
        );
        if (item.formNote) {
          const noteEl = el('div', item.formNote, 'invest-note');
          noteEl.style.color = sec.accent;
          noteEl.style.fontWeight = '700';
          box.append(noteEl);
        }
        box.append(tRow);
        grid.append(box);
      }
      card.append(head, grid);
      wrap.append(card);
    }
  }

  // ==================== 板块 4：地下探险六区模拟榜 ====================
  function getActiveUndergroundData() {
    return (ugMode !== 'rank0' && guides.undergroundGuideRank5)
      ? guides.undergroundGuideRank5
      : guides.undergroundGuide;
  }

  function initUndergroundTab() {
    $('btn-jump-hungarian').onclick = () => {
      activity = 'underground';
      switchTab('tab-scorer');
      renderScorer();
      setTimeout(() => $('zone-alloc-section').scrollIntoView({ behavior: 'smooth' }), 80);
    };

    for (const btn of document.querySelectorAll('[data-ug-mode]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.ugMode === ugMode));
      btn.onclick = () => {
        ugMode = btn.dataset.ugMode;
        for (const b of document.querySelectorAll('[data-ug-mode]')) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        }
        renderUndergroundMode();
      };
    }

    const pills = $('ug-zone-filter-pills');
    const allBtn = el('button', '全部 12 主题', 'btn compact active');
    allBtn.type = 'button';
    allBtn.dataset.zone = 'all';
    allBtn.onclick = () => { ugFilter = 'all'; renderUndergroundZones(); };
    pills.append(allBtn);

    for (const z of getActiveUndergroundData().zones) {
      const b = el('button', `${z.icon} ${z.name}`, 'btn compact');
      b.type = 'button';
      b.dataset.zone = z.key;
      b.onclick = () => { ugFilter = z.key; renderUndergroundZones(); };
      pills.append(b);
    }
    const latest = getActiveUndergroundData();
    for (const item of [...latest.whatsNew, ...latest.mechanics]) {
      const card = el('div', '', 'change-item');
      card.append(el('strong', item.title), el('span', item.text));
      $('dispatch-mechanics').append(card);
    }
    renderUndergroundMode();
  }

  let oneMapPreset = 'optimal';

  function initUndergroundOneMap() {
    const data = guides.undergroundOneMap;
    if (!data) return;
    $('onemap-ver').textContent = data.version;
    $('onemap-sub').textContent = data.subtitle;
    $('onemap-banner').textContent = data.banner;
    $('onemap-footnote').textContent = data.footnote;

    const varWrap = $('onemap-variants');
    if (varWrap) {
      varWrap.replaceChildren();
      for (const v of data.variants || []) {
        const box = el('div', '', 'change-item');
        box.append(el('strong', v.title), el('span', v.text));
        varWrap.append(box);
      }
    }

    renderUndergroundOneMapPreset();
  }

  function setOneMapPreset(key) {
    const data = guides.undergroundOneMap;
    if (!data?.presets?.[key]) return;
    oneMapPreset = key;
    renderUndergroundOneMapPreset();
  }

  function renderUndergroundOneMapPreset() {
    const data = guides.undergroundOneMap;
    if (!data) return;
    const preset = data.presets?.[oneMapPreset] || data.presets?.optimal || { overrides: {} };

    // 1. 可点击切换的基准对比表
    const benchTable = $('onemap-benchmarks-table');
    if (benchTable && data.benchmarks) {
      benchTable.innerHTML = `
        <thead>
          <tr>
            <th>方案（150 层出发）</th>
            <th>借用需求</th>
            <th>10 趟总层数</th>
            <th>场均层数</th>
            <th>相对单闪基准</th>
            <th>直接碎片</th>
            <th>至尊晶洞</th>
          </tr>
        </thead>
        <tbody>${data.benchmarks.map((b) => {
          const isSel = Boolean(b.presetKey);
          const isAct = isSel && b.presetKey === oneMapPreset;
          const rowCls = [
            b.top ? 'win-row' : '',
            isSel ? 'onemap-bench-selectable' : '',
            isAct ? 'is-active' : '',
          ].filter(Boolean).join(' ');
          const actionBadge = isSel
            ? `<button type="button" class="onemap-row-btn${isAct ? ' active' : ''}" data-preset="${b.presetKey}" aria-pressed="${isAct}" aria-label="查看${b.name}">${isAct ? '✓ 当前查看' : '切换阵容'}</button>`
            : '<span class="onemap-ref-tag">参考</span>';
          return `
          <tr class="${rowCls}"${isSel ? ` data-preset="${b.presetKey}"` : ''}>
            <td><div class="onemap-bench-name">${actionBadge}<strong>${b.name}</strong></div></td>
            <td>${b.borrow}</td>
            <td class="${isAct || b.top ? 'win-val' : ''}"><strong>${b.totalFl}</strong></td>
            <td>${b.avgFl}</td>
            <td class="${isAct || b.top ? 'win-val' : ''}">${b.diff}</td>
            <td>${b.shards}</td>
            <td class="${isAct || b.top ? 'win-val' : ''}">${b.supreme}</td>
          </tr>`;
        }).join('')}
        </tbody>`;
      for (const tr of benchTable.querySelectorAll('tr[data-preset]')) {
        const key = tr.dataset.preset;
        tr.onclick = () => {
          setOneMapPreset(key);
          benchTable.querySelector(`button[data-preset="${key}"]`)?.focus({preventScroll:true});
        };
      }
    }

    // 2. 顶部快捷方案切换按钮条
    const presetBtns = $('onemap-preset-btns');
    if (presetBtns && data.presets) {
      presetBtns.replaceChildren();
      for (const [key, meta] of Object.entries(data.presets)) {
        const btn = el('button', meta.label, 'btn compact' + (key === oneMapPreset ? ' primary active' : ''));
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(key === oneMapPreset));
        btn.dataset.preset = key;
        btn.onclick = () => {
          setOneMapPreset(key);
          presetBtns.querySelector(`button[data-preset="${key}"]`)?.focus({preventScroll:true});
        };
        presetBtns.append(btn);
      }
    }
    const presetSummary = $('onemap-preset-summary');
    if (presetSummary) presetSummary.textContent = preset.summary || '';

    // 3. 按当前选中方案渲染 10 个主题队伍卡片（并按预期层数从高到低排）
    const wrap = $('onemap-zones-container');
    wrap.replaceChildren();
    const zoneIndexMap = {
      volcanic: 0, flooded: 1, shadowy: 2, dark: 2, crystal: 3, tunnels: 4, galleries: 4, ancient: 5,
      lush: 6, industrial: 7, frozen: 8, ossuary: 9, hideout: 10, meteor: 11,
    };
    const altLabel = { up: '↑上位', down: '↓下位', swap: '⇄平替' };

    const resolvedZones = data.zones.map((z) => {
      const ov = preset.overrides?.[z.key];
      const baseTm = z.teams[0];
      const tm = ov ? { ...baseTm, ...ov } : baseTm;
      return { z, tm };
    }).sort((a, b) => b.tm.fl - a.tm.fl);

    resolvedZones.forEach(({ z, tm }, idx) => {
      const box = el('div', '', 'ug-zone-box onemap-zone-box' + (tm.changed ? ' onemap-zone-changed' : ''));
      box.style.setProperty('--zone-color', z.color);

      const head = el('div', '', 'ug-zone-head');
      const titleWrap = el('div');
      const titleEl = el('div', z.name, 'ug-zone-title');
      if (tm.changed) {
        const chTag = el('span', `🔄 ${tm.changed}`, 'dp-tag dp-shiny');
        chTag.style.marginLeft = '8px';
        chTag.style.verticalAlign = 'middle';
        titleEl.append(chTag);
      }
      titleWrap.append(titleEl);
      const foeRow = el('div', '', 'types-row');
      foeRow.style.marginTop = '6px';
      for (const fk of z.foes) foeRow.append(typeBadge(typeByKey.get(fk), false));
      titleWrap.append(foeRow);
      head.append(titleWrap);
      box.append(head);

      const teamList = el('div', '', 'onemap-team-list');
      const row = el('div', '', 'onemap-team-card');
      const top = el('div', '', 'onemap-team-top');
      const metaParts = [`平均通过 ${tm.fl.toFixed(2)} 层`];
      if (tm.range) metaParts.push(`实测 ${tm.range}`);
      if (tm.guardLoss) metaParts.push(`守卫败 ${tm.guardLoss}`);
      if (tm.dur) metaParts.push(`单趟 ${tm.dur}`);
      top.append(
        el('span', `推荐队伍 ${idx + 1}`, 'onemap-team-no'),
        el('span', metaParts.join(' · '), 'onemap-team-fl')
      );

      const memGrid = el('div', '', 'onemap-members-grid');
      for (const m of tm.members) {
        const p = pokemonById.get(m.id);
        if (!p) continue;
        const cell = el('div', '', 'onemap-member-cell');
        const mainBtn = el('button', '', 'onemap-member-btn');
        mainBtn.type = 'button';
        mainBtn.onclick = () => openProfile(p.id, zoneIndexMap[z.key] ?? null);
        mainBtn.append(
          createSprite(p.id, 'sm'),
          (() => {
            const info = el('div', '', 'onemap-member-info');
            const nm = el('strong', `${p.name}${m.shiny ? ' ✨' : ''}`);
            const tagRow = el('div', '', 'pill-group');
            tagRow.style.gap = '4px';
            tagRow.append(el('span', m.shiny ? '★ 闪光★5' : '普通★5', 'dp-tag ' + (m.shiny ? 'dp-shiny' : '')));
            if (m.taste) {
              const tTag = el('span', m.taste === 'atk' ? '红·攻' : '蓝·特攻', 'dp-tag');
              tTag.style.color = m.taste === 'atk' ? 'var(--rose)' : 'var(--primary)';
              tagRow.append(tTag);
            }
            if (m.borrow) {
              tagRow.append(el('span', '🤝 必借好友', 'dp-tag dp-mega'));
            } else if (m.borrowOpt && !preset.stripBorrowOpt) {
              tagRow.append(el('span', '可借 · 最高 +15% 碎片', 'dp-tag'));
            }
            info.append(nm, tagRow);
            return info;
          })()
        );
        cell.append(mainBtn);

        if (m.alt) {
          const ap = pokemonById.get(m.alt.id);
          if (ap) {
            const altBtn = el('button', '', 'onemap-alt-btn');
            altBtn.type = 'button';
            altBtn.onclick = () => openProfile(ap.id, zoneIndexMap[z.key] ?? null);
            altBtn.append(
              el('span', `${altLabel[m.alt.kind] || '替代'}${m.alt.diff ? ` (${m.alt.diff})` : ''}`, 'onemap-alt-kind ' + m.alt.kind),
              el('span', `${ap.name}${m.alt.shiny ? ' ✨' : '（普通）'}`)
            );
            cell.append(altBtn);
          }
        }
        memGrid.append(cell);
      }

      row.append(top, memGrid);
      if (tm.note) row.append(el('div', tm.note, 'onemap-team-note'));
      teamList.append(row);
      box.append(teamList);
      wrap.append(box);
    });
  }

  function initUndergroundStartFaq() {
    const data = guides.undergroundStartFloorFaq;
    if (!data) return;
    $('sf-ver').textContent = data.version;
    $('sf-sub').textContent = data.subtitle;
    $('sf-legend').textContent = data.legend;
    $('sf-method').textContent = data.method;
    $('sf-footnote').textContent = data.footnote;

    const headCols = data.starts.map((s) => `<th scope="col">${s.label}<small>${s.bonus}</small></th>`).join('');
    const bodyRows = data.rows.map((r) => {
      const cells = r.cells.map((c) => {
        const cls = ['sf-cell', c.tone, c.gold ? 'gold' : ''].filter(Boolean).join(' ');
        return `<td class="${cls}">
          <div class="sf-loot">${c.loot}</div>
          <div class="sf-sub">单趟等价碎片</div>
          <div class="sf-meta">${c.time} · ${c.perHr}</div>
          <div class="sf-sub">${c.n} 趟计时</div>
          ${c.best ? '<span class="sf-best-pill">推荐起点</span>' : ''}
        </td>`;
      }).join('');
      return `<tr>
        <th scope="row"><div class="sf-floor-cell" style="--sf-color:${r.color};"><small>通过层</small><strong>${r.falls}</strong></div></th>
        ${cells}
        <td><div class="sf-verdict">${r.verdict}</div></td>
      </tr>`;
    }).join('');
    $('sf-matrix-table').innerHTML = `<thead><tr><th>最后通过</th>${headCols}<th>结论建议</th></tr></thead><tbody>${bodyRows}</tbody>`;

    const headers = ['起点','每队趟数','10 趟总层数','直接碎片','神奇糖果','至尊晶洞','等价碎片','异常差值（层）','切换差值（层）','切换差值（至尊）'];
    $('sf-replay-table').innerHTML = `<thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${data.live.map(([floor,...vals])=>`<tr><th scope="row">${floor} 层</th>${vals.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>`;
    $('sf-geodes-table').innerHTML = `
      <thead><tr><th>奖励</th>${data.geodesCols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.geodesRows.map((r) => `
        <tr>
          <td><strong>${r.name}</strong></td>
          ${r.vals.map((v) => `<td class="win-val" style="text-align:center;">${v}</td>`).join('')}
        </tr>`).join('')}
      </tbody>`;
  }

  let startReady = false, mapReady = false;
  function renderUndergroundMode() {
    const isStartFaq = ugMode === 'startFaq';
    const isOneMap = ugMode === 'oneMap';
    if (isStartFaq && !startReady) {
      initUndergroundStartFaq();
      startReady = true;
    }
    if (isOneMap && !mapReady) {
      initUndergroundOneMap();
      mapReady = true;
    }
    $('ug-startfaq-panel').hidden = !isStartFaq;
    $('ug-onemap-panel').hidden = !isOneMap;
    const isDispatch = ugMode === 'dispatch';
    $('ug-dispatch-card').hidden = !isDispatch;
    $('ug-rankings-panel').hidden = isStartFaq || isOneMap || isDispatch;
    if (isStartFaq || isOneMap || isDispatch) return;

    const data = getActiveUndergroundData();
    const isRank5 = ugMode === 'rank5';
    $('ug-title').textContent = '地下探险 12 主题' + (isRank5 ? '满阶榜' : '零阶榜');
    $('ug-desc').textContent = '普通色 100 级，' + (isRank5 ? '全员满阶' : '全员零阶') +
      '，第 1 层出发。每区先列固定两名主力的实队对照，再列单体与超级进化前八。层数接近时可优先使用已培养的队员。';
    $('ug-ver').textContent = data.version;
    $('ug-footnote').textContent = data.footnote;
    $('ug-lightbox-btn').dataset.lightbox = isRank5 ? 'undergroundRank5' : 'underground';
    $('ug-rank-banner').textContent = data.rankBanner;
    $('ug-rank-banner').hidden = false;
    $('ug-whats-new-title').textContent = '榜单读法与对照条件';

    const wn = $('ug-whats-new');
    wn.replaceChildren();
    for (const item of data.whatsNew || []) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', item.title), el('span', item.text));
      wn.append(box);
    }
    $('ug-start-tip').textContent = data.startFloorTip || '';

    if (data.startFloorTable) {
      $('ug-start-title').textContent = '📊 ' + data.startFloorTable.title;
      $('ug-start-note').textContent = data.startFloorTable.note;
      $('ug-start-table').innerHTML = `
        <thead>
          <tr><th>常规终止层数</th><th>最多金钱 (₱)</th><th>最多传说晶洞</th></tr>
        </thead>
        <tbody>${data.startFloorTable.rows.map((r) => `
          <tr>
            <td><strong style="color:var(--gold);">${r.endAt}</strong></td>
            <td><strong>${r.mostMoney}</strong>${r.moneyNote ? ` <span class="win-val">${r.moneyNote}</span>` : ''}</td>
            <td><strong>${r.mostGeodes}</strong> <span style="font-size:0.76rem;color:var(--text-muted);">${r.geodesNote}</span></td>
          </tr>`).join('')}
        </tbody>`;
    }

    const mech = $('ug-mechanics');
    mech.replaceChildren();
    for (const m of data.mechanics) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', m.title), el('span', m.text));
      mech.append(box);
    }

    renderUndergroundZones();
  }

  function renderUndergroundZones() {
    const data = getActiveUndergroundData();
    for (const b of $('ug-zone-filter-pills').querySelectorAll('button')) {
      const active = b.dataset.zone === ugFilter;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }
    const wrap = $('ug-zones-container');
    wrap.replaceChildren();
    const zones = data.zones.filter(z => ugFilter === 'all' || z.key === ugFilter);
    $('ug-result-count').textContent = (ugMode === 'rank5' ? '满阶' : '零阶') + ' · ' +
      (zones.length === 1 ? zones[0].name : '全部 ' + zones.length + ' 个主题') + ' · 点击宝可梦可查看该主题的属性与招式评分';
    const name = id => pokemonById.get(id).name;
    const signed = n => (n > 0 ? '+' : '') + n.toFixed(2);
    for (const z of zones) {
      const zoneIndex = scoring.undergroundZoneNames.findIndex(x => x.key === z.key);
      const box = el('section', '', 'ug-zone-box');
      box.dataset.zone = z.key;
      box.style.setProperty('--zone-color', z.color);
      const head = el('div', '', 'ug-zone-head');
      head.append(el('h2', `${z.name}（${z.en}）`, 'ug-zone-title'));
      const foesRow = el('div', '', 'types-row');
      for (const key of z.foes) foesRow.append(typeBadge(typeByKey.get(key), false));
      head.append(foesRow);
      box.append(head);

      const profile = (id, label) => {
        const btn = el('button', label, 'ug-team-link');
        btn.type = 'button';
        btn.onclick = () => openProfile(id, zoneIndex);
        return btn;
      };
      const renderRow = (title, list, mega = false) => {
        box.append(el('h3', title, 'ug-sub-label' + (mega ? ' mega-sub' : '')));
        const grid = el('div', '', 'ug-picks-grid');
        list.forEach((item, idx) => {
          const p = pokemonById.get(item.id);
          const card = el('button', '', 'ug-pick-card' + (idx === 0 ? ' first' : ''));
          card.type = 'button';
          card.onclick = () => openProfile(p.id, zoneIndex);
          const label = el('div', p.name.replace(/（.*）/, ''), 'poke-card-name');
          const form = p.name.match(/（(.+?)）/)?.[1];
          if (item.legend) label.append(el('span', '★', 'star-leg'));
          const types = el('div', '', 'types-row');
          for (const slot of p.slots) types.append(typeBadge(typeById.get(slot), false));
          const diff = signed(item.delta / z.n);
          card.setAttribute('aria-label', `${z.name}，${title}第 ${idx+1} 名，${p.name}，平均 ${item.fl.toFixed(2)} 层，守卫败 ${item.guards} 次，异常差值 ${diff} 层`);
          card.append(el('span', String(idx+1), 'rank-corner'), createSprite(p.id, 'sm'), label,
            el('div', form || p.en, form ? 'ug-form' : 'poke-card-en'), types,
            el('div', item.fl.toFixed(2) + ' 层', 'ug-fl'),
            el('small', `守卫败 ${item.guards}/${z.n}`, 'ug-sample'),
            el('small', `异常差值 ${diff} 层`, 'ug-sample'));
          grid.append(card);
        });
        box.append(grid);
      };

      const {single, fixed, auto, better, worse, confirm} = z.arc;
      const choices = [
        {label:'非超级第三位', row:z.regular},
        {label:'超级进化', row:z.bestMega[0]},
        {label:'仅有起手形态', row:single},
        {label:'集齐后自动切换', row:auto}
      ];
      const pick = [...choices].sort((a,b)=>b.row.score-a.row.score || a.row.guards-b.row.guards)[0];
      const rec = el('div', '', 'ug-team-summary');
      const line = el('div', '', 'ug-team-leads');
      line.append(el('strong', '实队推荐'));
      for (const id of z.leads) line.append(profile(id, name(id)), el('span', '＋'));
      line.append(profile(pick.row.id, name(pick.row.id)), el('strong', `${pick.label} · ${pick.row.fl.toFixed(2)} 层`));
      rec.append(line);
      const summary = el('div', '', 'ug-team-options');
      for (const {label,row} of choices) {
        const option = el('div', '', 'ug-team-option' + (row === pick.row ? ' ug-team-winner' : ''));
        option.append(el('small', label), profile(row.id,name(row.id)), el('strong', row.fl.toFixed(2)+' 层'),
          el('small', `守卫败 ${row.guards}/${z.n} · 异常 ${signed(row.delta/z.n)} 层`));
        summary.append(option);
      }
      rec.append(summary);
      rec.append(el('p', `${name(single.id)}起手。集齐 18 形态锁定时平均 ${fixed.fl.toFixed(2)} 层，相对单形态 ${signed(fixed.fl-single.fl)} 层。自动切换平均每趟 ${(auto.switches/z.n).toFixed(1)} 次，相对锁定 ${signed(auto.fl-fixed.fl)} 层，${better} 趟提高，${worse} 趟降低，${z.n-better-worse} 趟持平。`, 'section-sub'));
      const check = (confirm[2]-confirm[1])/z.n;
      const combined = (check+auto.fl-fixed.fl)/2;
      const caveat = (auto.fl-fixed.fl)*check<0 ? '两组方向相反，暂不能确定该区收益。' :
        combined<0 ? '两组均未观察到自动切换优势。' : '';
      rec.append(el('p', `另用 ${z.n} 趟验证，锁定 ${(confirm[1]/z.n).toFixed(2)} 层，自动 ${(confirm[2]/z.n).toFixed(2)} 层。两组合计 ${2*z.n} 趟，切换差值 ${signed(combined)} 层。${caveat}`, 'section-sub'));
      const common = el('div', '', 'ug-team-leads ug-common-team');
      common.append(el('strong', '无传说实队'));
      z.noLeg.slice(0,3).forEach(({id}, i) => {
        if (i) common.append(el('span','＋'));
        common.append(profile(id,name(id)));
      });
      common.append(el('strong', `${z.common.fl.toFixed(2)} 层`),
        el('small', `守卫败 ${z.common.guards}/${z.n} · 异常差值 ${signed(z.common.delta/z.n)} 层`, 'ug-sample'));
      rec.append(common);
      box.append(rec);
      renderRow('综合前 8 · 同形态三只测试', z.best);
      renderRow('常规前 8（排除传说与幻之） · 同形态三只测试', z.noLeg);
      renderRow(`超级进化前 8 · 搭配${z.leads.map(name).join('和')}`, z.bestMega, true);
      wrap.append(box);
    }
  }

  // ==================== 板块 5：挂机刷取攻略 ====================
  const training = window.PCTraining;
  const readAmount = id => {
    const input = $(id);
    if (input.value === '' || input.validity?.valid === false) return NaN;
    const n = Number(input.value);
    return n >= 0 && n <= Number.MAX_SAFE_INTEGER ? n : NaN;
  };
  const farmRegion = () => Number($('farm-region').value) || 1.35;

  function renderFarmCalculator() {
    const region = farmRegion();
    const cash = readAmount('farm-cash');
    const buy = training.purchase(cash,region);
    $('farm-cash-out').textContent = Number.isFinite(cash)
      ? `每颗 ₱96,000，提供 ${numInt.format(training.bigXp(region))} 经验。可买 ${numInt.format(buy.count)} 颗，共 ${numInt.format(buy.xp)} 经验，余 ₱${numInt.format(buy.left)}。`
      : '请输入非负整数金额。';
    const kind = $('farm-kind').value;
    const leader = kind === 'gym' || kind === 'elite';
    $('farm-level-label').hidden = leader || kind === 'wild';
    $('farm-reward-label').hidden = !leader;
    const basis = readAmount(leader ? 'farm-reward' : 'farm-level');
    const reward = training.payout(kind,basis,Number($('farm-behind').value));
    const enemy = readAmount('farm-enemy');
    const xp = training.battleXp(enemy, readAmount('farm-base'), kind, $('farm-active').checked,$('farm-buddy').checked);
    $('farm-battle-out').textContent = Number.isFinite(reward+xp) && (leader || kind === 'wild' || enemy <= basis)
      ? `整场胜利赏金 ₱${numInt.format(reward)} · 击倒该目标时每只符合条件的队员获得 ${numInt.format(xp)} 经验。`
      : '请检查等级与基础数值。击倒目标等级不能超过敌队最高等级。';
    const town = training.townYield(readAmount('farm-seconds'),readAmount('farm-towns'),region);
    $('farm-town-out').textContent = town
      ? `每 ${num2.format(town.interval)} 秒可触发一轮。平均每小时约 ${num2.format(town.big)} 颗大糖，全部经验糖果合计 ${num2.format(town.xp/1e6)}M 经验。`
      : '请填写正数圈速和非负整数城镇数。';
  }

  const farmXp = xp => xp >= 1e6 ? (xp/1e6).toFixed(2)+'M' : xp >= 1000 ? (xp/1000).toFixed(1)+'K' : numInt.format(xp);
  const farmCash = cash => '₱'+numInt.format(cash);
  const farmMetric = {
    xp:r=>r.total, battle:r=>r.battle, candy:r=>r.drops, money:r=>r.full.money,
    cash:r=>r.money, bought:r=>r.bought, default:r=>-r.ch,
  };
  const farmOrder = (rows,mode) => {
    const value = farmMetric[mode];
    return [...rows].sort((a,b)=>value(b)-value(a) || a.ch-b.ch);
  };

  function renderFarmGoals(rows,mode,leader) {
    const best = farmOrder(rows,'xp')[0];
    const trade = farmOrder(rows,'bought')[0];
    const battle = farmOrder(rows,'battle')[0];
    const timing = farmMode==='offline'
      ? `该路线离线每小时约有 ${num2.format(best.captures*3*window.PC_FARM_DATA.stepMs/60000)} 分钟用于捕获额外扣时。`
      : '观看战斗时圈速会随动画改变。';
    $('farm-advice').textContent = `${mode}用${leader}带练，优先刷${best.label}，掉糖约占总经验的 ${Math.round(best.drops/best.total*100)}%。${timing}只看击倒选${battle.label}。若把带练收入全部买糖，${trade.label}最高，约 ${farmXp(trade.bought)}/h。`;
    const container = $('farm-goals');
    container.replaceChildren();
    for (const [sort,title,color,describe] of [
      ['money','满级队刷钱','#e7b544',r=>farmCash(r.full.money)],
      ['xp',leader+'带练总经验','#34d399',r=>farmXp(r.total)],
      ['battle','只看击倒经验','#a78bfa',r=>farmXp(r.battle)],
      ['candy','带练队掉糖经验','#38bdf8',r=>farmXp(r.drops)],
    ]) {
      const [first,second] = farmOrder(rows,sort);
      const card = el('div','','goal-card');
      card.style.setProperty('--accent',color);
      const note = sort==='money' ? `带练队在这条路线每小时收入 ${farmCash(first.money)}`
        : sort==='xp' ? `击倒 ${farmXp(first.battle)} + 掉糖 ${farmXp(first.drops)}`
        : sort==='battle' ? `每小时击倒约 ${numInt.format(first.ko)} 只`
        : `每小时约 ${num2.format(first.big)} 颗大号经验糖果`;
      card.append(el('div',mode+' · '+title,'goal-want'),el('h3',first.label,'goal-pick'),
        el('strong',describe(first)+' / h','win-val'),el('p',note,'goal-desc'),
        el('p',`第二名　${second.label}　${describe(second)}/h`,'goal-runners'));
      container.append(card);
    }
  }

  function renderFarmComparisons(rows,other,mode,leader) {
    // 四个目标在两种模式下的候选并集，同一行同时列出两支带练队的模拟值。
    const candidates = new Map();
    for (const list of [rows,other]) for (const k of ['xp','money','battle','candy']) {
      for (const r of farmOrder(list,k).slice(0,2)) candidates.set(r.ch,r);
    }
    const byChapter = new Map(other.map(r=>[r.ch,r]));
    const winners = farmOrder(rows.filter(r=>candidates.has(r.ch)),'xp');
    $('farm-cmp-title').textContent = mode+' · 重点路线对比';
    $('farm-cmp-note').textContent = '列出两种模式下满级队金钱、所选主力的总经验、击倒和掉糖经验各前两名。经验含掉落，不买糖。';
    $('farm-cmp-table').innerHTML = `<thead><tr><th>循环</th><th>满级队金钱</th><th>帝牙卢卡</th>
      <th>焰白酋雷姆</th><th>${leader} · ${farmMode==='online'?'离线':'在线'}</th></tr></thead>
      <tbody>${winners.map(r=>`<tr><td>${r.label}</td><td>${farmCash(r.full.money)}</td>
        <td class="${r.dialga.total>=r.kyurem.total?'win-val':''}">${farmXp(r.dialga.total)}</td>
        <td class="${r.kyurem.total>r.dialga.total?'win-val':''}">${farmXp(r.kyurem.total)}</td>
        <td>${farmXp(byChapter.get(r.ch).total)}</td></tr>`).join('')}</tbody>`;

    $('farm-candy-title').textContent = mode+' · '+leader+'带练收入全部买糖';
    $('farm-candy-note').textContent = `每颗 ₱96,000 兑换 ${numInt.format(training.bigXp(farmRegion()))} 经验。表中只使用同一支带练队的收入，余额留到下次购买，按每小时长期均值取前 8 名。`;
    $('farm-candy-table').innerHTML = `<thead><tr><th>循环</th><th>击倒</th><th>掉糖</th><th>带练收入</th>
      <th>买糖增加</th><th>含买糖总计</th><th>${farmMode==='online'?'离线':'在线'}含买糖</th></tr></thead>
      <tbody>${farmOrder(rows,'bought').slice(0,8).map((r,i)=>`<tr><td>${r.label}</td>
        <td>${farmXp(r.battle)}</td><td>${farmXp(r.drops)}</td><td>${farmCash(r.money)}</td>
        <td>+${farmXp(r.extra)}</td><td class="${i===0?'win-val':''}">${farmXp(r.bought)}</td>
        <td>${farmXp(byChapter.get(r.ch).bought)}</td></tr>`).join('')}</tbody>`;
  }

  function initFarmingTab() {
    const data = guides.farmingGuide;
    $('farm-ver').textContent = data.version;
    $('farm-sub').textContent = data.subtitle;
    $('farm-fix-banner').textContent = data.fixBanner;
    $('farm-footnote').textContent = data.footnote;
    for (const id of ['farm-lead','farm-area']) $(id).onchange = () => {
      farmDetail = null;
      renderFarmLoops();
    };
    for (const id of ['farm-cash','farm-level','farm-reward','farm-enemy','farm-base','farm-active','farm-buddy','farm-behind','farm-kind','farm-seconds','farm-towns']) $(id).oninput = renderFarmCalculator;
    renderFarmCalculator();

    for (const btn of document.querySelectorAll('[data-farm-mode]')) {
      btn.onclick = () => {
        farmMode = btn.dataset.farmMode;
        renderFarmLoops();
      };
    }
    for (const btn of document.querySelectorAll('[data-farm-sort]')) {
      btn.onclick = () => {
        farmSort = btn.dataset.farmSort;
        renderFarmLoops();
      };
    }
    for (const btn of document.querySelectorAll('[data-farm-sub]')) {
      btn.onclick = () => {
        const sub = btn.dataset.farmSub;
        for (const b of document.querySelectorAll('[data-farm-sub]')) b.classList.toggle('active', b === btn);
        $('farm-sub-loops').hidden = sub !== 'loops';
        $('farm-sub-rankCandy').hidden = sub !== 'rankCandy';
      };
    }
    renderFarmLoops();
    initRankUpCandySubTab();
  }

  function initRankUpCandySubTab() {
    const data = guides.rankUpCandyGuide;
    $('rc-ver').textContent = `${data.version} · ${data.date}`;
    $('rc-sub').textContent = data.subtitle;
    $('rc-worth-note').textContent = data.worthNote;
    $('rc-thr-formula').textContent = data.thresholdFormula;
    $('rc-method').textContent = data.method;
    $('rc-footnote').textContent = data.footnote;
    const stepsWrap = $('rc-steps');
    stepsWrap.replaceChildren();
    for (const st of data.steps) {
      const card = el('div', '', 'arceus-step-card');
      const body = el('div');
      body.append(el('strong', st.title), el('p', st.desc, 'section-sub'));
      card.append(el('div', st.num, 'arceus-step-num'), body);
      stepsWrap.append(card);
    }
    const colors = ['#7dd3fc','#93c5fd','#a78bfa','#f9a8d4','#fb7185'];
    const cols = [50,60,70,80,85,90,95,99];
    const cellClass = v => v >= 8 ? 'rc-always' : v >= 3 ? 'rc-choice' : v >= 1.4 ? 'rc-mid' : 'rc-keep';
    function renderPlan() {
      const region = farmRegion();
      const {allBig,thresholds,stages} = training.rankPlans(region);
      const threshold = value => thresholds.find(p => p.thr === value);
      const ref = threshold(5);
      $('rc-summary').textContent = `固定 5 档示例需要 ${ref.big} 颗大糖和 ${ref.rare} 颗神奇糖果。下方金线按你的库存和产出更新。`;
      $('rc-total-note').textContent = `全吃大糖共 ${numInt.format(allBig)} 颗，购买需 ₱${numInt.format(allBig*training.bigPrice)}。固定 5 档可节省 ${numInt.format(allBig-ref.big)} 颗大糖。`;
      $('rc-worth-table').innerHTML = `<thead><tr><th>等阶</th>
        ${cols.map(l => `<th>Lv.${l}→${l+1}</th>`).join('')}<th>Lv.5→100<small>全吃大糖</small></th></tr></thead>
        <tbody>${stages.map((stage,i) => `<tr>
          <td><div class="rc-rank-chip" style="--rc-color:${colors[i]}">★${i+1}</div></td>
          ${cols.map(l => {
            const v = training.nextXp(l,i+1,region)/training.bigXp(region);
            return `<td class="rc-cell ${cellClass(v)}">${v.toFixed(1)}</td>`;
          }).join('')}
          <td class="rc-cell rc-sum"><strong>${stage.at(-1).big}</strong><small>大糖</small></td></tr>`).join('')}</tbody>`;
      const plan = training.schedule(region,...['rc-in-big','rc-in-rare','rc-stock-big','rc-stock-rare'].map(readAmount));
      const best = plan?.best;
      const unit = $('rc-period').value === '周' ? '周' : '天';
      const wait = n => !Number.isFinite(n) ? '无法攒齐' : n === 0 ? '库存已够' : numInt.format(n) + ' ' + unit;
      $('rc-calc-out').textContent = !plan ? '请填写非负产出和整数库存。' : !best ? '当前库存与产出无法攒齐所需糖果。'
        : `最快方案 · ${wait(best.periods)} · 大糖 ${best.big} 颗 · 神奇糖果 ${best.rare} 颗`;
      $('rc-plan').replaceChildren(...(best?.stages || []).map((p,i) =>
        el('span', `★${i+1}　大糖 ${p.big} → 神奇糖果 ${p.rare}`, 'metric-badge')));
      const pos = l => ((l-5)/95*100).toFixed(2);
      $('rc-bars').innerHTML = stages.map((stage,i) => {
        const from = threshold(3).stages[i].level, to = threshold(8).stages[i].level;
        const p = best?.stages[i];
        return `<div class="rc-bar-row">
          <div class="rc-rank-badge" style="--rc-color:${colors[i]}"><small>RANK</small><strong>${i+1}</strong></div>
          <div class="rc-bar-track">
            <div class="rc-seg-big" style="width:${pos(p?.level ?? from)}%"></div>
            <div class="rc-seg-rare" style="left:${pos(p?.level ?? to)}%;width:${100-pos(p?.level ?? to)}%"></div>
            <div class="rc-seg-zone" style="left:${pos(from)}%;width:${pos(to)-pos(from)}%"></div>
            ${p ? `<div class="rc-best-line" style="left:clamp(2px,${pos(p.level)}%,100% - 2px)"></div>` : ''}
            <div class="rc-bar-caption"><span>${!p ? '暂无可用方案' : p.rare ? '从 Lv.'+p.level+' 开始吃神奇糖果' : '全程吃大糖'}</span>
              <small>参考区间 Lv.${from}–${to} · 全大糖 ${stage.at(-1).big} 颗</small></div>
          </div></div>`;
      }).join('');
      const rows = best ? [best,...plan.rows] : plan?.rows || thresholds;
      $('rc-thr-table').innerHTML = `<thead><tr><th>单级换糖条件</th><th>等待时间</th>
        <th>关都 XP</th><th>城都 / 丰缘 XP</th><th>神奥以后 XP</th>
        <th>神奇糖果</th><th>大糖</th><th>切入等级（★1 → ★5）</th></tr></thead>
        <tbody>${rows.map(r => `<tr class="${r === best ? 'rc-row-active' : ''}">
          <td>${r.thr ? '≥ '+r.thr+' 颗大糖' : '分阶方案'}</td><td>${plan ? wait(r.periods) : '—'}</td>
          ${training.regions.map(m => `<td>${r.thr ? num2.format(training.bigXp(m)*r.thr/1e6)+'M' : '—'}</td>`).join('')}
          <td>${r.rare}</td><td>${r.big}</td><td><div class="rc-picks-wrap">
          ${r.stages.map((p,i) => `<span class="rc-pick-pill"><b>${i+1}</b> ${p.rare ? 'Lv.'+p.level : '全大糖'}</span>`).join('')}
          </div></td></tr>`).join('')}</tbody>`;
    }
    for (const id of ['rc-period','rc-in-big','rc-in-rare','rc-stock-big','rc-stock-rare']) $(id).oninput = renderPlan;
    $('farm-region').onchange = () => { renderFarmLoops(); renderFarmCalculator(); renderPlan(); };
    renderPlan();
  }

  function renderFarmDetail(row,alt,leader) {
    const box = $('farm-detail');
    box.hidden = !row;
    if (!row) return;
    const close = el('button','收起','btn compact');
    close.type = 'button';
    close.onclick = () => {
      farmDetail=null;
      box.hidden=true;
      $('farm-loops-table').querySelector(`[data-route="${row.ch}"]`)?.focus();
    };
    const title = el('div','','section-head');
    title.append(el('strong',row.label+' · 每小时细目'),close);
    const table = el('table','','data-table');
    const online = farmMode==='online' ? row : alt;
    const offline = online === row ? alt : row;
    table.innerHTML = `<thead><tr><th>队伍</th><th>收入</th><th>击倒经验</th><th>掉糖经验</th><th>总经验</th>
      <th>三次样本总经验范围 / h</th><th>大糖</th><th>XL 糖</th><th>M 糖</th><th>S 糖</th><th>击倒数</th><th>捕获事件</th><th>开新圈</th><th>战败</th></tr></thead>
      <tbody>${[online,offline].map((item,i)=>[item.dialga,item.kyurem,item.full].map((r,j)=>`
        <tr><td>${i?'离线':'在线'} · ${['帝牙卢卡','焰白酋雷姆','满级队'][j]}</td>
          <td>${farmCash(r.money)}</td><td>${farmXp(r.battle)}</td><td>${farmXp(r.drops)}</td>
          <td>${farmXp(r.total)}</td><td>${farmXp(r.low)}–${farmXp(r.high)}</td>
          <td>${num2.format(r.big)}</td>
          ${['xl','m','s'].map(k=>`<td>${num2.format(r.counts[k]/r.hours)}</td>`).join('')}
          <td>${num2.format(r.ko)}</td><td>${num2.format(r.captures)}</td>
          <td>${num2.format(r.attempts)}</td><td>${num2.format(r.defeats)}</td></tr>`).join('')).join('')}</tbody>`;
    const scroll = el('div','','data-table-wrap');
    scroll.append(table);
    const penalty = offline.captures*3*window.PC_FARM_DATA.stepMs/60000;
    box.replaceChildren(title,scroll,el('p',`${leader}离线每小时约有 ${num2.format(penalty)} 分钟用于捕获事件的额外扣时。开新圈包含战败后重新开始，满级队的击倒经验为零。`,'section-sub'));
  }

  function renderFarmLoops() {
    const offline = farmMode === 'offline';
    const team = Number($('farm-lead').value) || 0;
    const leader = team ? '焰白酋雷姆' : '帝牙卢卡';
    const area = $('farm-area').value;
    const filter = r => !area || r.key === area;
    const current = training.farmRows(offline,team,farmRegion()).filter(filter);
    const other = training.farmRows(!offline,team,farmRegion()).filter(filter);
    const mode = offline ? '离线' : '在线';
    const rows = farmOrder(current,farmSort);
    renderFarmGoals(rows,mode,leader);
    renderFarmComparisons(rows,other,mode,leader);
    $('farm-ranking').textContent = (area ? rows[0].area : '全部循环')+' · 每小时排行';
    $('farm-loops-sub').textContent = `${mode} · ${leader}带练 · ${rows.length} 条循环。点击路线查看三队明细。绿色为击倒经验，蓝色为掉糖经验。`;
    for (const btn of document.querySelectorAll('[data-farm-mode],[data-farm-sort]')) {
      const active = btn.dataset.farmMode === farmMode || btn.dataset.farmSort === farmSort;
      btn.classList.toggle('active',active);
      btn.setAttribute('aria-pressed',String(active));
    }
    const max = Math.max(1,...rows.map(r=>r.total));
    const maximumMoney = Math.max(...rows.map(r=>r.full.money));
    const table = $('farm-loops-table');
    table.innerHTML = `<thead><tr><th>路线</th><th>带练总经验</th><th>满级队金钱</th>
      <th>击倒经验</th><th>掉糖经验</th><th>带练队金钱</th><th>带练含买糖</th></tr></thead>
      <tbody>${rows.map((r,i)=>`<tr>
        <td><button type="button" class="farm-route" data-route="${r.ch}">${i+1}. ${r.name}<small>${r.area}</small></button></td>
        <td><strong>${farmXp(r.total)}</strong><div class="bar-bg"><div class="bar-seg" style="width:${100*r.battle/max}%;background:#34d399"></div><div class="bar-seg" style="width:${100*r.drops/max}%;background:#60a5fa"></div></div></td>
        <td>${farmCash(r.full.money)}<div class="bar-bg"><div class="bar-seg" style="width:${100*r.full.money/maximumMoney}%;background:#e7b544"></div></div></td>
        <td>${farmXp(r.battle)}</td><td>${farmXp(r.drops)}</td><td>${farmCash(r.money)}</td><td>${farmXp(r.bought)}</td>
      </tr>`).join('')}</tbody>`;
    const detail = () => renderFarmDetail(rows.find(r=>r.ch===farmDetail),other.find(r=>r.ch===farmDetail),leader);
    detail();
    table.onclick = event => {
      const btn = event.target.closest('[data-route]');
      if (!btn) return;
      farmDetail = Number(btn.dataset.route);
      detail();
      $('farm-detail').querySelector('button')?.focus?.({preventScroll:true});
      $('farm-detail').scrollIntoView({block:'nearest'});
    };
  }

  // ==================== 板块 6：树果刷取攻略 ====================
  function initBerryTab() {
    window.PCDaycare.init($,typeByKey,document);
  }

  // ==================== 板块 6B：能量方块与口味指南 ====================
  let tasteUnits = [];
  function refreshTasteCandidates() {
    const source = $('taste-source');
    const selected = source.value;
    tasteUnits = window.PCBox?.tasteCandidates?.() || [];
    const manual = el('option','手动试算');
    manual.value = '';
    source.replaceChildren(manual);
    for (const unit of tasteUnits) {
      const option = el('option', `${unit.entry.name} · ${unit.shiny ? '异色' : '普通'} ★${unit.rank}`);
      option.value = unit.unitKey;
      source.append(option);
    }
    if (tasteUnits.some(u => u.unitKey === selected)) source.value = selected;
    renderTastePreview();
  }

  function renderTastePreview() {
    const unit = tasteUnits.find(u => u.unitKey === $('taste-source').value);
    const key = $('taste-feed').value || 'atk';
    const label = k => STAT_LABELS[training.keys.indexOf(k)+1];
    const output = $('taste-next'), hint = $('taste-hint');
    $('taste-points-label').hidden = !!unit;
    const points = readAmount('taste-points');
    hint.textContent = unit
      ? `当前讨厌${label(unit.meta.h)}。只读预览，不会修改电脑。书签没有导出转色进度，双加成时按从当前培养值开始衰减估算。`
      : '手动试算按已有单项喜欢、未讨厌所选颜色计算。初始 +10% 对应 9.0377 点，初始同色再喂 16 颗可满。导入含喜恶的电脑后可在此选择个体。';
    if (!unit && (!Number.isFinite(points) || points > 25)) {
      output.textContent = '请输入 0 到 25 之间的培养值。';
      return;
    }
    const meta = unit?.meta || {h:key === 'atk' ? 'def' : 'atk',up:{[key]:points}};
    const result = training.feed(meta,key);
    if (result.no) {
      output.textContent = result.no === 'hate' ? '这是讨厌的颜色，无法投喂。' : '该项已满，无法继续投喂。';
      return;
    }
    const after = result.t;
    const delta = k => {
      const a = training.multiplier(meta,k)-1, b = training.multiplier(after,k)-1;
      const change = (b-a)*100;
      return `${label(k)} +${(100*a).toFixed(3)}% → +${(100*b).toFixed(3)}%（${change >= 0 ? '+' : ''}${change.toFixed(3)} 个百分点）`;
    };
    const changes = [delta(key)];
    for (const k of training.likes(meta)) if (k !== key) changes.push(delta(k));
    if (unit) {
      const stats = m => window.PCBox.calcUnitRealStats(unit.entry,unit.rank,unit.shiny,m);
      const oldStats = stats(meta), nextStats = stats({...meta,...after});
      changes.push(training.keys.filter(k => k===key || meta.up?.[k]).map(k =>
        `${label(k)} ${oldStats[k]} → ${nextStats[k]}`).join('，'));
      if (result.reset) changes.push(`${label(result.reset)}的原培养值归零`);
    }
    output.textContent = changes.join(' · ');
  }

  function initTastesTab() {
    for (const id of ['taste-source','taste-feed','taste-points']) $(id).oninput = renderTastePreview;
    renderTastePreview();
    const data = guides.tastesGuide;
    if (!data) return;
    $('taste-ver').textContent = `${data.version} · ${data.date}`;
    $('taste-sub').textContent = data.subtitle;
    $('taste-shop-tip').textContent = data.shopTip;
    $('taste-footnote').textContent = data.footnote;

    const cWrap = $('taste-concepts');
    for (const c of data.concepts) {
      const card = el('div', '', 'goal-card');
      card.style.setProperty('--accent', c.accent);
      const badges = el('div', '', 'goal-badges');
      for (const m of c.metrics) badges.append(el('span', m, 'metric-badge'));
      card.append(
        el('div', c.badge, 'goal-want'),
        el('h3', c.title, 'goal-pick'),
        badges,
        el('p', c.desc, 'goal-desc'),
        el('p', c.note, 'goal-runners')
      );
      cWrap.append(card);
    }

    const blockMap = new Map(data.blocks.map((b) => [b.key, b]));
    const bWrap = $('taste-blocks');
    for (const b of data.blocks) {
      const card = el('div', '', 'taste-block-card');
      card.style.setProperty('--block-color', b.color);
      const cube = el('span', '', 'taste-cube');
      cube.style.background = b.color;
      card.append(
        cube,
        el('strong', b.name),
        el('span', b.flavor, 'section-sub'),
        el('div', b.stat, 'taste-block-stat')
      );
      bWrap.append(card);
    }

    const makeColorPills = (keys) => {
      const span = el('span', '', 'flavor-group');
      keys.forEach((k, idx) => {
        if (idx > 0) span.append(el('span', '或', 'flavor-or'));
        const b = blockMap.get(k);
        const pill = el('span', b ? b.name.replace('方块', '') : k, 'flavor-pill');
        if (b) pill.style.setProperty('--block-color', b.color);
        span.append(pill);
      });
      return span;
    };

    const fWrap = $('taste-furfrou');
    for (const trim of data.furfrouTrims) {
      const card = el('button', '', 'furfrou-card');
      card.type = 'button';
      card.onclick = () => openProfile(trim.id);
      const likeRow = el('div', '', 'furfrou-rule');
      likeRow.append(el('span', '喜欢', 'furfrou-lbl like'), makeColorPills(trim.like));
      const hateRow = el('div', '', 'furfrou-rule');
      hateRow.append(el('span', '讨厌', 'furfrou-lbl hate'), makeColorPills(trim.hate));
      card.append(
        createSprite(trim.id),
        el('div', trim.zh, 'poke-card-name'),
        el('div', trim.en, 'poke-card-en'),
        likeRow,
        hateRow
      );
      fWrap.append(card);
    }

    const sWrap = $('taste-steps');
    for (const st of data.steps) {
      const card = el('div', '', 'arceus-step-card');
      const body = el('div');
      body.append(el('strong', st.title), el('p', st.desc, 'section-sub'));
      card.append(el('div', st.num, 'arceus-step-num'), body);
      sWrap.append(card);
    }
  }

  // ==================== 板块 7：全图鉴查询 ====================
  const dexFinal = p => p.finalEvolution;
  const foldDex = s => String(s ?? '').normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '').replace(/[\s'’._-]+/g, '');
  const dexNames = new Map(pokemon.map(p => [p.id, [p.name, p.en, p.fr, p.slug].map(foldDex)]));
  function dexMatcher(raw) {
    const value = raw.normalize('NFKC').trim();
    const num = value.match(/^#?\s*(\d+)$/);
    if (num) {
      const rawId = Number(num[1]);
      // 28 种未知图腾共用一份档案，保留按本体形态 ID 查找的入口。
      const id = rawId >= 20101 && rawId <= 20127 ? 201 : rawId;
      return p => id === (p.baseId ?? p.id) || id === p.id;
    }
    const term = foldDex(value);
    return p => !value || !!term && dexNames.get(p.id).some(name => name.includes(term));
  }
  function bindSearch(node, update) {
    let composing = false, last;
    const refresh = event => {
      if (composing || event?.isComposing || node.value === last) return;
      last = node.value;
      update();
    };
    node.addEventListener('compositionstart', () => { composing = true; });
    node.addEventListener('compositionend', () => { composing = false; refresh(); });
    node.oninput = refresh;
    return () => { last = undefined; };
  }

  // 只处理 Game.attacksOf 核对过的条目。保留招式原始顺序和所有同属性招式。
  const attackNames = new Map();
  const attacksFor = id => weightData.profiles[id]?.[4] || [];
  const attackChance = scoring.attackChance;
  function moveFilter(prefix) {
    const field = suffix => $(prefix + '-move-' + suffix).value;
    const query = foldDex(field('q')), type = field('type'), cat = Number(field('cat'));
    const level = Number(field('lv'));
    const valid = Number.isInteger(level) && level >= 1 && level <= 100;
    const active = !!(type || cat || query || level !== 100);
    const matches = ([key,stat,,,fr,mv,lv,,en]) => {
      if (!valid || lv > level || (type && type !== key) || (cat && cat !== stat)) return false;
      if (!query) return true;
      if (!attackNames.has(mv)) attackNames.set(mv, [moveZhMap[mv],en,fr,mv].map(foldDex));
      return attackNames.get(mv).some(n => n.includes(query));
    };
    return { valid, active, level, matches };
  }
  function bindMoveFilter(prefix, update) {
    const field = suffix => $(prefix + '-move-' + suffix);
    for (const t of TYPES) field('type').add(new Option(t.name,t.key));
    const resetInput = bindSearch(field('q'), update);
    field('type').onchange = field('cat').onchange = field('lv').oninput = update;
    const fill = from => {
      for (const suffix of ['q','type','cat','lv']) {
        field(suffix).value = from ? $(from + '-move-' + suffix).value : suffix === 'lv' ? '100' : '';
      }
      resetInput();
    };
    field('reset').onclick = () => { fill(); update(); };
    fill();
    return fill;
  }
  let fillDialogFilter;
  function initPokedexTab() {
    const tf = $('dex-type-filter');
    for (const t of TYPES) tf.add(new Option(t.name, String(t.id)));
    const resetAndRender = () => { dexLimit = 72; renderDex(); };
    bindSearch($('dex-search'), resetAndRender);
    bindMoveFilter('dex', resetAndRender);
    $('dex-rarity-filter').onchange = resetAndRender;
    $('dex-type-filter').onchange = resetAndRender;
    $('dex-region-filter').onchange = resetAndRender;
    $('dex-sort').onchange = resetAndRender;
    $('dex-final-only').onchange = resetAndRender;
    $('dex-mega-only').onchange = resetAndRender;
    $('dex-more').onclick = () => { dexLimit += 72; renderDex(); };
  }

  function renderDex() {
    if (deferTab('tab-pokedex', renderDex)) return;
    const query = $('dex-search').value;
    const matchesName = dexMatcher(query);
    const filter = moveFilter('dex');
    $('dex-move-state').textContent = !filter.valid ? '请输入 1–100 的整数' : filter.active ? '筛选中' : '';
    const rf = $('dex-rarity-filter').value;
    const tf = Number($('dex-type-filter').value);
    const regf = Number($('dex-region-filter').value);
    const sortBy = $('dex-sort').value;
    const finalOnly = $('dex-final-only').checked;
    const megaOnly = $('dex-mega-only').checked;

    const list = pokemon.filter((p) => {
      if (rf && p.gemRarity !== rf) return false;
      if (tf && !p.slots.includes(tf)) return false;
      if (regf && p.generation !== regf) return false;
      if (finalOnly && !dexFinal(p)) return false;
      if (megaOnly && !p.isMega) return false;
      return matchesName(p) && (!filter.active || attacksFor(p.id).some(filter.matches));
    });

    list.sort((a, b) => {
      if (sortBy === 'average') return (ratingAverage(b.id) ?? -1) - (ratingAverage(a.id) ?? -1) || a.id - b.id;
      if (sortBy === 'boss' || sortBy === 'underground' || sortBy === 'tower') {
        return (computedScores.get(sortBy)?.get(b.id)?.rating ?? -1) - (computedScores.get(sortBy)?.get(a.id)?.rating ?? -1) || a.id - b.id;
      }
      if (sortBy === 'bst') return b.bst - a.bst || a.id - b.id;
      return (a.baseId ?? a.id) - (b.baseId ?? b.id) || a.id - b.id;
    });

    $('dex-count').textContent = !filter.valid ? '招式等级上限须为 1–100 的整数' : `共匹配 ${list.length} 只宝可梦 / 形态（当前显示前 ${Math.min(dexLimit, list.length)} 只）`;
    const grid = $('dex-grid');
    grid.replaceChildren();

    for (const p of list.slice(0, dexLimit)) {
      const avg = ratingAverage(p.id);
      const bR = computedScores.get('boss')?.get(p.id)?.rating;
      const uR = computedScores.get('underground')?.get(p.id)?.rating;
      const tR = computedScores.get('tower')?.get(p.id)?.rating;

      const card = el('button', '', 'dex-card');
      card.type = 'button';
      card.onclick = () => openProfile(p.id, null, true);

      const top = el('div', '', 'dex-card-top');
      top.append(
        el('span', '#' + String(p.baseId ?? p.id).padStart(3, '0')),
        el('span', avg !== undefined ? '均 ' + num2.format(avg) : '—', 'dex-avg')
      );

      const tRow = el('div', '', 'types-row');
      for (const s of p.slots) tRow.append(typeBadge(typeById.get(s), false));
      const rMeta = RARITIES.get(p.gemRarity);
      if (rMeta) {
        const rTag = el('span', rMeta[0], 'rarity-tag');
        rTag.style.color = rMeta[1];
        tRow.append(rTag);
      }
      if (p.isMega) {
        const mTag = el('span', '⚡超级', 'rarity-tag mega-pill');
        tRow.append(mTag);
      }

      const mini = el('div', '', 'dex-mini-scores');
      mini.append(
        el('span', `Boss ${bR ? numInt.format(bR) : '-'}`),
        el('span', `地下 ${uR ? numInt.format(uR) : '-'}`),
        el('span', `塔 ${tR ? numInt.format(tR) : '-'}`)
      );

      card.append(
        top,
        createSprite(p.id),
        el('div', p.name, 'poke-card-name'),
        el('div', p.en, 'poke-card-en'),
        tRow,
        mini
      );
      if (filter.active) {
        const found = attacksFor(p.id).filter(filter.matches);
        card.append(el('span', found.slice(0,2).map(m => moveZhMap[m[5]] + (m[6] ? ' Lv.' + m[6] : ' 初始')).join('、') +
          (found.length > 2 ? ' 等 ' + found.length + ' 招' : ''), 'dex-move-hit'));
      }
      grid.append(card);
    }

    $('dex-empty').textContent = /^#?\s*0*90[012]25$/.test(query.normalize('NFKC').trim())
      ? '这是特殊皮卡丘的形态 ID，站内未收录。普通皮卡丘的图鉴编号为 #025。'
      : '没有找到符合条件的宝可梦。';
    $('dex-empty').hidden = list.length > 0;
    $('dex-more').hidden = dexLimit >= list.length;
  }

  // ==================== 通用宝可梦深度档案弹窗 ====================
  function openProfile(id, zoneIdx = null, fromDex = false) {
    const entry = pokemonById.get(id);
    if (!entry) return;
    if (!$('pokemon-dialog').open || profileId !== id) fillDialogFilter(fromDex ? 'dex' : null);
    profileId = id;
    profileZoneIndex = zoneIdx;

    $('dlg-poke-sub').textContent = `图鉴 #${String(entry.baseId ?? entry.id).padStart(3, '0')}${entry.baseId ? ' · 形态 ID ' + entry.id : ''} · ${REGIONS[entry.generation - 1]}地区 · ${entry.en} (${entry.fr})`;
    $('dlg-poke-name').textContent = entry.name;
    $('dlg-poke-sprite').replaceChildren(createSprite(entry.id, 'lg'));

    const typesWrap = $('dlg-poke-types');
    typesWrap.replaceChildren();
    for (const s of entry.slots) typesWrap.append(typeBadge(typeById.get(s)));
    const rMeta = RARITIES.get(entry.gemRarity);
    if (rMeta) {
      const rt = el('span', entry.gemRarity === 'supreme' ? '✨ 至尊宝石' : rMeta[0] + '宝石', 'rarity-tag');
      rt.style.color = rMeta[1];
      typesWrap.append(rt);
    }
    if (entry.isMega) {
      typesWrap.append(el('span', '⚡ 超级进化', 'rarity-tag mega-pill'));
    }

    // 三项评分徽标
    const rWrap = $('dlg-poke-ratings');
    rWrap.replaceChildren();
    for (const [scope, [label]] of ACTIVITIES) {
      const sc = computedScores.get(scope)?.get(id);
      const pill = el('span', `${label}：${sc ? num2.format(sc.rating) : '—'}`, 'metric-badge');
      if (scope === activity) pill.style.border = '1px solid var(--primary)';
      rWrap.append(pill);
    }
    const avg = ratingAverage(id);
    $('dlg-poke-avg').textContent = avg !== undefined ? `三项综合均分：${num2.format(avg)} / 100` : '';

    // 种族值（全员含传说与超级进化均支持闪光加成；按本体所属地区异色图鉴动态计算）
    const sInfo = scoring.getShinyInfo(entry);
    const mult = sInfo.mult;
    const stats = entry.stats.map((v) => v * mult);
    const regLabel = REGIONS[sInfo.regionGen - 1] || '关都';
    let statsTitle;
    if (sInfo.mode === 'shinydex') {
      statsTitle = sInfo.bonusPct > 0
        ? `闪光加成后种族值（${regLabel}异色图鉴 ${sInfo.regionPct}% → +${sInfo.bonusPct}%）`
        : `基础种族值（${regLabel}异色图鉴 ${sInfo.regionPct}% → +0%）`;
    } else if (sInfo.mode === 'flat20') {
      statsTitle = '闪光加成后种族值（统一满闪 +20%）';
    } else if (sInfo.mode === 'flat10') {
      statsTitle = '闪光加成后种族值（统一闪光 +10%）';
    } else {
      statsTitle = '基础种族值（未启用闪光加成）';
    }
    $('dlg-stats-title').textContent = statsTitle;
    const boostedTotal = stats.reduce((a, b) => a + b, 0);
    $('dlg-stats-total').textContent = mult > 1
      ? `总和：${num2.format(boostedTotal)}（基础 ${entry.bst}）`
      : `总和：${entry.bst}`;
    const maxStat = Math.max(160, ...stats);
    const sList = $('dlg-stats-list');
    sList.replaceChildren();
    stats.forEach((val, idx) => {
      const row = el('div', '', 'stat-row');
      const track = el('div', '', 'stat-track');
      const bar = el('div', '', 'stat-bar');
      bar.style.width = (val / maxStat * 100).toFixed(1) + '%';
      track.append(bar);
      row.append(el('span', STAT_LABELS[idx]), el('strong', num2.format(val)), track);
      sList.append(row);
    });

    // 评分公式拆解
    const curScore = computedScores.get(activity)?.get(id);
    $('dlg-score-details').hidden = true;
    $('dlg-score-toggle').textContent = '展开公式拆解';
    if (curScore) {
      $('dlg-score-headline').textContent = `当前模式（${ACTIVITIES.get(activity)[0]}）期望评分：${num2.format(curScore.rating)}`;
      const pts = curScore.normalizedPoints;
      const ms = curScore.moveScore;
      const em = curScore.engineMeta;
      const parts = [
        `线性耐久参考：${numInt.format(pts.tank)}`,
        `招式参考：${numInt.format(pts.offense)}`,
        `原始实战分：${num2.format(curScore.score)}`,
      ];
      if (activity === 'boss' && em) {
        parts.push(`前12优势Boss血量贡献：${num2.format(em.top12 * 100)}%`);
        parts.push(`${em.bossMode === "chroma" ? "异色" : "普通"}精英 V 全池（${em.bossCount}）平均贡献：${num2.format(em.allAvg * 100)}%`);
        if (em.dotAvg > 0) parts.push(`灼伤/毒DOT均值：${numInt.format(em.dotAvg)}`);
        if (em.immCount > 0) parts.push(`高抗/免疫对位：${em.immCount}只`);
      } else if (activity === 'tower' && em) {
        parts.push(`异色 ${em.shinySlots}/3 · ${em.foeCount} 个候选期望掉血：${num2.format(em.effWear * 100)}%`);
        parts.push(`先手秒杀率：${num2.format(em.ohkoPct)}%`);
      } else if (activity === 'underground' && em) {
        parts.push(`全能抗压：${numInt.format(em.soloScore)}`);
        parts.push(`联防专精：${numInt.format(em.specScore)}`);
      }
      const moveParts = activity === 'underground'
        ? [`最强招式：${numInt.format(ms.damage)}`, `次强两系均值：${numInt.format(ms.alternativeDamage)}`, `加权输出：${numInt.format(ms.kitDamage)}`]
        : [`主本系：${numInt.format(ms.bestStab)}`, `副本系：${numInt.format(ms.secondStab)}`,
          ...(activity === 'boss' ? [`附加状态系数：${numPct.format(ms.primaryStatus)}`, `混乱系数：${numPct.format(ms.confusion)}`] : []),
          ...(activity === 'tower' ? [`非本系补盲：${numInt.format(ms.coverageDamage)}`] : []),
          `加权输出：${numInt.format(ms.kitDamage)}`];
      $('dlg-score-details').innerHTML = `<div>${parts.join(' · ')}</div><div style="margin-top:4px;">${moveParts.join(' · ')}</div>`;
    }

    // 能量方块/口味推荐
    const baselines = Object.fromEntries([...ACTIVITIES.keys()].map((scope) => {
      const b = computedScores.get(scope)?.get(id);
      return [scope, b && { score: b.score, rating: b.rating, bestScore: scoreReferences.get(scope) }];
    }));
    const advice = scoring.recommendTastes(entry, weightsByActivity, weightData, scoringTypes, baselines);
    $('dlg-taste-sec').hidden = !advice;
    if (advice) {
      const tList = $('dlg-taste-list');
      tList.replaceChildren();
      const renderOpt = (opt, title) => {
        const card = el('div', '', 'taste-card');
        card.append(el('h4', title));
        const pills = el('div', '', 'taste-pills');
        pills.append(
          el('span', `−20% ${STAT_LABELS[opt.down]}（讨厌${TASTE_LABELS[opt.down]}）`, 'loss'),
          el('span', `+20% ${STAT_LABELS[opt.up]}（${BLOCK_COLORS[opt.up]}能量方块）`, 'gain')
        );
        const eff = el('div', '', 'taste-pills');
        for (const [scope, [label]] of ACTIVITIES) {
          const d = Math.round(opt.deltas[scope] * 100) / 100;
          const sp = el('span', `${label} ${d > 0 ? '+' : ''}${num2.format(d)}`, d > 0 ? 'gain' : d < 0 ? 'loss' : '');
          eff.append(sp);
        }
        card.append(pills, eff);
        return card;
      };
      tList.append(renderOpt(advice.preferred, `主力方向优先（${ACTIVITIES.get(advice.main)[0]}）`));
      if (advice.balanced) tList.append(renderOpt(advice.balanced, '均衡万金油方案'));
    }

    // 地下六区分析
    renderDialogUnderground(id);

    renderProfileMoves(entry);

    $('dlg-btn-rank').onclick = () => {
      $('pokemon-dialog').close();
      rarity = entry.gemRarity;
      if (excludeMegaInBoard && rarity !== 'supreme' && entry.isMega) {
        $('scorer-exclude-mega').click();
      }
      selectedForPlace = entry.id;
      switchTab('tab-scorer');
      renderScorer();
      showToast(`已选中 ${entry.name}，请点击梯队表中高亮的兼容格子放置`);
    };

    $('dlg-btn-typechart').onclick = () => {
      $('pokemon-dialog').close();
      window.PCTypeTools?.inspectPokemonTypes(entry);
    };

    $('dlg-btn-tastes-guide').onclick = () => {
      $('pokemon-dialog').close();
      switchTab('tab-tastes');
      const owned = tasteUnits.find(u => u.entry.id === entry.id);
      $('taste-source').value = owned?.unitKey || '';
      if (advice) $('taste-feed').value = training.keys[advice.preferred.up-1];
      renderTastePreview();
    };

    window.PCBox?.syncDialogControls(entry);
    $('pokemon-dialog').showModal();
  }

  function renderProfileMoves(entry) {
    if (!entry) return;
    const filter = moveFilter('dlg');
    const pool = attacksFor(entry.id);
    const moves = pool.filter(filter.matches);
    const coverage = $('dlg-btn-coverage');
    coverage.disabled = moves.length === 0;
    coverage.onclick = () => {
      if (!moves.length) return;
      $('pokemon-dialog').close();
      window.PCTypeTools?.inspectPokemonCoverage(entry,moves,filter.level);
    };
    const MOVE_RULE_ZH = {
      'eruption': '随自身HP比例(最高150)',
      'water-spout': '随自身HP比例(最高150)',
      'crush-grip': '随目标HP比例(最高120)',
      'flail': '残血最高200',
      'reversal': '残血最高200',
      'hex': '目标灼伤、中毒、麻痹、睡眠或冰冻时×2',
      'venoshock': '目标中毒×2',
      'brine': '目标 HP 不高于 50% 时×2',
      'facade': '自身灼伤、中毒或麻痹时×2，忽略灼伤降攻',
      'wake-up-slap': '目标睡眠×2并打醒',
      'smelling-salts': '目标麻痹×2并治愈',
    };
    $('dlg-moves-count').textContent = '显示 ' + moves.length + ' / ' + pool.length + ' 招';
    const mList = $('dlg-moves-list');
    mList.replaceChildren();
    for (const [typeKey, statIdx, power, acc, frName, moveKey, lv, status, enName] of moves) {
      const li = el('li', '', 'move-item');
      const zhMove = moveZhMap[moveKey] || moveKey;
      const enMove = enName || moveKey.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
      const top = el('div', '', 'move-top');
      const nameWrap = el('span');
      nameWrap.append(el('strong', zhMove), el('span', ` (${enMove})`, 'section-sub'));
      top.append(nameWrap, typeBadge(typeByKey.get(typeKey)));

      const meta = [
        lv ? `Lv.${lv}` : '初始招式',
        statIdx === 1 ? '物理' : '特殊',
        ['flail','reversal'].includes(moveKey) ? '满血威力 20' : `有效威力 ${num2.format(power)}`,
        `有效命中 ${num2.format(acc)}%`,
      ];
      if (status) meta.push(`附加${STATUS_ZH[status[0]] || status[0]}${status[0] === 'tri' ? '之一，合计' : ' '}${attackChance(moveKey,status[1])}%`);
      if (MOVE_RULE_ZH[moveKey]) meta.push(`⚡ ${MOVE_RULE_ZH[moveKey]}`);
      li.append(top, el('div', meta.join(' · '), 'move-meta'));
      mList.append(li);
    }

    if (!moves.length) mList.append(el('li', !filter.valid ? '等级上限须为 1–100 的整数。' :
      pool.length ? '当前条件下无可用攻击招式。' : '没有固定攻击招式，变身后的招式取决于对手。', 'section-sub'));
    mList.scrollTop = 0;
  }

  function renderDialogUnderground(id) {
    const res = computedScores.get('underground')?.get(id);
    const sec = $('dlg-ug-sec');
    sec.hidden = !res?.zones?.length;
    if (sec.hidden) return;

    const bestIdx = res.zones.indexOf(res.zone);
    const activeIdx = profileZoneIndex !== null && res.zones[profileZoneIndex] ? profileZoneIndex : bestIdx;
    const z = res.zones[activeIdx];

    const tabs = $('dlg-ug-tabs');
    tabs.replaceChildren();
    scoring.undergroundZoneNames.forEach((meta, idx) => {
      const btn = el('button', `${meta.icon} ${meta.zh}${idx === bestIdx ? '★' : ''}`, 'btn compact' + (idx === activeIdx ? ' active' : ''));
      btn.type = 'button';
      btn.onclick = () => { profileZoneIndex = idx; renderDialogUnderground(id); };
      tabs.append(btn);
    });

    $('dlg-ug-score').textContent = `区域评分 ${num2.format(z.rating)}（基础 ${numInt.format(res.base)}，区域修正 ${numSign.format(z.score - res.base)}）`;

    const hits = $('dlg-ug-hits');
    hits.replaceChildren();
    z.types.forEach((tk, i) => {
      const hit = z.hits[i];
      const atk = z.attackMatchups[i];
      const li = el('li', '', 'ug-hit-item ' + (hit > 1 ? 'weak' : hit < 1 ? 'resist' : ''));
      li.append(typeBadge(typeByKey.get(tk)), el('span', `受击 ×${num2.format(hit)}`));
      if (atk?.type) {
        const mt = typeByKey.get(atk.type);
        const deal = el('span', `反击 ${mt.name} ×${num2.format(atk.multiplier)}`, 'type-badge');
        deal.style.setProperty('--type', mt.color);
        li.append(deal);
      }
      hits.append(li);
    });

    $('dlg-ug-reason').textContent = `实机全能抗压 ${numInt.format(z.soloScore ?? z.tank)}（野怪均损 ${num2.format((z.soloWildWear ?? 0) * 100)}%）· 3人联防专精 ${numInt.format(z.specScore ?? z.offense)}（优势守卫均损 ${num2.format((z.specGuardWear ?? 0) * 100)}%）` +
      (z.weaknessFactor < 1 ? ` · 单卡有弱点（需队友联防）` : ' · 该区无弱点');
    $('dlg-ug-cov').textContent = `相对最佳中性招式输出：平均 ×${num2.format(z.averageAttack)} · 最差对位 ×${num2.format(z.worstAttack)} · 加权比 ×${num2.format(z.reliableAttack)}`;
  }

  // ==================== 高清原图灯箱 ====================
  const LIGHTBOX_MAP = {
    legendary: { title: '传说宝可梦满阶优先榜（v0.6.33 · 满配精英 V + 地下）· 历史原图', src: guides.legendaryTiers.image },
    mega: { title: '最强超级进化 Top 20（v0.6.33 · 地下/精英 V 双模式满配版）· 历史原图', src: guides.megaTop20.image },
    shinyLegMega: { title: '异色传说超级团体战梯队榜（v0.6.247 · 27,000 场模拟）· 历史原图', src: guides.shinyLegendaryMegaRaids.image },
    megaStones: { title: '超级石获取完全指南（v0.6.25 · 全 42 种含保底）· 高清原图', src: guides.megaStoneFinder.image },
    megaRaids: { title: '超级团体战机制与天气/保底指南（v0.6.33）· 高清原图', src: guides.megaRaidsGuide.image },
    arceus: { title: '阿尔宙斯世界 Boss 攻略（v0.6.33 · 满配速刷版）· 历史原图', src: guides.arceusGuide.image },
    zygarde: { title: '基格尔德细胞历史样本（v0.6.22）· 高清原图', src: guides.zygardeCellsGuide.image },
    invest: { title: '稀有 & 罕见升阶优先榜（v0.6.33 · 满配 Top 10）· 高清原图', src: guides.investmentTiers.image },
    undergroundRank5: { title: '地下探险六区历史榜（v0.6.251 · Rank 5 含妖精阿尔宙斯与远古区妖精敌池）· 高清原图', src: guides.undergroundGuideRank5.image },
    undergroundOneMap: { title: '地下探险终局 10 队（社区历史原图，v0.6.41 数据见网页）', src: guides.undergroundOneMap.image },
    undergroundStartFaq: { title: '地下探险起始层数（历史原图，v0.6.41 六档对照见网页）', src: guides.undergroundStartFloorFaq.image },
    underground: { title: '地下探险六区模拟榜（v0.5.19 · Rank 0 历史榜）· 高清原图', src: guides.undergroundGuide.image },
    farming: { title: '自动重放挂机刷取攻略（v0.6.2 历史原图对照 · 本页统计见 v0.6.401 重跑数据）', src: guides.farmingGuide.image },
    rankUpCandy: { title: '升阶吃糖策略指南（大号经验糖果 vs 神奇糖果 · 12/18 历史原图）', src: guides.rankUpCandyGuide.image },
    berry: { title: '树果刷取历史原图（v0.6.01，旧掉率仅供对照）', src: guides.berryGuide.image },
    tastes: { title: '能量方块与口味培养指南（v0.6.01 · 含多丽米亚造型）· 高清原图', src: guides.tastesGuide.image },
  };

  function openLightbox(key) {
    const info = LIGHTBOX_MAP[key];
    if (!info) return;
    $('lightbox-title').textContent = info.title;
    const img = $('lightbox-img');
    img.classList.remove('zoomed');
    img.src = info.src;
    $('lightbox-zoom-btn').textContent = '🔍 1:1 原尺寸';
    $('lightbox-dialog').showModal();
  }

  // ==================== 主题色切换 ====================
  const THEME_STORAGE_KEY = 'pokecatch-zh-theme';
  const THEME_NAMES = {
    light: '极简白昼',
    green: '豆沙护眼绿',
    sepia: '羊皮暖纸',
    sky: '晴空浅蓝',
    dark: '深空暗夜',
  };

  function applyTheme(theme, silent = false) {
    const valid = THEME_NAMES[theme] ? theme : 'light';
    if (!silent) {
      try { localStorage.setItem(THEME_STORAGE_KEY, valid); }
      catch {
        showToast('主题未保存，请检查浏览器存储空间和权限');
        return;
      }
    }
    document.documentElement.dataset.theme = valid;
    for (const btn of $('theme-switcher').querySelectorAll('[data-theme-val]')) {
      btn.classList.toggle('active', btn.dataset.themeVal === valid);
    }
    if (!silent) showToast(`已切换至「${THEME_NAMES[valid]}」主题`);
  }

  function initTheme() {
    let saved = 'light';
    try { saved = localStorage.getItem(THEME_STORAGE_KEY) || 'light'; } catch {}
    applyTheme(saved, true);
    for (const btn of $('theme-switcher').querySelectorAll('[data-theme-val]')) {
      btn.onclick = () => applyTheme(btn.dataset.themeVal);
    }
  }

  // ==================== 初始化 ====================
  function init() {
    initTheme();
    loadStorage();
    for (const scope of ACTIVITIES.keys()) recalculateScope(scope);

    // 导航事件
    for (const btn of $('main-nav').querySelectorAll('.nav-tab')) {
      btn.onclick = () => switchTab(btn.dataset.tab);
    }

    // 弹窗关闭
    for (const btn of document.querySelectorAll('[data-close]')) {
      btn.onclick = () => btn.closest('dialog').close();
    }
    for (const dlg of document.querySelectorAll('dialog')) {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    }

    $('dlg-score-toggle').onclick = () => {
      const box = $('dlg-score-details');
      box.hidden = !box.hidden;
      $('dlg-score-toggle').textContent = box.hidden ? '展开公式拆解' : '收起公式拆解';
    };

    for (const btn of document.querySelectorAll('[data-lightbox]')) {
      btn.onclick = () => openLightbox(btn.dataset.lightbox);
    }
    const toggleZoom = () => {
      const img = $('lightbox-img');
      img.classList.toggle('zoomed');
      $('lightbox-zoom-btn').textContent = img.classList.contains('zoomed') ? '🔎 适应屏幕' : '🔍 1:1 原尺寸';
    };
    $('lightbox-img').onclick = toggleZoom;
    $('lightbox-zoom-btn').onclick = toggleZoom;

    // 点击外部关闭 details 菜单
    document.addEventListener('click', (e) => {
      for (const d of document.querySelectorAll('details.menu[open]')) {
        if (!d.contains(e.target)) d.open = false;
      }
    });

    setupScorerNav();
    renderScorer();
    fillDialogFilter = bindMoveFilter('dlg', () => renderProfileMoves(pokemonById.get(profileId)));
    deferTab('tab-legendary', initLegendaryTab);
    deferTab('tab-mega', initMegaTab);
    deferTab('tab-invest', initInvestTab);
    deferTab('tab-underground', initUndergroundTab);
    deferTab('tab-farming', initFarmingTab);
    deferTab('tab-berry', initBerryTab);
    deferTab('tab-tastes', initTastesTab);
    deferTab('tab-pokedex', initPokedexTab);
    deferTab('tab-pokedex', renderDex);
  }

  window.PCApp = {
    TYPES,
    typeById,
    typeByKey,
    pokemon,
    pokemonById,
    weightData,
    guides,
    dexFinal, dexMatcher, attackChance,
    getUndergroundWeights: () => weightsByActivity.underground,
    createSprite,
    openProfile,
    switchTab, deferTab,
    showToast,
    syncShinyDex,
  };

  init();
})();
