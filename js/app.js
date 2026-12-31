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
  let farmSort = 'default';
  let farmMode = 'online';
  let berrySort = 'total';
  let ugFilter = 'all';
  let ugMode = 'rank5';
  let msCat = 'all';
  let excludeMegaInBoard = false;

  let weightsByActivity = {
    boss: [...scoring.defaultWeights.boss],
    underground: [...scoring.defaultWeights.underground],
    tower: [...scoring.defaultWeights.tower],
  };
  // 自定义覆盖的格子：key = `${rarity}/${activity}/${typeKey}/${tier}` -> pokemonId | null
  let customBoardOverrides = {};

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
        if (saved.overrides && typeof saved.overrides === 'object') {
          customBoardOverrides = saved.overrides;
        }
        if (saved.shinyMode && ['shinydex', 'flat20', 'flat10', 'none'].includes(saved.shinyMode)) {
          shinyMode = saved.shinyMode;
        }
      }
    } catch {}
    scoring.setShinyConfig({ mode: shinyMode, shinyDexPct });
  }

  function saveStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        weights: weightsByActivity,
        overrides: customBoardOverrides,
        shinyMode,
      }));
    } catch {}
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
  const scoreReferences = new Map();
  let suggestedPlacements = [];
  let rankings = new Map();

  function recalculateScope(scope) {
    const pool = excludeMegaInBoard ? pokemon.filter((p) => !p.isMega || p.gemRarity === 'supreme') : pokemon;
    const res = scoring.buildWeightedRankings(
      scope, weightsByActivity[scope], pokemon, weightData, scoringTypes, RARITIES.keys()
    );
    computedScores.set(scope, res.scores);
    scoreReferences.set(scope, res.bestScore);
    if (excludeMegaInBoard) {
      const filteredRes = scoring.buildWeightedRankings(
        scope, weightsByActivity[scope], pool, weightData, scoringTypes, RARITIES.keys()
      );
      suggestedPlacements = [...suggestedPlacements.filter((r) => r.activity !== scope), ...filteredRes.placements];
    } else {
      suggestedPlacements = [...suggestedPlacements.filter((r) => r.activity !== scope), ...res.placements];
    }
    rebuildRankingsMap();
  }

  function rebuildRankingsMap() {
    rankings = new Map();
    const cellMap = new Map();
    for (const p of suggestedPlacements) {
      cellMap.set(`${p.rarity}/${p.activity}/${p.type}/${p.tier}`, p.id);
    }
    for (const [cellKey, pokeId] of Object.entries(customBoardOverrides)) {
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
          try { localStorage.removeItem(SPRITE_BASE_STORAGE_KEY); } catch (_) {}
          return '';
        }
        const normalized = normalizeSpriteBase(raw);
        if (normalized) {
          try { localStorage.setItem(SPRITE_BASE_STORAGE_KEY, normalized); } catch (_) {}
          return normalized;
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
    tooltipAnchor = null;
  }

  function showTypeTooltip(anchor, type) {
    const chart = weightData?.chart;
    if (!chart) return;
    clearTimeout(tooltipTimer);
    tooltipAnchor = anchor;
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
  function switchTab(tabId) {
    currentTab = tabId;
    hideTooltip();
    for (const btn of $('main-nav').querySelectorAll('.nav-tab')) {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    }
    for (const panel of document.querySelectorAll('.tab-panel')) {
      panel.classList.toggle('active', panel.id === tabId);
    }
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
        weightsByActivity[activity][idx] = val;
        saveStorage();
        recalculateScope(activity);
        renderScorer();
        renderDex();
        if (activity === 'underground') window.PCBox?.refreshOnWeightChange();
      };
      wrap.append(input);
      wf.append(wrap);
    });

    $('weight-toggle').onclick = () => {
      const panel = $('weight-panel');
      panel.hidden = !panel.hidden;
      $('weight-toggle').setAttribute('aria-expanded', String(!panel.hidden));
    };

    $('reset-weights').onclick = () => {
      weightsByActivity[activity] = [...scoring.defaultWeights[activity]];
      saveStorage();
      recalculateScope(activity);
      renderScorer();
      renderDex();
      if (activity === 'underground') window.PCBox?.refreshOnWeightChange();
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
      for (const scope of ACTIVITIES.keys()) recalculateScope(scope);
      renderScorer();
    };
    const shinySelect = $('scorer-shiny-mode');
    if (shinySelect) {
      shinySelect.value = shinyMode;
      shinySelect.onchange = (e) => {
        shinyMode = e.target.value;
        saveStorage();
        scoring.setShinyConfig({ mode: shinyMode, shinyDexPct });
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
      customBoardOverrides = {};
      weightsByActivity = {
        boss: [...scoring.defaultWeights.boss],
        underground: [...scoring.defaultWeights.underground],
        tower: [...scoring.defaultWeights.tower],
      };
      saveStorage();
      for (const scope of ACTIVITIES.keys()) recalculateScope(scope);
      renderScorer();
      renderDex();
      showToast('已全部恢复为系统推荐梯队与默认权重');
    };

    // 导入/导出
    $('btn-export-custom').onclick = () => {
      $('io-title').textContent = '导出本地自定义梯队与权重配置';
      $('io-desc').textContent = '复制以下 JSON 即可备份或分享给其他离线用户：';
      $('io-textarea').value = JSON.stringify({ weights: weightsByActivity, overrides: customBoardOverrides }, null, 2);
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
        try {
          const parsed = JSON.parse($('io-textarea').value);
          if (parsed.weights) {
            for (const scope of ACTIVITIES.keys()) {
              if (scoring.validStatWeights(parsed.weights[scope])) weightsByActivity[scope] = parsed.weights[scope];
            }
          }
          if (parsed.overrides && typeof parsed.overrides === 'object') customBoardOverrides = parsed.overrides;
          saveStorage();
          for (const scope of ACTIVITIES.keys()) recalculateScope(scope);
          renderScorer();
          renderDex();
          $('io-dialog').close();
          showToast('配置导入成功！');
        } catch {
          showToast('JSON 格式无效，请检查后重试');
        }
      };
      $('io-dialog').showModal();
    };
  }

  function canPlace(pokeId, typeKey) {
    const entry = pokemonById.get(pokeId);
    return Boolean(entry && entry.gemRarity === rarity && entry.slots.includes(typeByKey.get(typeKey)?.id));
  }

  function placePokemon(pokeId, typeKey, tier) {
    const entry = pokemonById.get(pokeId);
    if (!canPlace(pokeId, typeKey)) {
      showToast(`${entry?.name || '该宝可梦'} 无法放入「${RARITIES.get(rarity)[0]} · ${typeByKey.get(typeKey).name}」格子`);
      return;
    }
    // 清除同列旧位置避免重复
    for (const t of TIERS) {
      const k = `${rarity}/${activity}/${typeKey}/${t}`;
      const cur = rankings.get(`${rarity}/${activity}`)?.get(`${typeKey}/${t}`);
      if (cur && cur.id === pokeId && t !== tier) {
        customBoardOverrides[k] = null;
      }
    }
    customBoardOverrides[`${rarity}/${activity}/${typeKey}/${tier}`] = pokeId;
    saveStorage();
    rebuildRankingsMap();
    selectedForPlace = null;
    renderScorer();
    showToast(`已将 ${entry.name} 放入 ${typeByKey.get(typeKey).name} ${tier} 档`);
  }

  function renderWeightControls() {
    $('weight-heading').textContent = `种族值权重设置 · ${ACTIVITIES.get(activity)[0]}`;
    for (const input of $('weight-fields').querySelectorAll('input')) {
      const idx = Number(input.dataset.statIndex);
      const ignored = activity !== 'tower' && idx === 5;
      input.value = ignored ? 0 : weightsByActivity[activity][idx];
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
    $('zone-plan-score').textContent = `12 主题全局最优总评分：${num2.format(total)}（已分配 ${teams.flat().length} / ${totalSlots} 个位置，跨形态无物种重复）`;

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
    for (const btn of $('rarity-nav').querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.rarity === rarity));
    }
    for (const btn of $('activity-nav').querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.activity === activity));
    }
    const currencyTitle = rarity === 'supreme' ? '✨ 至尊宝石梯度表（8 传说超级 + 18 阿尔宙斯 · 全 18 属性）' : `${RARITIES.get(rarity)[0]}宝石梯度表`;
    $('board-title').textContent = `${currencyTitle} · ${ACTIVITIES.get(activity)[0]}`;
    $('board-subtitle').textContent = rarity === 'supreme'
      ? 'v0.6.401 新规：全部 18 形态阿尔宙斯已升格至尊稀有度（与 8 只传说超级共 26 形态）。其中超/斗/龙/飞/水/地/火/岩/妖 9 种属性可开至尊晶洞获取，其余 9 种属性目前仅由阿尔宙斯精英团战（6 周轮换）掉落。'
      : '点击任意宝可梦查看详细数据与招式；点击属性表头可查看攻防克制表（已同步 v0.6.401 种族值、进化招式、动态威力规则与全 64 只精英 V Boss 实机评分）。';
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
    initArceusSubTab();
    initZygardeSubTab();
    initMegaTab();
  }

  function initZygardeSubTab() {
    const data = guides.zygardeCellsGuide;
    if (!data) return;
    $('zyg-ver').textContent = `${data.version} · ${data.date}`;
    $('zyg-sub').textContent = data.subtitle;
    $('zyg-howlong').textContent = '⏱️ 耗时预期：' + data.howLong;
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

  function initArceusSubTab() {
    const data = guides.arceusGuide;
    if (!data) return;
    $('arc-ver').textContent = `${data.version} · ${data.date}`;
    $('arc-shield-note').textContent = data.shieldNote;
    $('arc-footnote').textContent = data.footnote;

    const stepsWrap = $('arc-steps');
    for (const st of data.steps) {
      const card = el('div', '', 'arceus-step-card');
      const body = el('div');
      body.append(el('strong', st.title), el('p', st.desc, 'section-sub'));
      card.append(el('div', st.num, 'arceus-step-num'), body);
      stepsWrap.append(card);
    }

    const sixWrap = $('arc-best-six');
    for (const it of data.shieldBestSix || []) {
      const p = pokemonById.get(it.id);
      if (!p) continue;
      const btn = el('button', '', 'arceus-member-btn');
      btn.type = 'button';
      btn.style.padding = '10px 6px';
      btn.onclick = () => openProfile(p.id);
      btn.append(
        createSprite(p.id, 'sm'),
        el('span', p.name, 'poke-card-name'),
        el('span', it.label || `${it.stat}`, 'invest-note')
      );
      sixWrap.append(btn);
    }

    const tipsWrap = $('arc-catch-tips');
    for (const tip of data.catchTips) {
      const box = el('div', '', 'change-item');
      box.append(el('strong', `${tip.icon} ${tip.title}`), el('span', tip.text));
      tipsWrap.append(box);
    }

    const teamsWrap = $('arc-teams');
    for (const tm of data.teams) {
      const card = el('div', '', 'arceus-team-card');
      card.style.setProperty('--accent', tm.accent);
      const head = el('div', '', 'section-head');
      head.style.marginBottom = '0';
      const badges = el('div', '', 'pill-group');
      badges.append(
        el('span', `胜率 ${tm.winRate}`, 'metric-badge win-badge'),
        el('span', tm.secPerWin, 'metric-badge'),
        el('span', tm.winsPerHr, 'metric-badge')
      );
      head.append(el('strong', tm.title), badges);

      const mGrid = el('div', '', 'arceus-team-members');
      for (const mid of tm.members) {
        const p = pokemonById.get(mid);
        if (!p) continue;
        const mb = el('button', '', 'arceus-member-btn');
        mb.type = 'button';
        mb.onclick = () => openProfile(p.id);
        const shortName = mid === 64801 ? '美洛耶塔(舞步)' : p.name.replace(/（.*）/, '');
        mb.append(createSprite(p.id, 'sm'), el('span', shortName));
        mGrid.append(mb);
      }
      card.append(head, mGrid, el('p', tm.desc, 'section-sub'));
      teamsWrap.append(card);
    }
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
    return (ugMode === 'rank5' && guides.undergroundGuideRank5)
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
      btn.onclick = () => {
        ugMode = btn.dataset.ugMode;
        for (const b of document.querySelectorAll('[data-ug-mode]')) b.classList.toggle('active', b === btn);
        renderUndergroundMode();
      };
    }

    const pills = $('ug-zone-filter-pills');
    const allBtn = el('button', '全部六大主题', 'btn compact active');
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
    initUndergroundStartFaq();
    initUndergroundOneMap();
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
            <th>方案对比（40 轮同种子 · 150 层起跳）</th>
            <th>借用需求</th>
            <th>单日总层数</th>
            <th>场均层数</th>
            <th>相对旧版基准</th>
            <th>日均直接碎片</th>
            <th>日均至尊晶洞</th>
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
            ? `<button type="button" class="onemap-row-btn${isAct ? ' active' : ''}" data-preset="${b.presetKey}">${isAct ? '✓ 当前查看' : '切换阵容'}</button>`
            : '<span class="onemap-ref-tag">参考</span>';
          return `
          <tr class="${rowCls}"${isSel ? ` data-preset="${b.presetKey}" tabindex="0" role="button" aria-pressed="${isAct}"` : ''}>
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
        tr.onclick = () => setOneMapPreset(key);
        tr.onkeydown = (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setOneMapPreset(key); }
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
        btn.onclick = () => setOneMapPreset(key);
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
      const titleEl = el('div', `${z.icon} ${z.name}`, 'ug-zone-title');
      if (z.isNew) {
        const newTag = el('span', '🆕 v0.6.35 新主题', 'dp-tag dp-mega');
        newTag.style.marginLeft = '8px';
        newTag.style.verticalAlign = 'middle';
        titleEl.append(newTag);
      }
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
      const metaParts = [`预期 ${tm.fl} 层`];
      if (tm.range) metaParts.push(`区间 ${tm.range}`);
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
              tagRow.append(el('span', '🤝 可借+15%碎片', 'dp-tag'));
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

    const headCols = data.starts.map((s) => `<th>${s.label}<small>${s.bonus}</small></th>`).join('');
    const bodyRows = data.rows.map((r) => {
      const cells = r.cells.map((c) => {
        const cls = ['sf-cell', c.tone, c.gold ? 'gold' : ''].filter(Boolean).join(' ');
        return `<td class="${cls}">
          <div class="sf-loot">${c.loot}</div>
          <div class="sf-sub">单趟碎片</div>
          <div class="sf-meta">${c.time} · ${c.perHr}</div>
          ${c.best ? '<span class="sf-best-pill">⭐ 最佳选择</span>' : ''}
        </td>`;
      }).join('');
      return `<tr>
        <td><div class="sf-floor-cell" style="--sf-color:${r.color};"><small>止步约</small><strong>${r.falls}</strong></div></td>
        ${cells}
        <td><div class="sf-verdict">${r.verdict}</div></td>
      </tr>`;
    }).join('');
    $('sf-matrix-table').innerHTML = `<thead><tr><th>平均止步</th>${headCols}<th>结论建议</th></tr></thead><tbody>${bodyRows}</tbody>`;

    $('sf-geodes-table').innerHTML = `
      <thead><tr><th>晶洞类型</th>${data.geodesCols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.geodesRows.map((r) => `
        <tr>
          <td><strong>${r.name}</strong></td>
          ${r.vals.map((v) => `<td class="win-val" style="text-align:center;">${v}</td>`).join('')}
        </tr>`).join('')}
      </tbody>`;
  }

  function renderUndergroundMode() {
    const isStartFaq = ugMode === 'startFaq';
    const isOneMap = ugMode === 'oneMap';
    $('ug-startfaq-panel').hidden = !isStartFaq;
    $('ug-onemap-panel').hidden = !isOneMap;
    $('ug-rankings-panel').hidden = isStartFaq || isOneMap;
    if (isStartFaq || isOneMap) return;

    const data = getActiveUndergroundData();
    const isRank5 = ugMode === 'rank5';
    $('ug-title').textContent = isRank5
      ? '⛏️ 地下探险六大主题推荐榜（Rank 5 满阶模拟）'
      : '⛏️ 地下探险六大主题推荐榜（Rank 0 历史模拟）';
    $('ug-desc').textContent = isRank5
      ? '6 大探险主题在 100 级 Rank 5 满阶条件下从 1 层出发的平均到达层数排名 · 同步 v0.6.251 千层、妖精阿尔宙斯与远古区妖精敌池'
      : '6 大探险主题在 100 级 Rank 0 条件下从 1 层出发的平均到达层数排名 · v0.5.19 500 层历史版本参考';
    $('ug-ver').textContent = data.version;
    $('ug-footnote').textContent = data.footnote;
    $('ug-lightbox-btn').dataset.lightbox = isRank5 ? 'undergroundRank5' : 'underground';

    const rb = $('ug-rank-banner');
    if (data.rankBanner) {
      rb.textContent = data.rankBanner;
      rb.hidden = false;
    } else {
      rb.hidden = true;
    }

    $('ug-whats-new-title').textContent = isRank5
      ? '🆕 v0.6.0 地下通道 1,000 层重磅更新'
      : '📜 v0.5.19 地下通道 500 层历史更新';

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
    for (const b of $('ug-zone-filter-pills').querySelectorAll('button')) {
      b.classList.toggle('active', b.dataset.zone === ugFilter);
    }
    const wrap = $('ug-zones-container');
    wrap.replaceChildren();

    const zoneIndexMap = { volcanic: 0, flooded: 1, shadowy: 2, crystal: 3, tunnels: 4, ancient: 5 };

    for (const z of getActiveUndergroundData().zones) {
      if (ugFilter !== 'all' && z.key !== ugFilter) continue;
      const box = el('div', '', 'ug-zone-box');
      box.style.setProperty('--zone-color', z.color);

      const head = el('div', '', 'ug-zone-head');
      head.append(el('h2', `${z.icon} ${z.name}（${z.en}）`, 'ug-zone-title'));
      const foesRow = el('div', '', 'types-row');
      foesRow.append(el('span', '野生敌人属性：', 'section-sub'));
      for (const fk of z.foes) foesRow.append(typeBadge(typeByKey.get(fk)));
      head.append(foesRow);
      box.append(head);

      const renderRow = (title, list, isMegaRow = false) => {
        box.append(el('div', title, 'ug-sub-label' + (isMegaRow ? ' mega-sub' : '')));
        const grid = el('div', '', 'ug-picks-grid');
        list.forEach((item, idx) => {
          const p = pokemonById.get(item.id);
          if (!p) return;
          const card = el('button', '', 'ug-pick-card' + (idx === 0 ? ' first' : ''));
          card.type = 'button';
          card.onclick = () => openProfile(p.id, zoneIndexMap[z.key]);

          const nameLine = el('div', '', 'poke-card-name');
          nameLine.append(p.name.replace(/（.*）/, ''));
          if (item.legend) nameLine.append(el('span', '★', 'star-leg'));

          const tRow = el('div', '', 'types-row');
          for (const s of p.slots) tRow.append(typeBadge(typeById.get(s), false));

          const fl = el('div', '', 'ug-fl');
          fl.append(String(item.fl), el('small', ' 层'));

          card.append(
            el('span', String(idx + 1), 'rank-corner'),
            createSprite(p.id, 'sm'),
            nameLine,
            item.form ? el('div', item.form, 'ug-form') : el('div', p.en, 'poke-card-en'),
            tRow,
            fl
          );
          grid.append(card);
        });
        box.append(grid);
      };

      renderRow('综合前 8（含传说 ★）', z.best);
      renderRow('无传说前 8（平民/常规）', z.noLeg);
      if (z.bestMega?.length) {
        renderRow(z.megaLabel || '⚡ 最佳超级进化（每队限 1 只）', z.bestMega, true);
      }
      wrap.append(box);
    }
  }

  // ==================== 板块 5：挂机刷取攻略 ====================
  function initFarmingTab() {
    const data = guides.farmingGuide;
    $('farm-ver').textContent = `${data.version} · ${data.date}`;
    $('farm-sub').textContent = data.subtitle;
    $('farm-fix-banner').textContent = data.fixBanner || '';
    $('farm-footnote').textContent = data.footnote;

    const gWrap = $('farm-goals');
    for (const g of data.goals) {
      const card = el('div', '', 'goal-card');
      card.style.setProperty('--accent', g.accent);
      const badges = el('div', '', 'goal-badges');
      for (const b of g.badges) badges.append(el('span', b, 'metric-badge'));
      card.append(
        el('div', `${g.icon} 目标：${g.want}`, 'goal-want'),
        el('h3', g.pick, 'goal-pick'),
        badges,
        el('p', g.desc, 'goal-desc'),
        el('p', g.runnersUp, 'goal-runners')
      );
      gWrap.append(card);
    }

    $('farm-cmp-title').textContent = data.comparison.title;
    $('farm-cmp-note').textContent = data.comparison.note;
    $('farm-cmp-table').innerHTML = `
      <thead><tr><th>挂机循环</th><th>金钱 / h</th><th>战斗经验 / h</th><th>糖果经验 / h</th><th>在线总经验 / h</th><th>离线总经验 / h</th><th>单圈耗时</th></tr></thead>
      <tbody>${data.comparison.rows.map((r) => `
        <tr>
          <td><strong>${r.name}</strong></td>
          <td class="${r.moneyWin ? 'win-val' : ''}">${r.money}</td>
          <td class="${r.battleWin ? 'win-val' : ''}">${r.battleXp}</td>
          <td class="${r.candyWin ? 'win-val' : ''}">${r.candyXp}</td>
          <td class="${r.totalWin ? 'win-val' : ''}"><strong>${r.totalXp}</strong></td>
          <td>${r.offTotalXp}</td>
          <td>${r.lap}</td>
        </tr>`).join('')}
      </tbody>`;

    $('farm-candy-title').textContent = data.candyBuyTable.title;
    $('farm-candy-note').textContent = data.candyBuyTable.note;
    $('farm-candy-table').innerHTML = `
      <thead><tr><th>挂机循环</th><th>战斗经验 / h</th><th>糖果掉落 / h</th><th>带练产钱 / h</th><th>买糖额外经验 / h</th><th>在线总计 / h</th><th>离线总计 / h</th></tr></thead>
      <tbody>${data.candyBuyTable.rows.map((r) => `
        <tr>
          <td><strong>${r.name}</strong></td>
          <td>${r.battleXp}</td>
          <td>${r.candyDrops}</td>
          <td>${r.money}</td>
          <td>${r.bought}</td>
          <td class="${r.top ? 'win-val' : ''}"><strong>${r.total}</strong></td>
          <td>${r.offTotal}</td>
        </tr>`).join('')}
      </tbody>`;

    for (const btn of document.querySelectorAll('[data-farm-mode]')) {
      btn.onclick = () => {
        farmMode = btn.dataset.farmMode;
        for (const b of document.querySelectorAll('[data-farm-mode]')) b.classList.toggle('active', b === btn);
        renderFarmLoops();
      };
    }
    for (const btn of document.querySelectorAll('[data-farm-sort]')) {
      btn.onclick = () => {
        farmSort = btn.dataset.farmSort;
        for (const b of document.querySelectorAll('[data-farm-sort]')) b.classList.toggle('active', b === btn);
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
    if (!data) return;
    $('rc-ver').textContent = `${data.version} · ${data.date}`;
    $('rc-sub').textContent = data.subtitle;
    $('rc-summary').textContent = data.summary;
    $('rc-worth-note').textContent = data.worthNote;
    $('rc-total-note').innerHTML = `从 <strong>★0 Lv.100</strong> 升满至 <strong>★5 Lv.100</strong>（累计 475 级）若完全不吃神奇糖果，共需 <strong>${numInt.format(data.totalAllBig)} 颗大号经验糖果</strong>（约 ₱1.75 亿）；按推荐黄线仅需 <strong>110 颗神奇糖果 + 338 颗大糖</strong>，省下 <strong>1,490 颗大糖（81.5%）</strong>！`;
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

    // 进度条渲染（Lv.5 -> Lv.100，共 95 级跨度）
    const barsWrap = $('rc-bars');
    barsWrap.replaceChildren();
    const posPct = (lv) => ((lv - 5) / 95 * 100).toFixed(2);
    for (const b of data.bars) {
      const row = el('div', '', 'rc-bar-row');
      const badge = el('div', '', 'rc-rank-badge');
      badge.style.setProperty('--rc-color', b.color);
      badge.append(el('small', 'RANK'), el('strong', b.rank));

      const track = el('div', '', 'rc-bar-track');
      const zStart = posPct(b.from);
      const zWidth = ((b.to - b.from) / 95 * 100).toFixed(2);
      const rStart = posPct(b.to);
      const bestPos = posPct(b.best);
      track.innerHTML = `
        <div class="rc-seg-big" style="width:${zStart}%;"></div>
        <div class="rc-seg-zone" style="left:${zStart}%;width:${zWidth}%;"></div>
        <div class="rc-seg-rare" style="left:${rStart}%;width:${(100 - Number(rStart)).toFixed(2)}%;"></div>
        <div class="rc-best-line" style="left:${bestPos}%;" title="最佳平衡切点：Lv.${b.best}"></div>
        <div class="rc-bar-caption">
          <span>在 <strong>Lv.${b.from} – Lv.${b.to}</strong> 区间切神奇糖果</span>
          <small>⭐ 推荐平衡点：Lv.${b.best}（全大糖需 ${b.allBig} 颗）</small>
        </div>`;
      row.append(badge, track);
      barsWrap.append(row);
    }

    // 等价大糖矩阵
    const cellClass = (v) => (v >= 8 ? 'rc-always' : v >= 3 ? 'rc-choice' : v >= 1.4 ? 'rc-mid' : 'rc-keep');
    $('rc-worth-table').innerHTML = `
      <thead>
        <tr>
          <th>等阶</th>
          ${data.worthCols.map((c) => `<th>${c}</th>`).join('')}
          <th>Lv.5→100<small>全吃大糖</small></th>
        </tr>
      </thead>
      <tbody>${data.worthRows.map((r) => `
        <tr>
          <td><div class="rc-rank-chip" style="--rc-color:${r.color};">★${r.rank}</div></td>
          ${r.vals.map((v) => `<td class="rc-cell ${cellClass(v)}">${v}</td>`).join('')}
          <td class="rc-cell rc-sum"><strong>${r.allBig}</strong><small>大糖</small></td>
        </tr>`).join('')}
      </tbody>`;

    // 10 档阈值表 + 个人产出比高亮计算器
    const renderThresholdTable = () => {
      const bigIn = Math.max(0, Number($('rc-in-big').value) || 0);
      const rareIn = Math.max(0.01, Number($('rc-in-rare').value) || 1);
      const ratio = bigIn / rareIn;
      let bestThr = data.thresholds[0].thr;
      let minDiff = Infinity;
      for (const row of data.thresholds) {
        const diff = Math.abs(Math.log(Math.max(0.5, ratio) / row.thr));
        if (diff < minDiff) { minDiff = diff; bestThr = row.thr; }
      }
      $('rc-calc-out').textContent = `你的比例 ≈ ${num2.format(ratio)} → 建议参考「≥ ${bestThr} 大糖」档位`;

      $('rc-thr-table').innerHTML = `
        <thead>
          <tr>
            <th>改吃神奇糖果阈值</th>
            <th>关都单级 XP</th>
            <th>城都/丰缘 XP</th>
            <th>神奥/合众/卡洛斯</th>
            <th>需神奇糖果</th>
            <th>需大号糖果</th>
            <th>各等阶切入等级（★1 → ★5）</th>
          </tr>
        </thead>
        <tbody>${data.thresholds.map((r) => {
          const isMatch = r.thr === bestThr;
          const rankStr = ['I', 'II', 'III', 'IV', 'V'].map((rk, i) =>
            `<span class="rc-pick-pill${r.picks[i] === '—' ? ' dim' : ''}"><b>${rk}</b> ${r.picks[i]}</span>`
          ).join(' ');
          return `<tr class="${isMatch ? 'rc-row-active' : (r.recommended ? 'rc-row-rec' : '')}">
            <td><strong>≥ ${r.thr} 颗大糖</strong>${r.recommended ? ' <span class="star-leg" title="推荐黄线">★</span>' : ''}</td>
            <td>${r.kanto}</td>
            <td>${r.jh}</td>
            <td>${r.suk}</td>
            <td style="color:var(--primary-text);font-weight:800;">${r.rare}</td>
            <td style="color:var(--gold);font-weight:800;">${numInt.format(r.big)}</td>
            <td><div class="rc-picks-wrap">${rankStr}</div></td>
          </tr>`;
        }).join('')}
        </tbody>`;
    };
    $('rc-in-big').oninput = renderThresholdTable;
    $('rc-in-rare').oninput = renderThresholdTable;
    renderThresholdTable();
  }

  function renderFarmLoops() {
    const isOff = farmMode === 'offline';
    $('farm-loops-sub').textContent = isOff
      ? '🌙 当前：离线 8h 挂机实测（跳过馆主/四天王 · 野生捕获 +3.36s/次 · 联盟与闪焰队/银河队收益暴涨）'
      : '🌐 当前：在线 4× 挂机实测（1.12s/步 · 含馆主/四天王 · ★ 表示核心目标推荐项 · 1 帝牙卢卡带 5 练级）';

    const rows = guides.farmingGuide.topLoops.map((r) => ({
      ...r,
      m: isOff ? r.offMoneyK : r.moneyK,
      bx: isOff ? r.offBattleXpM : r.battleXpM,
      cx: isOff ? r.offCandyXpM : r.candyXpM,
      tx: isOff ? r.offTotalXpM : r.totalXpM
    }));
    if (farmSort === 'money') rows.sort((a, b) => b.m - a.m);
    else if (farmSort === 'xp') rows.sort((a, b) => b.tx - a.tx);
    else if (farmSort === 'candy') rows.sort((a, b) => b.cx - a.cx);

    const maxMoney = Math.max(...rows.map((r) => r.m), 1);
    const maxXp = Math.max(...rows.map((r) => r.tx), 1);
    const formatMoneyK = (k) => k >= 1000
      ? `₱${(k / 1000).toFixed(2)}M`
      : `₱${k}K`;
    const fmtM = (v) => (v === 0 ? '0' : v.toFixed(1)) + 'M';
    $('farm-loops-table').innerHTML = `
      <thead>
        <tr>
          <th>循环名称</th>
          <th class="bar-cell">金钱对比（${isOff ? '离线 8h' : '毕业队在线 4×'}）</th>
          <th>金钱 / h</th>
          <th class="bar-cell">经验构成（绿=战斗 · 蓝=糖果）</th>
          <th>总经验 / h</th>
        </tr>
      </thead>
      <tbody>${rows.map((r) => `
        <tr>
          <td><strong>${r.name}</strong>${r.picked ? ' <span class="star-leg">★</span>' : ''}<div style="font-size:0.72rem;color:var(--text-dim);">${r.en}</div></td>
          <td class="bar-cell">
            <div class="bar-bg"><div class="bar-seg" style="width:${(r.m / maxMoney * 100).toFixed(1)}%;background:#fbbf24;"></div></div>
          </td>
          <td><strong>${formatMoneyK(r.m)}</strong></td>
          <td class="bar-cell">
            <div class="bar-bg">
              <div class="bar-seg" style="width:${(r.bx / maxXp * 100).toFixed(1)}%;background:#34d399;"></div>
              <div class="bar-seg" style="width:${(r.cx / maxXp * 100).toFixed(1)}%;background:#60a5fa;"></div>
            </div>
          </td>
          <td><strong>${fmtM(r.tx)}</strong> <span style="font-size:0.74rem;color:var(--text-muted);">(${fmtM(r.bx)} + ${fmtM(r.cx)})</span></td>
        </tr>`).join('')}
      </tbody>`;
  }

  // ==================== 板块 6：树果刷取攻略 ====================
  function initBerryTab() {
    const data = guides.berryGuide;
    $('berry-ver').textContent = `${data.version} · ${data.date}`;
    $('berry-sub').textContent = data.subtitle;
    $('berry-v060').textContent = data.v060Changes || '';
    $('berry-rule').textContent = data.badgeRule;
    $('berry-footnote').textContent = data.footnote;

    const gWrap = $('berry-goals');
    for (const g of data.goals) {
      const card = el('div', '', 'goal-card');
      card.style.setProperty('--accent', g.accent);
      const badges = el('div', '', 'goal-badges');
      for (const b of g.badges) badges.append(el('span', b, 'metric-badge'));
      card.append(
        el('div', `目标树果：${g.want} · ${g.effect}`, 'goal-want'),
        el('h3', g.pick, 'goal-pick'),
        badges,
        el('p', g.desc, 'goal-desc'),
        el('p', g.runnersUp, 'goal-runners')
      );
      gWrap.append(card);
    }

    const sWrap = $('berry-sources');
    for (const src of data.sources) {
      const card = el('div', '', 'source-card');
      card.append(el('h3', src.title), el('p', src.subtitle, 'source-sub'));
      const ul = el('ul', '', 'source-list');
      for (const [k, v] of src.rows) {
        const li = document.createElement('li');
        li.append(el('span', k), el('strong', v));
        ul.append(li);
      }
      card.append(ul);
      sWrap.append(card);
    }

    for (const btn of document.querySelectorAll('[data-berry-sort]')) {
      btn.onclick = () => {
        berrySort = btn.dataset.berrySort;
        for (const b of document.querySelectorAll('[data-berry-sort]')) b.classList.toggle('active', b === btn);
        renderBerryLoops();
      };
    }
    renderBerryLoops();
  }

  function renderBerryLoops() {
    const rows = [...guides.berryGuide.topLoops];
    if (berrySort === 'total') rows.sort((a, b) => b.total - a.total);
    else if (berrySort === 'starf') rows.sort((a, b) => b.starf - a.starf || b.total - a.total);
    else if (berrySort === 'oran') rows.sort((a, b) => b.oran - a.oran);

    const maxTotal = 39.1;
    $('berry-loops-table').innerHTML = `
      <thead>
        <tr>
          <th>循环名称</th>
          <th class="bar-cell">高价值树果产出构成 / 小时</th>
          <th>好果合计 / h</th>
          <th>星桃果 / h</th>
          <th>橙橙等常用果 / h</th>
        </tr>
      </thead>
      <tbody>${rows.map((r) => `
        <tr>
          <td><strong>${r.name}</strong>${r.picked ? ' <span class="star-leg">★</span>' : ''}<div style="font-size:0.72rem;color:var(--text-dim);">${r.en}</div></td>
          <td class="bar-cell">
            <div class="bar-bg">
              <div class="bar-seg" style="width:${(r.rarities[0] / maxTotal * 100).toFixed(1)}%;background:#c084fc;"></div>
              <div class="bar-seg" style="width:${(r.rarities[1] / maxTotal * 100).toFixed(1)}%;background:#fbbf24;"></div>
              <div class="bar-seg" style="width:${(r.rarities[2] / maxTotal * 100).toFixed(1)}%;background:#34d399;"></div>
            </div>
          </td>
          <td><strong>${r.total.toFixed(1)}</strong></td>
          <td style="color:${r.starf > 0 ? 'var(--purple)' : 'var(--text-dim)'};font-weight:${r.starf > 0 ? '800' : '400'};">${r.starf > 0 ? r.starf.toFixed(2) : '—'}</td>
          <td style="color:var(--sky);font-weight:700;">${r.oran}</td>
        </tr>`).join('')}
      </tbody>`;
  }

  // ==================== 板块 6B：能量方块与口味指南 ====================
  function initTastesTab() {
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
  function initPokedexTab() {
    const tf = $('dex-type-filter');
    for (const t of TYPES) tf.add(new Option(t.name, String(t.id)));
    const resetAndRender = () => { dexLimit = 72; renderDex(); };
    $('dex-search').oninput = resetAndRender;
    $('dex-rarity-filter').onchange = resetAndRender;
    $('dex-type-filter').onchange = resetAndRender;
    $('dex-region-filter').onchange = resetAndRender;
    $('dex-sort').onchange = resetAndRender;
    $('dex-final-only').onchange = resetAndRender;
    $('dex-mega-only').onchange = resetAndRender;
    $('dex-more').onclick = () => { dexLimit += 72; renderDex(); };
    renderDex();
  }

  function renderDex() {
    const q = $('dex-search').value.trim().toLowerCase();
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
      if (finalOnly && !p.finalEvolution) return false;
      if (megaOnly && !p.isMega) return false;
      if (q && !p.search.includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'average') return (ratingAverage(b.id) ?? -1) - (ratingAverage(a.id) ?? -1) || a.id - b.id;
      if (sortBy === 'boss' || sortBy === 'underground' || sortBy === 'tower') {
        return (computedScores.get(sortBy)?.get(b.id)?.rating ?? -1) - (computedScores.get(sortBy)?.get(a.id)?.rating ?? -1) || a.id - b.id;
      }
      if (sortBy === 'bst') return b.bst - a.bst || a.id - b.id;
      return (a.baseId ?? a.id) - (b.baseId ?? b.id) || a.id - b.id;
    });

    $('dex-count').textContent = `共匹配 ${list.length} 只宝可梦 / 形态（当前显示前 ${Math.min(dexLimit, list.length)} 只）`;
    const grid = $('dex-grid');
    grid.replaceChildren();

    for (const p of list.slice(0, dexLimit)) {
      const avg = ratingAverage(p.id);
      const bR = computedScores.get('boss')?.get(p.id)?.rating;
      const uR = computedScores.get('underground')?.get(p.id)?.rating;
      const tR = computedScores.get('tower')?.get(p.id)?.rating;

      const card = el('button', '', 'dex-card');
      card.type = 'button';
      card.onclick = () => openProfile(p.id);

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
      grid.append(card);
    }

    $('dex-empty').hidden = list.length > 0;
    $('dex-more').hidden = dexLimit >= list.length;
  }

  // ==================== 通用宝可梦深度档案弹窗 ====================
  function openProfile(id, zoneIdx = null) {
    const entry = pokemonById.get(id);
    if (!entry) return;
    profileId = id;
    profileZoneIndex = zoneIdx;

    $('dlg-poke-sub').textContent = `图鉴 #${String(entry.baseId ?? entry.id).padStart(3, '0')} · ${REGIONS[entry.generation - 1]}地区 · ${entry.en} (${entry.fr})`;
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
      $('dlg-score-headline').textContent = `当前模式（${ACTIVITIES.get(activity)[0]}）实机评分：${num2.format(curScore.rating)}`;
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
        parts.push(`全64均贡献：${num2.format(em.allAvg * 100)}%`);
        if (em.dotAvg > 0) parts.push(`灼伤/毒DOT均值：${numInt.format(em.dotAvg)}`);
        if (em.immCount > 0) parts.push(`高抗/免疫对位：${em.immCount}只`);
      } else if (activity === 'tower' && em) {
        parts.push(`高楼层期望掉血：${num2.format(em.effWear * 100)}%`);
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

    // 100 级招式表
    const MOVE_RULE_ZH = {
      'eruption': '随自身HP比例(最高150)',
      'water-spout': '随自身HP比例(最高150)',
      'crush-grip': '随目标HP比例(最高120)',
      'flail': '残血最高200',
      'reversal': '残血最高200',
      'hex': '目标异常×2',
      'venoshock': '目标中毒×2',
      'brine': '目标半血以下×2',
      'facade': '自身异常×2且无视灼伤降攻',
      'wake-up-slap': '目标睡眠×2并打醒',
      'smelling-salts': '目标麻痹×2并治愈',
    };
    const moves = weightData.profiles[id]?.[4] || [];
    $('dlg-moves-count').textContent = `共 ${moves.length} 个进攻招式`;
    const mList = $('dlg-moves-list');
    mList.replaceChildren();
    for (const [typeKey, statIdx, power, acc, frName, moveKey, lv, status] of moves) {
      const li = el('li', '', 'move-item');
      const zhMove = moveZhMap[moveKey] || moveKey;
      const enMove = moveKey.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
      const top = el('div', '', 'move-top');
      const nameWrap = el('span');
      nameWrap.append(el('strong', zhMove), el('span', ` (${enMove})`, 'section-sub'));
      top.append(nameWrap, typeBadge(typeByKey.get(typeKey)));

      const meta = [
        `Lv.${lv}`,
        statIdx === 1 ? '物理' : '特殊',
        `有效威力 ${num2.format(power)}`,
        `有效命中 ${numInt.format(acc)}%`,
      ];
      if (status) meta.push(`附加${STATUS_ZH[status[0]] || status[0]} ${num2.format(status[1])}%`);
      if (MOVE_RULE_ZH[moveKey]) meta.push(`⚡ ${MOVE_RULE_ZH[moveKey]}`);
      li.append(top, el('div', meta.join(' · '), 'move-meta'));
      mList.append(li);
    }

    $('dlg-btn-rank').onclick = () => {
      $('pokemon-dialog').close();
      rarity = entry.gemRarity;
      selectedForPlace = entry.id;
      switchTab('tab-scorer');
      renderScorer();
      showToast(`已选中 ${entry.name}，请点击梯队表中高亮的兼容格子放置`);
    };

    $('dlg-btn-typechart').onclick = () => {
      $('pokemon-dialog').close();
      window.PCTypeTools?.inspectPokemonTypes(entry);
    };

    $('dlg-btn-coverage').onclick = () => {
      $('pokemon-dialog').close();
      window.PCTypeTools?.inspectPokemonCoverage(entry);
    };

    $('dlg-btn-tastes-guide').onclick = () => {
      $('pokemon-dialog').close();
      switchTab('tab-tastes');
    };

    window.PCBox?.syncDialogControls(entry);
    $('pokemon-dialog').showModal();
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
    legendary: { title: '传说宝可梦满阶优先榜（v0.6.33 · 满配精英 V + 地下）· 高清原图', src: guides.legendaryTiers.image },
    mega: { title: '最强超级进化 Top 20（v0.6.33 · 地下/精英 V 双模式满配版）· 高清原图', src: guides.megaTop20.image },
    shinyLegMega: { title: '异色传说超级团体战梯队榜（v0.6.247 · 27,000 场模拟）· 高清原图', src: guides.shinyLegendaryMegaRaids.image },
    megaStones: { title: '超级石获取完全指南（v0.6.25 · 全 42 种含保底）· 高清原图', src: guides.megaStoneFinder.image },
    megaRaids: { title: '超级团体战机制与天气/保底指南（v0.6.33）· 高清原图', src: guides.megaRaidsGuide.image },
    arceus: { title: '阿尔宙斯世界 Boss 攻略（v0.6.33 · 满配速刷版）· 高清原图', src: guides.arceusGuide.image },
    zygarde: { title: '基格尔德细胞刷取攻略（v0.6.22）· 高清原图', src: guides.zygardeCellsGuide.image },
    invest: { title: '稀有 & 罕见升阶优先榜（v0.6.33 · 满配 Top 10）· 高清原图', src: guides.investmentTiers.image },
    undergroundRank5: { title: '地下探险六区模拟榜（v0.6.251 · Rank 5 含妖精阿尔宙斯与远古区妖精敌池）· 高清原图', src: guides.undergroundGuideRank5.image },
    undergroundOneMap: { title: '地下通道挖矿一图流（社区早期原图对照 · 页面已升级为 v0.6.401 实机 12 主题终局 10 队最优解）', src: guides.undergroundOneMap.image },
    undergroundStartFaq: { title: '地下探险起始层数选择指南（12/16 旧版原图对照 · 页面数据已更新为 v0.6.401 无果增产 + 250F+ 至尊晶洞提权）', src: guides.undergroundStartFloorFaq.image },
    underground: { title: '地下探险六区模拟榜（v0.5.19 · Rank 0 历史榜）· 高清原图', src: guides.undergroundGuide.image },
    farming: { title: '自动重放挂机刷取攻略（v0.6.2 历史原图对照 · 页面数据已更新至 v0.6.35 实机实测）', src: guides.farmingGuide.image },
    rankUpCandy: { title: '升阶吃糖策略指南（大号经验糖果 vs 神奇糖果 · 12/18）· 高清原图', src: guides.rankUpCandyGuide.image },
    berry: { title: '树果刷取攻略（v0.6.01）· 高清原图', src: guides.berryGuide.image },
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
    document.documentElement.dataset.theme = valid;
    try { localStorage.setItem(THEME_STORAGE_KEY, valid); } catch {}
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
    initLegendaryTab();
    initInvestTab();
    initUndergroundTab();
    initFarmingTab();
    initBerryTab();
    initTastesTab();
    initPokedexTab();
  }

  window.PCApp = {
    TYPES,
    typeById,
    typeByKey,
    pokemon,
    pokemonById,
    weightData,
    guides,
    getUndergroundWeights: () => weightsByActivity.underground,
    createSprite,
    openProfile,
    switchTab,
    showToast,
    syncShinyDex,
  };

  init();
})();
