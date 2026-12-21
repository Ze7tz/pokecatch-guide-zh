'use strict';

// 🛡️ 属性表 + 🎯 打击面计算器（离线自包含模块，适配 PokéCatch 1–5 世代无特性规则）
(function () {
  const app = window.PCApp;
  if (!app) return;

  const $ = (id) => document.getElementById(id);
  const { TYPES, typeById, typeByKey, pokemon, weightData, createSprite, openProfile, switchTab, showToast } = app;
  const chart = weightData.chart;

  // 经典宝可梦鲜明属性配色（与图 1 / 图 2 一致，用于属性表与打击面大色块；含单字简称与精简图标）
  const TYPE_STYLE = {
    fire:     { short: '火', bg: '#ef4423', fg: '#fff', icon: '🔥' },
    water:    { short: '水', bg: '#2196f3', fg: '#fff', icon: '💧' },
    grass:    { short: '草', bg: '#5cb836', fg: '#fff', icon: '🌿' },
    electric: { short: '电', bg: '#f5b800', fg: '#1e293b', icon: '⚡' },
    normal:   { short: '普', bg: '#9e9e93', fg: '#fff', icon: '⚪' },
    fighting: { short: '斗', bg: '#c04436', fg: '#fff', icon: '✊' },
    flying:   { short: '飞', bg: '#6ca0dc', fg: '#fff', icon: '🪶' },
    bug:      { short: '虫', bg: '#95b21a', fg: '#fff', icon: '🐞' },
    poison:   { short: '毒', bg: '#9c4396', fg: '#fff', icon: '☠️' },
    rock:     { short: '岩', bg: '#b69e50', fg: '#fff', icon: '🪨' },
    ground:   { short: '地', bg: '#d09b3a', fg: '#fff', icon: '⛰️' },
    steel:    { short: '钢', bg: '#708fa0', fg: '#fff', icon: '⚙️' },
    ice:      { short: '冰', bg: '#4bc6d8', fg: '#0f172a', icon: '❄️' },
    psychic:  { short: '超', bg: '#f0548c', fg: '#fff', icon: '🔮' },
    dark:     { short: '恶', bg: '#5f436e', fg: '#fff', icon: '🌙' },
    ghost:    { short: '幽', bg: '#6d5db5', fg: '#fff', icon: '👻' },
    dragon:   { short: '龙', bg: '#6652d6', fg: '#fff', icon: '🐉' },
    fairy:    { short: '妖', bg: '#eb83c8', fg: '#fff', icon: '✨' },
  };

  // 图 2 打击面 6×3 网格顺序
  const GRID_ORDER = [
    'fire', 'water', 'grass', 'electric', 'normal', 'fighting',
    'flying', 'bug', 'poison', 'rock', 'ground', 'steel',
    'ice', 'psychic', 'dark', 'ghost', 'dragon', 'fairy',
  ];

  // 图 2 打击面预览 9×2 顺序
  const PREVIEW_ROW1 = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel'];
  const PREVIEW_ROW2 = ['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'];

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null && text !== '') node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function eff(atkKey, defKey) {
    return chart[atkKey]?.[defKey] ?? 1;
  }

  function effCombo(atkKey, defKeys) {
    return defKeys.reduce((acc, dk) => acc * eff(atkKey, dk), 1);
  }

  function bestEff(atkKeys, defKeys) {
    if (!atkKeys.length) return 1;
    let best = 0;
    for (const ak of atkKeys) {
      const m = effCombo(ak, defKeys);
      if (m > best) best = m;
    }
    return best;
  }

  function formatMult(m) {
    if (m === 0) return '×0';
    if (m === 0.25) return '×¼';
    if (m === 0.5) return '×½';
    if (m === 1) return '×1';
    if (m === 2) return '×2';
    if (m === 4) return '×4';
    return '×' + m;
  }

  function createTypePill(typeKey, opts = {}) {
    const t = typeByKey.get(typeKey);
    const st = TYPE_STYLE[typeKey];
    const node = el(opts.button ? 'button' : 'span', '', 'tc-pill' + (opts.size ? ' ' + opts.size : ''));
    if (opts.button) node.type = 'button';
    node.style.background = st.bg;
    node.style.color = st.fg;
    node.append(el('span', st.icon, 'tc-pill-ico'), el('span', opts.short ? st.short : t.name));
    if (opts.tag) {
      const sub = el('span', opts.tag, 'tc-pill-sub');
      node.append(sub);
    }
    return node;
  }

  // ==================== 功能一：🛡️ 属性表 ====================
  let tcType1 = 'ground';
  let tcType2 = 'flying'; // '' 表示单属性
  let tcEditingSlot = null; // 1 | 2 | null
  let tcShowAllAtk = false;
  let tcShowNeutralDef = false;

  function setTypeChartTypes(key1, key2 = '') {
    tcType1 = key1 || 'normal';
    tcType2 = key2 && key2 !== tcType1 ? key2 : '';
    tcEditingSlot = null;
    renderTypeChart();
  }

  function initTypeChart() {
    $('tc-slot-1').onclick = () => {
      tcEditingSlot = tcEditingSlot === 1 ? null : 1;
      renderTypePicker();
    };
    $('tc-slot-2').onclick = () => {
      tcEditingSlot = tcEditingSlot === 2 ? null : 2;
      renderTypePicker();
    };
    $('tc-btn-swap').onclick = () => {
      if (!tcType2) { showToast('当前为单属性，无需交换'); return; }
      [tcType1, tcType2] = [tcType2, tcType1];
      renderTypeChart();
    };
    $('tc-btn-clear2').onclick = () => {
      tcType2 = '';
      tcEditingSlot = null;
      renderTypeChart();
    };
    $('tc-btn-random').onclick = () => {
      const a = GRID_ORDER[Math.floor(Math.random() * GRID_ORDER.length)];
      const single = Math.random() < 0.25;
      let b = '';
      if (!single) {
        const rest = GRID_ORDER.filter((k) => k !== a);
        b = rest[Math.floor(Math.random() * rest.length)];
      }
      setTypeChartTypes(a, b);
    };
    $('tc-show-all-atk').onchange = (e) => {
      tcShowAllAtk = e.target.checked;
      renderTypeChart();
    };
    $('tc-show-neutral-def').onchange = (e) => {
      tcShowNeutralDef = e.target.checked;
      renderTypeChart();
    };

    // 构建 18×18 全景克制矩阵
    renderFullMatrix();
    renderTypeChart();
  }

  function renderTypePicker() {
    const picker = $('tc-picker');
    $('tc-slot-1').classList.toggle('editing', tcEditingSlot === 1);
    $('tc-slot-2').classList.toggle('editing', tcEditingSlot === 2);
    if (!tcEditingSlot) {
      picker.hidden = true;
      return;
    }
    picker.hidden = false;
    picker.replaceChildren();

    const head = el('div', '', 'tc-picker-head');
    head.append(
      el('strong', tcEditingSlot === 1 ? '选择「属性 1」' : '选择「属性 2」（可设为无）'),
      (() => {
        const closeBtn = el('button', '收起', 'btn compact');
        closeBtn.type = 'button';
        closeBtn.onclick = () => { tcEditingSlot = null; renderTypePicker(); };
        return closeBtn;
      })()
    );
    picker.append(head);

    const grid = el('div', '', 'tc-picker-grid');
    if (tcEditingSlot === 2) {
      const noneBtn = el('button', '无（单属性）', 'tc-pick-item none-opt' + (!tcType2 ? ' selected' : ''));
      noneBtn.type = 'button';
      noneBtn.onclick = () => { tcType2 = ''; tcEditingSlot = null; renderTypeChart(); };
      grid.append(noneBtn);
    }
    for (const k of GRID_ORDER) {
      const st = TYPE_STYLE[k];
      const t = typeByKey.get(k);
      const isSelected = (tcEditingSlot === 1 && tcType1 === k) || (tcEditingSlot === 2 && tcType2 === k);
      const btn = el('button', '', 'tc-pick-item' + (isSelected ? ' selected' : ''));
      btn.type = 'button';
      btn.style.background = st.bg;
      btn.style.color = st.fg;
      btn.append(el('span', st.icon), el('span', t.name));
      btn.onclick = () => {
        if (tcEditingSlot === 1) {
          tcType1 = k;
          if (tcType2 === k) tcType2 = '';
        } else {
          tcType2 = k === tcType1 ? '' : k;
        }
        tcEditingSlot = null;
        renderTypeChart();
      };
      grid.append(btn);
    }
    picker.append(grid);
  }

  function renderMultRow(mult, items, tone) {
    const row = el('div', '', 'tc-eff-row');
    const badge = el('span', formatMult(mult), 'tc-mult-circle tone-' + tone);
    const list = el('div', '', 'tc-eff-items');
    for (const item of items) {
      const pill = createTypePill(item.key, { button: true, tag: item.tag });
      pill.title = `点击将「${typeByKey.get(item.key).name}」设为属性 1`;
      pill.onclick = () => setTypeChartTypes(item.key, '');
      list.append(pill);
    }
    row.append(badge, list);
    return row;
  }

  function renderTypeChart() {
    // 槽位展示
    const s1 = $('tc-slot-1');
    s1.replaceChildren(createTypePill(tcType1, { size: 'lg' }));
    const s2 = $('tc-slot-2');
    if (tcType2) {
      s2.replaceChildren(createTypePill(tcType2, { size: 'lg' }));
    } else {
      s2.replaceChildren(el('span', '＋ 添加副属性（单属性）', 'tc-empty-slot'));
    }
    renderTypePicker();

    const activeTypes = tcType2 ? [tcType1, tcType2] : [tcType1];

    // 1. 攻击覆盖面（使用属性1或属性2攻击18个单属性时的最佳倍率）
    const atkBuckets = new Map([[2, []], [1, []], [0.5, []], [0, []]]);
    for (const defKey of GRID_ORDER) {
      const m1 = eff(tcType1, defKey);
      const m2 = tcType2 ? eff(tcType2, defKey) : -1;
      const best = Math.max(m1, m2);
      let tag = '';
      if (tcType2 && best === 2) {
        if (m1 === 2 && m2 === 2) tag = '双克';
        else if (m1 === 2) tag = TYPE_STYLE[tcType1].short;
        else tag = TYPE_STYLE[tcType2].short;
      }
      atkBuckets.get(best)?.push({ key: defKey, tag });
    }

    const atkWrap = $('tc-atk-rows');
    atkWrap.replaceChildren();
    const atkOrder = tcShowAllAtk
      ? [[2, 'atk-good'], [1, 'neutral'], [0.5, 'atk-bad'], [0, 'immune']]
      : [[2, 'atk-good']];
    let hasAnyAtk = false;
    for (const [mult, tone] of atkOrder) {
      const list = atkBuckets.get(mult) || [];
      if (!list.length) continue;
      hasAnyAtk = true;
      atkWrap.append(renderMultRow(mult, list, tone));
    }
    if (!hasAnyAtk) {
      atkWrap.append(el('p', '当前属性组合对所有单属性均没有 ×2 效果绝佳（例如纯一般属性）。可勾选「显示全部倍率」查看等倍与抵抗详情。', 'section-sub'));
    }
    $('tc-atk-summary').textContent = `可克制 ${atkBuckets.get(2).length} 种属性 · 等倍 ${atkBuckets.get(1).length} 种 · 被抵抗 ${atkBuckets.get(0.5).length} 种 · 无效 ${atkBuckets.get(0).length} 种`;

    // 2. 防守覆盖（承受 18 种属性攻击的倍率）
    const defBuckets = new Map([[0, []], [0.25, []], [0.5, []], [1, []], [2, []], [4, []]]);
    for (const atkKey of GRID_ORDER) {
      const m = effCombo(atkKey, activeTypes);
      defBuckets.get(m)?.push({ key: atkKey });
    }

    const defWrap = $('tc-def-rows');
    defWrap.replaceChildren();
    const defOrder = [
      [0, 'def-immune'],
      [0.25, 'def-resist'],
      [0.5, 'def-resist'],
      ...(tcShowNeutralDef ? [[1, 'neutral']] : []),
      [2, 'def-weak'],
      [4, 'def-weak4'],
    ];
    for (const [mult, tone] of defOrder) {
      const list = defBuckets.get(mult) || [];
      if (!list.length) continue;
      defWrap.append(renderMultRow(mult, list, tone));
    }
    const resistTotal = defBuckets.get(0.25).length + defBuckets.get(0.5).length;
    const weakTotal = defBuckets.get(2).length + defBuckets.get(4).length;
    $('tc-def-summary').textContent = `免疫 ${defBuckets.get(0).length} 项 · 抵抗 ${resistTotal} 项 · 等倍 ${defBuckets.get(1).length} 项 · 弱点 ${weakTotal} 项${defBuckets.get(4).length ? `（含 ${defBuckets.get(4).length} 个 4 倍弱点）` : ''}`;

    // 3. 联动展示拥有该属性组合的 1–5 世代宝可梦
    const id1 = typeByKey.get(tcType1).id;
    const id2 = tcType2 ? typeByKey.get(tcType2).id : null;
    const matches = pokemon.filter((p) => {
      if (!id2) return p.slots.length === 1 && p.slots[0] === id1;
      return p.slots.length === 2 && ((p.slots[0] === id1 && p.slots[1] === id2) || (p.slots[0] === id2 && p.slots[1] === id1));
    });
    const mTitle = $('tc-matches-title');
    mTitle.textContent = `拥有「${typeByKey.get(tcType1).name}${tcType2 ? ' + ' + typeByKey.get(tcType2).name : '（纯单属性）'}」的 1–6 世代宝可梦（共 ${matches.length} 只）`;
    const mGrid = $('tc-matches-grid');
    mGrid.replaceChildren();
    if (!matches.length) {
      mGrid.append(el('p', '第 1–6 世代（含超级进化）中尚无拥有此属性组合的宝可梦。', 'section-sub'));
    } else {
      for (const p of matches) {
        const btn = el('button', '', 'tc-match-card');
        btn.type = 'button';
        btn.onclick = () => openProfile(p.id);
        btn.append(createSprite(p.id, 'sm'), el('span', p.name, 'tc-match-name'));
        mGrid.append(btn);
      }
    }
  }

  function renderFullMatrix() {
    const tbl = $('tc-full-matrix');
    const order = [...PREVIEW_ROW1, ...PREVIEW_ROW2];
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    hr.append(el('th', '攻 \\ 防', 'mx-corner'));
    for (const dk of order) {
      const th = el('th', TYPE_STYLE[dk].short);
      th.style.background = TYPE_STYLE[dk].bg;
      th.style.color = TYPE_STYLE[dk].fg;
      th.title = typeByKey.get(dk).name;
      hr.append(th);
    }
    thead.append(hr);

    const tbody = document.createElement('tbody');
    for (const ak of order) {
      const tr = document.createElement('tr');
      const rth = el('th', TYPE_STYLE[ak].short, 'mx-row-head');
      rth.style.background = TYPE_STYLE[ak].bg;
      rth.style.color = TYPE_STYLE[ak].fg;
      rth.title = typeByKey.get(ak).name;
      tr.append(rth);
      for (const dk of order) {
        const m = eff(ak, dk);
        const td = el('td', m === 1 ? '' : (m === 0.5 ? '½' : String(m)));
        if (m === 2) td.className = 'mx-2';
        else if (m === 0.5) td.className = 'mx-half';
        else if (m === 0) td.className = 'mx-0';
        td.title = `${typeByKey.get(ak).name} → ${typeByKey.get(dk).name}：${formatMult(m)}`;
        tr.append(td);
      }
      tbody.append(tr);
    }
    tbl.replaceChildren(thead, tbody);
  }

  // ==================== 功能二：🎯 打击面计算器 ====================
  let covSelected = new Set(['dragon']); // 默认演示选「龙」，像图 2 一样开箱即看
  let covInclude1x = false;
  let covScope = 'final'; // 'final' (最终进化实战池) | 'all' (1-5世代全图鉴) | 'theory' (理论全部171种单双属性)
  let covFilterBucket = 'all'; // 'all' | 'blind' (<=0.5) | 'super' (>=2) | 'x4'
  const covExpandedKeys = new Set();

  // 预先整理 1–5 世代中实际出现的全部单/双属性组合映射
  function buildComboMap(scope) {
    const map = new Map();
    if (scope === 'theory') {
      // 18 单属性 + 153 双属性 = 171 种理论组合
      for (let i = 0; i < GRID_ORDER.length; i++) {
        const k1 = GRID_ORDER[i];
        map.set(k1, { keys: [k1], pokemon: [] });
        for (let j = i + 1; j < GRID_ORDER.length; j++) {
          const k2 = GRID_ORDER[j];
          map.set(`${k1}|${k2}`, { keys: [k1, k2], pokemon: [] });
        }
      }
      for (const p of pokemon) {
        const pKeys = p.slots.map((s) => typeById.get(s).key).sort((a, b) => GRID_ORDER.indexOf(a) - GRID_ORDER.indexOf(b));
        const ck = pKeys.join('|');
        if (map.has(ck)) map.get(ck).pokemon.push(p);
      }
      return [...map.values()];
    }

    const pool = scope === 'final' ? pokemon.filter((p) => p.finalEvolution) : pokemon;
    for (const p of pool) {
      const pKeys = p.slots.map((s) => typeById.get(s).key).sort((a, b) => GRID_ORDER.indexOf(a) - GRID_ORDER.indexOf(b));
      const ck = pKeys.join('|');
      if (!map.has(ck)) map.set(ck, { keys: pKeys, pokemon: [] });
      map.get(ck).pokemon.push(p);
    }
    return [...map.values()];
  }

  function setCoverageTypes(keys) {
    covSelected = new Set(keys.filter((k) => TYPE_STYLE[k]));
    covExpandedKeys.clear();
    renderCoverage();
  }

  const PRESETS = [
    { label: '冰 + 地', keys: ['ice', 'ground'] },
    { label: '斗 + 幽', keys: ['fighting', 'ghost'] },
    { label: '龙 + 火 + 地', keys: ['dragon', 'fire', 'ground'] },
    { label: '水 + 电 + 冰', keys: ['water', 'electric', 'ice'] },
    { label: '水 + 冰 + 恶', keys: ['water', 'ice', 'dark'] },
    { label: '岩 + 地', keys: ['rock', 'ground'] },
  ];

  function initCoverage() {
    // 6×3 勾选网格
    const grid = $('cov-type-grid');
    for (const k of GRID_ORDER) {
      const st = TYPE_STYLE[k];
      const t = typeByKey.get(k);
      const btn = el('button', '', 'cov-type-tile');
      btn.type = 'button';
      btn.dataset.type = k;
      btn.style.background = st.bg;
      btn.style.color = st.fg;
      btn.append(
        el('span', '', 'cov-check'),
        el('span', t.name, 'cov-tile-label')
      );
      btn.onclick = () => {
        if (covSelected.has(k)) covSelected.delete(k);
        else covSelected.add(k);
        renderCoverage();
      };
      grid.append(btn);
    }

    // 经典组合预设
    const preWrap = $('cov-presets');
    for (const pr of PRESETS) {
      const b = el('button', pr.label, 'btn compact');
      b.type = 'button';
      b.onclick = () => setCoverageTypes(pr.keys);
      preWrap.append(b);
    }
    const clearBtn = el('button', '清空所选', 'btn compact');
    clearBtn.type = 'button';
    clearBtn.onclick = () => setCoverageTypes([]);
    preWrap.append(clearBtn);

    $('cov-include-1x').onchange = (e) => {
      covInclude1x = e.target.checked;
      renderCoverage();
    };

    for (const btn of document.querySelectorAll('[data-cov-scope]')) {
      btn.onclick = () => {
        covScope = btn.dataset.covScope;
        covExpandedKeys.clear();
        for (const b of document.querySelectorAll('[data-cov-scope]')) b.classList.toggle('active', b === btn);
        renderCoverage();
      };
    }

    for (const btn of document.querySelectorAll('[data-cov-bucket]')) {
      btn.onclick = () => {
        covFilterBucket = btn.dataset.covBucket;
        for (const b of document.querySelectorAll('[data-cov-bucket]')) b.classList.toggle('active', b === btn);
        renderCoverage();
      };
    }

    $('cov-help-btn').onclick = () => $('cov-help-dialog').showModal();
    renderCoverage();
  }

  function effIconNode(m) {
    if (m >= 2) return el('span', '✓', 'cov-ico ico-2');
    if (m === 1) return el('span', '−', 'cov-ico ico-1');
    if (m > 0 && m < 1) return el('span', '✕', 'cov-ico ico-half');
    return el('span', '⊘', 'cov-ico ico-0');
  }

  function renderCoverage() {
    const atkKeys = GRID_ORDER.filter((k) => covSelected.has(k));

    // 更新 6×3 网格勾选态
    for (const tile of $('cov-type-grid').querySelectorAll('.cov-type-tile')) {
      const active = covSelected.has(tile.dataset.type);
      tile.classList.toggle('selected', active);
      tile.querySelector('.cov-check').textContent = active ? '✓' : '';
    }

    // 1. 打击面预览（9×2 表格，复刻图 2）
    const prevWrap = $('cov-preview-table');
    prevWrap.replaceChildren();
    const renderPreviewRow = (keys) => {
      const trH = document.createElement('tr');
      const trV = document.createElement('tr');
      for (const dk of keys) {
        const st = TYPE_STYLE[dk];
        const th = el('th', st.short);
        th.style.background = st.bg;
        th.style.color = st.fg;
        th.title = typeByKey.get(dk).name;
        trH.append(th);

        const td = document.createElement('td');
        if (!atkKeys.length) {
          td.append(el('span', '·', 'section-sub'));
        } else {
          const m = bestEff(atkKeys, [dk]);
          td.append(effIconNode(m));
          td.title = `攻击 ${typeByKey.get(dk).name} 最高倍率：${formatMult(m)}`;
        }
        trV.append(td);
      }
      prevWrap.append(trH, trV);
    };
    renderPreviewRow(PREVIEW_ROW1);
    renderPreviewRow(PREVIEW_ROW2);

    // 2. 组合列表与统计汇总
    const combos = buildComboMap(covScope);
    const listWrap = $('cov-combo-list');
    const summaryWrap = $('cov-stats-bar');
    listWrap.replaceChildren();

    if (!atkKeys.length) {
      summaryWrap.innerHTML = '<span class="section-sub">请在上方点击选择至少 1 种招式属性以计算打击覆盖面。</span>';
      listWrap.append(el('p', '尚未选择任何招式属性。', 'section-sub'));
      return;
    }

    // 统计全部宝可梦（或理论组合）的命中倍率分布
    const dist = { 4: 0, 2: 0, 1: 0, 0.5: 0, 0.25: 0, 0: 0 };
    const scoredCombos = combos.map((c) => {
      const m = bestEff(atkKeys, c.keys);
      const weight = covScope === 'theory' ? 1 : c.pokemon.length;
      if (dist[m] !== undefined) dist[m] += weight;
      return { ...c, mult: m, comboKey: c.keys.join('|') };
    });

    const totalCount = Object.values(dist).reduce((a, b) => a + b, 0) || 1;
    const unit = covScope === 'theory' ? '种组合' : '只宝可梦';
    const superN = dist[4] + dist[2];
    const resistN = dist[0.5] + dist[0.25];
    const pct = (n) => (n / totalCount * 100).toFixed(1) + '%';

    summaryWrap.innerHTML = `
      <div class="cov-stat-nums">
        <span class="cov-stat-pill st-super">克制 (×4/×2)：<strong>${superN}</strong> ${unit} (${pct(superN)})</span>
        <span class="cov-stat-pill st-neutral">等倍 (×1)：<strong>${dist[1]}</strong> ${unit} (${pct(dist[1])})</span>
        <span class="cov-stat-pill st-resist">抵抗 (×½/×¼)：<strong>${resistN}</strong> ${unit} (${pct(resistN)})</span>
        <span class="cov-stat-pill st-immune">无效 (×0)：<strong>${dist[0]}</strong> ${unit} (${pct(dist[0])})</span>
      </div>
      <div class="bar-bg" style="height:10px;margin-top:8px;">
        <div class="bar-seg" style="width:${(superN / totalCount * 100).toFixed(2)}%;background:#22c55e;" title="克制"></div>
        <div class="bar-seg" style="width:${(dist[1] / totalCount * 100).toFixed(2)}%;background:#eab308;" title="等倍"></div>
        <div class="bar-seg" style="width:${(resistN / totalCount * 100).toFixed(2)}%;background:#ef4444;" title="抵抗"></div>
        <div class="bar-seg" style="width:${(dist[0] / totalCount * 100).toFixed(2)}%;background:#64748b;" title="无效"></div>
      </div>
    `;

    // 过滤与排序：优先从低倍率到高倍率（×0 -> ×¼ -> ×½ -> ×1 -> ×2 -> ×4），快速暴露盲点
    let visible = scoredCombos.filter((c) => {
      if (covFilterBucket === 'blind') return c.mult <= 0.5;
      if (covFilterBucket === 'super') return c.mult >= 2;
      if (covFilterBucket === 'x4') return c.mult === 4;
      if (!covInclude1x && c.mult === 1) return false;
      return true;
    });

    // 若选的是“全部”且关闭了 1 倍，优先排盲点，再排克制
    visible.sort((a, b) => a.mult - b.mult || b.pokemon.length - a.pokemon.length);

    $('cov-list-count').textContent = `当前列出 ${visible.length} 组属性组合（点击任意行展开对应 1–6 世代宝可梦）`;

    if (!visible.length) {
      listWrap.append(el('p', '当前筛选条件下没有属性组合（非常棒，可能意味着该档位无盲点！）。', 'section-sub'));
      return;
    }

    for (const item of visible) {
      const card = el('div', '', 'cov-combo-card');
      const expanded = covExpandedKeys.has(item.comboKey);

      const head = el('button', '', 'cov-combo-head');
      head.type = 'button';
      head.setAttribute('aria-expanded', String(expanded));

      const left = el('div', '', 'cov-combo-types');
      left.append(createTypePill(item.keys[0]));
      if (item.keys[1]) {
        left.append(el('span', '+', 'cov-plus'), createTypePill(item.keys[1]));
      } else {
        left.append(el('span', '单属性', 'cov-single-tag'));
      }

      const right = el('div', '', 'cov-combo-right');
      const countText = item.pokemon.length ? `${item.pokemon.length} 只` : '6代前无';
      right.append(el('span', countText, 'cov-poke-cnt'));

      const tone = item.mult === 0 ? 'mult-0'
        : item.mult < 1 ? 'mult-low'
        : item.mult === 1 ? 'mult-1'
        : item.mult === 4 ? 'mult-4' : 'mult-2';
      right.append(el('span', formatMult(item.mult), 'cov-mult-badge ' + tone));
      right.append(el('span', expanded ? '▾' : '›', 'cov-chevron'));

      head.append(left, right);
      head.onclick = () => {
        if (covExpandedKeys.has(item.comboKey)) covExpandedKeys.delete(item.comboKey);
        else covExpandedKeys.add(item.comboKey);
        renderCoverage();
      };
      card.append(head);

      if (expanded) {
        const body = el('div', '', 'cov-combo-body');
        if (!item.pokemon.length) {
          body.append(el('span', '第 1–6 世代中暂无此属性组合的宝可梦。', 'section-sub'));
        } else {
          for (const p of item.pokemon) {
            const pb = el('button', '', 'tc-match-card');
            pb.type = 'button';
            pb.onclick = () => openProfile(p.id);
            pb.append(createSprite(p.id, 'sm'), el('span', p.name, 'tc-match-name'));
            body.append(pb);
          }
        }
        card.append(body);
      }
      listWrap.append(card);
    }
  }

  // 暴露联动方法给宝可梦详情弹窗调用
  window.PCTypeTools = {
    inspectPokemonTypes(entry) {
      const k1 = typeById.get(entry.slots[0])?.key;
      const k2 = entry.slots[1] ? typeById.get(entry.slots[1])?.key : '';
      setTypeChartTypes(k1, k2);
      switchTab('tab-typechart');
      showToast(`已载入 ${entry.name} 的属性攻防覆盖表`);
    },
    inspectPokemonCoverage(entry) {
      const moves = weightData.profiles[entry.id]?.[4] || [];
      // 取该宝可梦 100 级招式池中有效威力最高的不同属性（最多前 4 个）
      const bestByType = new Map();
      for (const [tk, statIdx, power, acc] of moves) {
        const effPow = power * acc / 100 * (entry.slots.includes(typeByKey.get(tk)?.id) ? 1.5 : 1) * (entry.stats[statIdx] || 1);
        if ((bestByType.get(tk) ?? 0) < effPow) bestByType.set(tk, effPow);
      }
      const topTypes = [...bestByType.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([tk]) => tk);
      setCoverageTypes(topTypes.length ? topTypes : entry.slots.map((s) => typeById.get(s).key));
      switchTab('tab-coverage');
      showToast(`已载入 ${entry.name} 最强 ${topTypes.length} 系招式打击面`);
    },
  };

  initTypeChart();
  initCoverage();
})();
