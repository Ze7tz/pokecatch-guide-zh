'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

// 1. Check all files referenced in index.html & collect all HTML IDs
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  const cleanRef = m[1].split(/[?#]/)[0];
  if (!cleanRef || /^(https?:|data:|mailto:|javascript:)/i.test(cleanRef)) continue;
  const p = path.join(root, cleanRef);
  if (!fs.existsSync(p)) throw new Error('Missing referenced file: ' + m[1]);
}
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));

// Check every $('id') in app.js, type-tools.js, box-dispatch.js, daily-dispatch.js, and story-guide.js exists in index.html
for (const fname of ['js/app.js', 'js/story-guide.js', 'js/raids.js', 'js/daycare.js', 'js/type-tools.js', 'js/box-dispatch.js', 'js/daily-dispatch.js']) {
  const srcCode = fs.readFileSync(path.join(root, fname), 'utf8');
  const missingIds = [...new Set([...srcCode.matchAll(/\$\('([^']+)'\)/g)].map(m => m[1]))].filter(id => !htmlIds.has(id));
  if (missingIds.length) throw new Error('Missing DOM IDs referenced in ' + fname + ': ' + missingIds.join(', '));
  new vm.Script(srcCode, { filename: fname });
}

// 2. Execute all JS data & scoring scripts in a clean sandbox
const sandbox = { window: {}, console };
sandbox.window = sandbox;
for (const f of ['js/data-dex.js', 'js/data-weights.js', 'js/data-engine.js', 'js/data-farm.js', 'js/data-berries.js', 'js/data-raids.js', 'js/raids.js', 'js/data-underground.js', 'js/underground-guide.js', 'js/scoring.js', 'js/data-themes.js', 'js/data-guides.js', 'js/data-story.js', 'js/training.js', 'js/daycare.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
}

// 3. Validate guide IDs and all active guide assets (zero orphan assets!)
const dexMap = new Map(sandbox.PC_DEX.map(d => [d[0], d]));
const g = sandbox.PC_GUIDES;
const allGuideKeys = Object.keys(g);
const usedAssets = new Set();
for (const k of allGuideKeys) {
  if (!g[k]?.image) continue;
  if (!fs.existsSync(path.join(root, g[k].image))) throw new Error('Missing image: ' + g[k].image);
  usedAssets.add(path.basename(g[k].image));
}
const diskAssets = fs.readdirSync(path.join(root, 'assets'));
const orphanAssets = diskAssets.filter(f => !usedAssets.has(f));
if (orphanAssets.length) throw new Error('Orphan assets found in assets/: ' + orphanAssets.join(', '));

// Verify all data-lightbox keys in index.html exist in app.js LIGHTBOX_MAP
const appCode = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
for (const m of html.matchAll(/data-lightbox="([^"]+)"/g)) {
  if (!new RegExp('\\b' + m[1] + '\\s*:').test(appCode)) {
    throw new Error('Missing LIGHTBOX_MAP key: ' + m[1]);
  }
}

// Validate every Pokémon ID referenced across all guides
const assertDexId = (id, ctx) => {
  if (!dexMap.has(id)) throw new Error(`Missing Pokémon ID ${id} in ${ctx}`);
};

const legIds = new Set();
for (const t of g.legendaryTiers.tiers) {
  for (const it of t.items) {
    assertDexId(it.id, 'legendaryTiers');
    if (legIds.has(it.id)) throw new Error('Duplicate legendary ID: ' + it.id);
    legIds.add(it.id);
  }
}
for (const it of [...g.megaTop20.items, ...g.megaTop20.nextUp, ...(g.megaTop20.bestUnderground || []), ...(g.megaTop20.bestElite || [])]) assertDexId(it.id, 'megaTop20');
for (const t of (g.megaTop20.tiers || [])) for (const it of t.items) assertDexId(it.id, 'megaTop20.tiers');
for (const it of (g.arceusGuide.shieldBestSix || [])) assertDexId(it.id, 'arceusGuide.shieldBestSix');
for (const tm of g.arceusGuide.teams) for (const mid of tm.members) assertDexId(mid, 'arceusGuide.teams');
for (const s of g.investmentTiers.sections) for (const it of s.items) assertDexId(it.id, 'investmentTiers');
for (const z of g.undergroundGuide.zones) for (const it of [...z.best, ...z.noLeg]) assertDexId(it.id, 'undergroundGuide');
for (const z of g.undergroundGuideRank5.zones) {
  for (const it of [...z.best, ...z.noLeg, ...(z.bestMega || [])]) assertDexId(it.id, 'undergroundGuideRank5');
}
for (const z of g.undergroundOneMap.zones) {
  for (const tm of z.teams) {
    for (const m of tm.members) {
      assertDexId(m.id, 'undergroundOneMap.' + z.key);
      if (m.alt) assertDexId(m.alt.id, 'undergroundOneMap.alt.' + z.key);
    }
  }
}
for (const [pk, pr] of Object.entries(g.undergroundOneMap.presets || {})) {
  const owned = new Set();
  for (const z of g.undergroundOneMap.zones) {
    const tm = pr.overrides?.[z.key] ? { ...z.teams[0], ...pr.overrides[z.key] } : z.teams[0];
    let megas = 0, borrows = 0;
    for (const m of tm.members) {
      assertDexId(m.id, `undergroundOneMap.presets.${pk}.${z.key}`);
      if (m.alt) assertDexId(m.alt.id, `undergroundOneMap.presets.${pk}.alt.${z.key}`);
      if (dexMap.get(m.id)[14]) megas++;
      if (m.borrow) { borrows++; continue; }
      if (owned.has(m.id)) throw new Error(`Duplicate owned Pokémon #${m.id} in preset ${pk} (${z.key})`);
      owned.add(m.id);
    }
    if (megas > 1 || borrows > 1) throw new Error(`Illegal mega/borrow count in preset ${pk} (${z.key})`);
  }
}
for (const st of g.megaStoneFinder.story) for (const id of st.ids) assertDexId(id, 'megaStoneFinder.story');
for (const arr of [g.megaStoneFinder.wildDrops, g.megaStoneFinder.raids, g.megaStoneFinder.mapSpots, g.megaStoneFinder.goalsAndOther, g.megaStoneFinder.azIndex]) {
  for (const it of arr) assertDexId(it.id, 'megaStoneFinder');
}
for (const tr of g.tastesGuide.furfrouTrims) assertDexId(tr.id, 'tastesGuide.furfrouTrims');
for (const bid of g.shinyLegendaryMegaRaids.bosses) assertDexId(bid, 'shinyLegendaryMegaRaids.bosses');
for (const sec of g.shinyLegendaryMegaRaids.sections) {
  for (const t of sec.tiers) {
    for (const it of t.items) assertDexId(it.id, 'shinyLegendaryMegaRaids.' + sec.key);
  }
}

// 4. Test scoring engine across all forms & 5 rarities
const pokemon = sandbox.PC_DEX.map(([id, zh, en, fr, slug, gen, slots, stats, finalEvo, gemRarity, spriteBounds, baseId, legendary, spriteId, isMega]) => ({
  id, name: zh, en, generation: gen, slots, stats, finalEvolution: Boolean(finalEvo), gemRarity,
  baseId: baseId ?? undefined, legendary: Boolean(legendary), spriteId: spriteId ?? undefined, isMega: Boolean(isMega),
}));
const pokeMap = new Map(pokemon.map(p => [p.id, p]));
for (const p of pokemon) {
  const base = p.baseId ? pokeMap.get(p.baseId) : null;
  p.regionGen = Math.max(1, Math.min(6, (base ? base.generation : p.generation) || 1));
}
// Verify dynamic regional shiny bonus (Legendaries + Mega base-region)
sandbox.PCScoring.setShinyConfig({ mode: 'shinydex', shinyDexPct: [70, 60, 60, 60, 70, 20] });
const wkInfo = sandbox.PCScoring.getShinyInfo(pokeMap.get(64602)); // White Kyurem (Legendary, Unova 70% -> +14%)
const mgInfo = sandbox.PCScoring.getShinyInfo(pokeMap.get(74451)); // Mega Garchomp (Mega, Sinnoh 60% -> +12%)
if (wkInfo.bonusPct !== 14) throw new Error('Expected White Kyurem shiny bonus +14%, got +' + wkInfo.bonusPct + '%');
if (mgInfo.bonusPct !== 12 || mgInfo.regionGen !== 4) throw new Error('Expected Mega Garchomp Sinnoh +12%, got gen=' + mgInfo.regionGen + ' +' + mgInfo.bonusPct + '%');
sandbox.PCScoring.setShinyConfig({ mode: 'shinydex', shinyDexPct: [50, 50, 50, 50, 50, 50] });
const typeKeys = new Map([[4,'poison'],[13,'electric'],[7,'bug'],[18,'fairy'],[9,'steel'],[14,'psychic'],[8,'ghost'],[11,'water'],[5,'ground'],[17,'dark'],[2,'fighting'],[3,'flying'],[12,'grass'],[16,'dragon'],[10,'fire'],[15,'ice'],[1,'normal'],[6,'rock']]);
const rarities = ['supreme', 'legendary', 'rare', 'uncommon', 'common'];

const resByScope = {};
for (const scope of ['boss', 'underground', 'tower']) {
  resByScope[scope] = sandbox.PCScoring.buildWeightedRankings(scope, sandbox.PCScoring.defaultWeights[scope], pokemon, sandbox.PC_WEIGHT_DATA, typeKeys, rarities);
  const top3 = [...resByScope[scope].scores.entries()].sort((a, b) => b[1].rating - a[1].rating).slice(0, 3).map(([id, r]) => dexMap.get(id)[1] + '(' + r.rating.toFixed(1) + ')');
  console.log(scope.toUpperCase(), 'Top 3:', top3.join(', '));
}

const eligible = pokemon.filter(p => p.finalEvolution && resByScope.underground.scores.has(p.id));
const teams = sandbox.PCScoring.allocateUndergroundTeams(eligible, resByScope.underground.scores);
const speciesUsed = new Set(teams.flat().map(x => x.entry.baseId ?? x.entry.id));

// 5. Regression check: PCBox.computeOptimalDispatch must pick top high-ID Legendaries/Megas even when PC box has 40+ low-ID Gen 1 Pokémon
const mkStubEl = () => {
  const node = {
    style: { setProperty() {} },
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    options: [],
    add(opt) { this.options.push(opt); },
    append() {},
    appendChild(c) { return c; },
    replaceChildren() {},
    addEventListener() {},
    querySelector() { return mkStubEl(); },
    querySelectorAll() { return []; },
    scrollIntoView() {},
    showModal() {},
    close() {},
    hidden: false,
    disabled: false,
    checked: false,
    value: '',
    textContent: '',
    innerHTML: '',
  };
  return node;
};
const domEls = new Map();
const mockBox = {};
for (const p of pokemon.filter(x => x.generation === 1 && x.finalEvolution).slice(0, 40)) {
  mockBox[p.id] = { n: { rank: 0 } };
}
for (const id of [382, 73821, 383, 483, 484, 643, 644, 64601, 64602, 716, 717, 74451, 71811, 73761, 74601, 72481]) {
  mockBox[id] = { s: { rank: 5 } };
}
// v0.6.401 Arceus 1/day per-shininess regression: add 3 Shiny Arceus forms + 2 Normal Arceus forms
for (const aid of [49301, 49316, 49317]) mockBox[aid] = { s: { rank: 5 }, n: { rank: 5 } };
mockBox[103] = { s: { rank: 5 } }; // Exeggutor shiny ★5 (trap candidate for 1-opt saddle point in Volcanic)
const mockStorage = new Map([
  ['pokecatch-zh-box-v2', JSON.stringify(mockBox)],
  ['pokecatch-zh-shinydex-v1', JSON.stringify([80, 80, 80, 80, 80, 80])],
]);
const typesArr = [...typeKeys.entries()].map(([id, key]) => ({ id, key, name: key, color: '#888' }));
sandbox.document = {
  getElementById: (id) => {
    if (!domEls.has(id)) domEls.set(id, mkStubEl());
    return domEls.get(id);
  },
  querySelectorAll: () => [],
  createElement: () => mkStubEl(),
};
sandbox.Option = function (text, value) { return { text, value }; };
sandbox.localStorage = {
  getItem: (k) => mockStorage.get(k) ?? null,
  removeItem: (k) => mockStorage.delete(k),
  setItem: (k, v) => mockStorage.set(k, String(v)),
};
sandbox.setTimeout = () => 0;
sandbox.PCApp = {
  TYPES: typesArr,
  typeById: new Map(typesArr.map(t => [t.id, t])),
  typeByKey: new Map(typesArr.map(t => [t.key, t])),
  pokemon: pokemon.map(p => ({ ...p, search: `${p.name} ${p.en}`.toLowerCase() })),
  pokemonById: pokeMap,
  weightData: sandbox.PC_WEIGHT_DATA,
  guides: sandbox.PC_GUIDES,
  createSprite: (id, size = '') => {
    if (typeof id !== 'number' || !pokeMap.has(id)) {
      throw new Error('createSprite expects valid numeric Pokémon ID, got: ' + String(id));
    }
    if (size && !['xs', 'sm', 'lg'].includes(size)) {
      throw new Error('createSprite expects size class ""|"xs"|"sm"|"lg", got: ' + String(size));
    }
    return mkStubEl();
  },
  openProfile() {},
  switchTab() {},
  showToast() {},
};
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/box-dispatch.js'), 'utf8'), sandbox, { filename: 'js/box-dispatch.js' });
const dispatchRes = sandbox.PCBox.computeOptimalDispatch(['volcanic', 'tunnels', 'flooded', 'ancient'], 3);
const allPicks = dispatchRes.teams.flatMap(t => t.picks);
if (allPicks.length !== 12) throw new Error('Expected 12 dispatched picks, got ' + allPicks.length);
const newThemesRes = sandbox.PCBox.computeOptimalDispatch(['lush', 'frozen', 'industrial', 'hideout'], 3);
if (newThemesRes.teams.flatMap(t => t.picks).length !== 12) throw new Error('Expected 12 picks across v0.6.35 new themes');
const newThemesRes2 = sandbox.PCBox.computeOptimalDispatch(['meteor', 'ossuary'], 3);
if (newThemesRes2.teams.flatMap(t => t.picks).length !== 6) throw new Error('Expected 6 picks across meteor+ossuary');
const highRankPicked = allPicks.filter(p => p.unit.rank === 5).length;
if (highRankPicked < 10) {
  throw new Error(`Dispatch regression: only ${highRankPicked}/12 picks are ★5 powerhouses (picked IDs: ${allPicks.map(p => p.unit.id).join(',')})`);
}
// Verify v0.6.401 Arceus 1/day per-shininess & max 1 Arceus per team across all 4 bays
const isArc = (id) => id === 493 || (id >= 49301 && id <= 49317);
let arcS = 0, arcN = 0;
for (const t of dispatchRes.teams) {
  const tArcs = t.picks.filter(p => isArc(p.unit.id));
  if (tArcs.length > 1) throw new Error('Illegal >1 Arceus in single Underground team: ' + tArcs.map(x => x.unit.unitKey).join(','));
  for (const a of tArcs) { if (a.unit.shiny) arcS++; else arcN++; }
}
if (arcS > 1 || arcN > 1) throw new Error(`Arceus 1/day violation across 4 bays: shiny=${arcS}, normal=${arcN}`);
const avgSimFloor = dispatchRes.teams.reduce((s, t) => s + (t.sim?.avg || 0), 0) / dispatchRes.teams.length;
const volcOnly = sandbox.PCBox.computeOptimalDispatch(['volcanic'], 3).teams[0];
const volcIds = volcOnly.picks.map(p => p.unit.id);
if (volcIds.includes(103) || (volcOnly.sim?.avg || 0) < 340) {
  throw new Error('Volcanic optimal team fell into weak trap: ' + volcIds.join(',') + ' avg=' + (volcOnly.sim?.avg || 0));
}
console.log('Box dispatch check: 4 teams (12/12 picks, ★5 powerhouses:', highRankPicked + '/12) | Avg sim floor:', avgSimFloor.toFixed(1), '| New 6 themes OK (Lush avg:', (newThemesRes.teams[0].sim?.avg || 0).toFixed(1) + 'F) | Volcanic solo:', volcOnly.picks.map(p => p.unit.entry.name).join('+') + '(' + volcOnly.sim.avg.toFixed(1) + 'F)');

// 6. Regression check: pc-box-1 import + Daily Activity (CandyRun 6-mon + BlocBoss 10-mon)
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/daily-dispatch.js'), 'utf8'), sandbox, { filename: 'js/daily-dispatch.js' });
const samplePcBox1 = {
  format: 'pc-box-1',
  mons: [
    { id: 382, level: 100, rank: 5, shiny: true, up: { spa: 20 }, h: 'atk', ban: ['body-slam'] },
    { id: 382, level: 40, rank: 0, shiny: true, up: {}, h: '', ban: [] }, // weaker duplicate must be ignored
    { id: 64602, level: 100, rank: 5, shiny: true, up: { spa: 15 }, h: 'atk', ban: [] },
    { id: 644, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 643, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 483, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 74451, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 71811, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 74481, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 383, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 250, level: 100, rank: 5, shiny: false, up: {}, h: '', ban: [] },
    { id: 716, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 717, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
    { id: 462, level: 100, rank: 5, shiny: true, up: {}, h: '', ban: [] },
  ],
  shinyDex: [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, // 15/146 Kanto = 10%
    20101, // Unown alt form -> #201 Johto (1/94 = 1%)
    650, 651, 652, 653, 654, 66603, 68101, // 5 base + 2 alt forms (Vivillon Fancy/Elegant + Aegislash Blade) = 7/66 Kalos = 10%
  ],
};
const impInfo = sandbox.PCBox.importBoxPayload(samplePcBox1);
if (
  impInfo.totalUnique !== 13 ||
  impInfo.withTaste !== 2 ||
  impInfo.withBan !== 1 ||
  impInfo.autoPct[0] !== 10 ||
  impInfo.autoPct[1] !== 1 ||
  impInfo.autoPct[5] !== 10
) {
  throw new Error('pc-box-1 import check failed: ' + JSON.stringify(impInfo));
}
const candyRes = sandbox.PCDaily.computeCandyTeam('normal', 721, false, 8);
if (candyRes.picks.length !== 6 || !candyRes.sim || candyRes.sim.avg < 60) {
  throw new Error('Candy Factory check failed: picks=' + candyRes.picks.length + ' avg=' + candyRes.sim?.avg);
}
const blocRes = sandbox.PCDaily.computeBlocBossTeam(143, 'atk', false, 6);
if (!blocRes.sim || blocRes.sim.members.length !== 10 || blocRes.sim.avgDmg <= 0) {
  throw new Error('Bloc Boss check failed: members=' + blocRes.sim?.members?.length + ' dmg=' + blocRes.sim?.avgDmg);
}
console.log('Daily dispatch check: pc-box-1 OK | Candy(Normal):', candyRes.picks.map(p => p.unit.entry.name).join('+') + ' (~' + candyRes.sim.avg.toFixed(1) + 'F) | Bloc(卡比兽): ' + blocRes.sim.medStepLabel + ' (' + Math.round(blocRes.sim.avgDmg / 1e4) + '万)');

vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-scorer.js'), 'utf8'), {
  site: sandbox, typeKeys, candyRes, blocRes, assert: require('node:assert/strict'), console,
}, { filename: 'scripts/verify-scorer.js', timeout: 30000 });

vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-daily.js'), 'utf8'), {
  site: sandbox, storage: mockStorage, typeKeys, candyRes, blocRes, assert: require('node:assert/strict'), console,
}, { filename: 'scripts/verify-daily.js', timeout: 30000 });

vm.runInNewContext(fs.readFileSync(path.join(root,'scripts/verify-combat.js'),'utf8'), {
  site:sandbox, storage:mockStorage, typeKeys, assert:require('node:assert/strict'), console,
}, {filename:'scripts/verify-combat.js',timeout:15000});

vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-raids.js'), 'utf8'), {
  site: sandbox, storage: mockStorage, typeKeys, assert: require('node:assert/strict'), console,
}, { filename: 'scripts/verify-raids.js', timeout: 10000 });

vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-daycare.js'), 'utf8'), {
  site: sandbox, storage: mockStorage, assert: require('node:assert/strict'), console,
}, { filename: 'scripts/verify-daycare.js', timeout: 10000 });

vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-training.js'), 'utf8'), {
  site: sandbox, storage: mockStorage, assert: require('node:assert/strict'), console,
}, { filename: 'scripts/verify-training.js', timeout: 10000 });

// 限时运行，出现同步死循环时直接使 CI 失败。
vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-p0.js'), 'utf8'), {
  site: sandbox, storage: mockStorage, typeKeys, assert: require('node:assert/strict'), console,
}, { filename: 'scripts/verify-p0.js', timeout: 30000 });

vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-underground.js'), 'utf8'), {
  site: sandbox, storage: mockStorage, typeKeys, assert: require('node:assert/strict'), console,
}, { filename: 'scripts/verify-underground.js', timeout: 30000 });

// 7. Regression check: 🧭 Region Progression (data-story.js + story-guide.js)
const storyRaw = fs.readFileSync(path.join(root, 'js/data-story.js'), 'utf8');
if (/高级球|超级球/.test(storyRaw)) {
  throw new Error('data-story.js must not reference non-existent 高级球/超级球 (PokéCatch uses 金色蔓莓果)');
}
const sd = sandbox.PC_STORY_DATA;
if (!sd || !sd.regions) throw new Error('PC_STORY_DATA missing');
for (const [rk, reg] of Object.entries(sd.regions)) {
  for (const s of reg.starters) { assertDexId(s.baseId, `story.${rk}.starter`); assertDexId(s.finalId, `story.${rk}.starter`); }
  if (reg.secondStarters) for (const s of reg.secondStarters.choices) { assertDexId(s.baseId, `story.${rk}.starter2`); assertDexId(s.finalId, `story.${rk}.starter2`); }
  if (reg.fossilChoice) for (const o of reg.fossilChoice.options) { assertDexId(o.baseId, `story.${rk}.fossil`); assertDexId(o.finalId, `story.${rk}.fossil`); }
  for (const p of reg.pool) {
    assertDexId(p.finalId, `story.${rk}.pool`);
    if ((pokeMap.get(p.finalId)?.generation || 1) > reg.gen) {
      throw new Error(`Cross-gen leak in ${rk}.pool: #${p.finalId} (Gen ${pokeMap.get(p.finalId)?.generation}) > Gen ${reg.gen}`);
    }
    for (const sid of p.subs || []) {
      assertDexId(sid, `story.${rk}.sub`);
      if ((pokeMap.get(sid)?.generation || 1) > reg.gen) {
        throw new Error(`Cross-gen leak in ${rk}.sub: #${sid} (Gen ${pokeMap.get(sid)?.generation}) > Gen ${reg.gen}`);
      }
    }
  }
  for (const ch of reg.chapters) {
    for (const [bid] of ch.boss?.team || []) assertDexId(bid, `story.${rk}.ch${ch.ch}.boss`);
    for (const w of ch.wildHighlights || []) {
      assertDexId(w.catchId, `story.${rk}.wild`);
      assertDexId(w.finalId, `story.${rk}.wild`);
      if ((pokeMap.get(w.finalId)?.generation || 1) > reg.gen) {
        throw new Error(`Cross-gen leak in ${rk}.ch${ch.ch}.wildHighlights: #${w.finalId} > Gen ${reg.gen}`);
      }
    }
  }
}
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/story-guide.js'), 'utf8'), sandbox, { filename: 'js/story-guide.js' });
vm.runInNewContext(fs.readFileSync(path.join(root, 'scripts/verify-story.js'),'utf8'), {
  site:sandbox, storage:mockStorage, typeKeys, assert:require('node:assert/strict'), console,
}, {filename:'scripts/verify-story.js',timeout:60000});
let storyChecked = 0;
for (const rk of ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos']) {
  const reg = sd.regions[rk];
  for (const st of reg.starters) {
    const recF = sandbox.PCStory.getRecommendedFossil(rk, st.baseId);
    if (reg.fossilChoice && (!recF || !reg.fossilChoice.options.some(o => o.key === recF.key))) {
      throw new Error(`Invalid fossil recommendation for ${rk} starter ${st.baseId}`);
    }
    for (const budget of [false, true]) {
      const tl = sandbox.PCStory.buildProgressionTimeline(rk, st.baseId, recF?.key || null, 4, budget);
      if (tl.length !== reg.chapters.length) throw new Error(`Story timeline length mismatch in ${rk}`);
      const lastLeague = tl.filter(x => x.ch.league).pop() || tl[tl.length - 1];
      if (!lastLeague.team.some(m => m.finalId === st.finalId)) {
        throw new Error(`Starter ${st.finalId} dropped from ${rk} team!`);
      }
      if (reg.fossilChoice) {
        const fOpt = reg.fossilChoice.options.find(o => o.key === recF.key);
        if (!lastLeague.team.some(m => m.finalId === fOpt.finalId)) {
          throw new Error(`Fossil ${fOpt.finalId} missing from ${rk} league team!`);
        }
      }
      for (const it of tl) {
        for (const m of it.team) {
          if ((pokeMap.get(m.stage.currentId)?.generation || 1) > reg.gen || (pokeMap.get(m.finalId)?.generation || 1) > reg.gen) {
            throw new Error(`Cross-gen team member #${m.stage.currentId}/#${m.finalId} leaked into ${rk} (Gen ${reg.gen}) Ch${it.ch.ch}`);
          }
          if (budget && !m.locked && m.acq?.isRare) {
            throw new Error(`Budget mode leaked rare mon #${m.finalId} in ${rk} Ch${it.ch.ch}`);
          }
          if (!budget && !m.locked && m.acq?.isRare && m.subs.length === 0) {
            throw new Error(`Rare mon #${m.finalId} in ${rk} Ch${it.ch.ch} has no budget substitute`);
          }
        }
        // Verify 0 phantom Lv.100 move claims in boss matchup!
        if (it.boss?.team?.length) {
          const mu = sandbox.PCStory.analyzeBossMatchup(it.team, it.boss, it.ch.cap, it.ch.gauntlet);
          for (const c of mu?.counters || []) {
            const curId = c.member.stage.currentId;
            for (const b of c.beats) {
              const move = sd.learnMoves[curId].find(r=>r[4]===b.move.mv);
              if (!move || move[0]>it.ch.cap || move[1]!==b.move.type || move[6]!==b.move.power)
                throw new Error('Unavailable story move: '+curId+' '+b.move.mv);
              const eTypes = (pokeMap.get(b.eid)?.slots || []).map(sid => typeKeys.get(sid)).filter(Boolean);
              const row = sandbox.PC_WEIGHT_DATA.chart[move[1]];
              const mult = eTypes.reduce((v,t)=>v*(row[t]??1),1);
              if (mult < 2 || mult !== b.bestHit) {
                throw new Error(`Phantom move counter in ${rk} Ch${it.ch.ch}(Lv.${it.ch.cap}): #${curId} vs #${b.eid}`);
              }
            }
          }
        }
      }
      storyChecked++;
    }
  }
}
console.log('Story guide check: 6 regions (102 chapters) × 3 starters × 2 modes =', storyChecked, 'progression paths verified (0 rare leaks, 0 missing substitutes, 0 phantom Lv.100 moves, 0 cross-gen leaks)');

console.log('Underground Hungarian teams:', teams.map(t => t.length).join('/'), '| Unique species:', speciesUsed.size);
console.log('Total forms:', pokemon.length, '| Moves:', Object.keys(sandbox.PC_MOVE_ZH).length, '| Megas:', pokemon.filter(p => p.isMega).length, '| Supreme:', pokemon.filter(p => p.gemRarity === 'supreme').length);
console.log('Guides:', allGuideKeys.length, '| Active assets:', diskAssets.length, '(0 orphans) | DOM IDs & Lightbox: 0 missing');
// 在独立 VM 中绑定实际页面事件，所有写入都只到内存。
function verifyScorerControls() {
  const assert = require('node:assert/strict');
  const key = 'pokecatch-zh-offline-v1';
  const memory = new Map([[key, JSON.stringify({ weights: { underground: [2,1,1,1,1,1] }, overrides: {} })]]);
  const nodes = new Map();
  const make = () => ({
    ...mkStubEl(), children: [], attrs:{}, handlers:{}, prepend() {},
    setAttribute(k,v) { this.attrs[k]=String(v); }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(k,fn) { this.handlers[k]=fn; }, focus() { this.onfocus?.(); },
    append(...args) { this.children.push(...args); },
    appendChild(child) { this.append(child); return child; },
    replaceChildren(...args) { this.children = args; },
    showModal() { this.open = true; }, close() { this.open = false; },
  });
  const byId = id => {
    if (!nodes.has(id)) nodes.set(id, make());
    return nodes.get(id);
  };
  let refreshes = 0;
  const ui = {
    ...sandbox, document: { ...sandbox.document, getElementById: byId, documentElement: make(),
      addEventListener() {}, createElement: make },
    localStorage: {
      getItem: k => memory.get(k) ?? null, setItem: (k,v) => memory.set(k,v), removeItem: k => memory.delete(k),
    },
    PCBox: { syncDialogControls() {}, refreshOnWeightChange() { refreshes++; } },
    scrollTo() {},
    clearTimeout() {}, URLSearchParams, location: { search: '' },
  };
  ui.window = ui;
  ui.document.body = make();
  const dark = make();
  dark.dataset.themeVal = 'dark';
  byId('theme-switcher').querySelectorAll = () => [dark];
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/scoring.js'), 'utf8'), ui);
  vm.runInNewContext(appCode, ui, { filename: 'js/app.js', timeout: 30000 });
  const click = id => byId(id).onclick();
  vm.runInNewContext(fs.readFileSync(path.join(root,'js/type-tools.js'),'utf8'),ui,{filename:'js/type-tools.js'});
  const visit = name => ui.PCApp.switchTab('tab-' + name);
  assert.equal(byId('dex-grid').children.length,0);
  assert.equal(byId('leg-boss').options.length,0);
  assert.equal(byId('tc-full-matrix').children.length,0);
  assert.equal(byId('farm-loops-table').innerHTML,'');
  ui.PCApp.openProfile(25);
  assert.ok(byId('dlg-moves-list').children.length);
  byId('pokemon-dialog').close();
  assert.equal(byId('dex-grid').children.length,0);
  visit('typechart');
  visit('pokedex');
  vm.runInNewContext(fs.readFileSync(path.join(root,'scripts/verify-dex.js'),'utf8'),
    {ui,byId,assert,memory,htmlIds,console},{filename:'scripts/verify-dex.js',timeout:15000});
  const beforeCare=JSON.stringify([...memory]);
  visit('mega');
  assert.equal(byId('leg-boss').options.length,0);
  visit('legendary');
  visit('mega');
  visit('legendary');
  assert.equal(byId('leg-boss').options.length,71);
  assert.equal(byId('slm-target').options.length,8);
  assert.equal(byId('zyg-places').children.length,6);
  assert.match(byId('zyg-history').textContent,/v0\.6\.22/);
  assert.equal(byId('zyg-ver').textContent,'v0.6.41');
  const estimate = (wins, mins, held, eligible = true) => {
    for (const [name,value] of Object.entries({wins,minutes:mins,held})) {
      const node = byId('zyg-' + name);
      node.value = String(value);
      node.valueAsNumber = Number(value);
      node.oninput();
    }
    byId('zyg-eligible').checked = eligible;
    byId('zyg-eligible').onchange();
    return byId('zyg-howlong').textContent;
  };
  assert.match(estimate(600,60,0),/2,000 场.*30 个.*3\.333 小时/);
  assert.match(estimate(120,30,76),/480 场.*240 场.*12 个.*2 小时/);
  assert.match(estimate(120,30,76,false),/未满足/);
  assert.match(estimate(0,60,100),/已集齐/);
  assert.match(estimate(0,60,99),/20 场.*无法估算/);
  assert.match(estimate(1,60,-1),/0–100/);
  assert.match(estimate(1,0,99),/分钟至少/);
  assert.match(estimate(0.5,1,20),/非负整数/);
  assert.match(estimate(1,1e308,20),/范围/);
  const changeRaid=(id,value)=>{byId(id).value=String(value);byId(id).onchange();};
  changeRaid('leg-boss',38602);
  assert.equal(byId('leg-stats').children.length,6);
  assert.match(byId('leg-stats').children[5].textContent,/5\.152648/);
  changeRaid('arc-one',1);
  assert.match(byId('arc-team').textContent,/不同属性/);
  changeRaid('arc-one',14);
  changeRaid('arc-stage',5);
  assert.match(byId('arc-team').children[0].textContent,/1\.0443/);
  changeRaid('arc-shield','dragon');
  assert.equal(byId('arc-teams').children[1].children.length,6);
  changeRaid('slm-target',73841);
  assert.match(byId('slm-field').textContent,/冰 ×0\.5/);
  byId('slm-tries').value='250';
  byId('slm-tries').oninput();
  assert.equal(byId('slm-rate').textContent,'1.1%');
  assert.equal(JSON.stringify([...memory]),beforeCare);
  assert.ok(html.includes('靛莓果') && fs.readFileSync(path.join(root,'js/daycare.js'),'utf8').includes('靛莓果'));
  visit('berry');
  const changeCare=(id,value)=>{ byId(id).value=String(value); byId(id).oninput(); };
  assert.equal((byId('berry-loops-table').innerHTML.match(/<tr>/g)||[]).length,78);
  changeCare('berry-mode','offline');
  changeCare('berry-target',6);
  assert.match(byId('berry-goals').innerHTML,/天秤徽章/);
  changeCare('egg-parent',2);
  changeCare('egg-queue',1);
  assert.match(byId('egg-result').innerHTML,/15\.625%/);
  changeCare('egg-partner','lift');
  assert.match(byId('egg-result').innerHTML,/16\.25%/);
  changeCare('egg-ditto',-1);
  assert.match(byId('egg-result').innerHTML,/12\.5%/);
  changeCare('care-search','海星星');
  assert.match(byId('care-table').innerHTML,/星桃果/);
  assert.doesNotMatch(byId('care-table').innerHTML,/走路草/);
  changeCare('wish-rank',5);
  assert.match(byId('wish-table').innerHTML,/对战塔蛋池/);
  assert.equal(JSON.stringify([...memory]),beforeCare);
  visit('farming');
  const ranking = byId('farm-loops-table');
  const countRoutes = () => (ranking.innerHTML.match(/data-route=/g)||[]).length;
  const prev = JSON.stringify([...memory]);
  assert.equal(countRoutes(),77);
  assert.equal(byId('farm-goals').children.length,4);
  byId('farm-area').value = 'kalos';
  byId('farm-area').onchange();
  assert.equal(countRoutes(),14);
  byId('farm-lead').value = '1';
  byId('farm-lead').onchange();
  assert.match(byId('farm-loops-sub').textContent,/焰白酋雷姆/);
  ranking.onclick({target:{closest:()=>({dataset:{route:'93'}})}});
  assert.equal(byId('farm-detail').hidden,false);
  byId('farm-area').value = '';
  byId('farm-area').onchange();
  assert.equal(countRoutes(),77);
  assert.equal(byId('farm-detail').hidden,true);
  assert.doesNotMatch(ranking.innerHTML,/NaN|undefined|Infinity/);
  assert.equal(JSON.stringify([...memory]),prev);
  visit('scorer');
  const load = payload => {
    click('btn-import-custom');
    byId('io-textarea').value = JSON.stringify(payload);
    click('io-action-btn');
  };
  const get = () => ui.PCApp.getUndergroundWeights()[0];
  assert.equal(get(), 2);
  const old = memory.get(key);
  for (const invalid of [{ format:'pc-box-1', mons:[] }, { weights:{ underground:[9,1,1,1,1,1], tower:[1] } },
    { overrides:{ 'common/boss/electric/S':123456 } }, { overrides:[], weights:{} }]) {
    load(invalid);
    assert.equal(memory.get(key),old);
    assert.equal(get(),2);
    assert.ok(byId('io-dialog').open);
    byId('io-dialog').close();
  }
  assert.equal(refreshes,0);
  byId('activity-nav').children.find(n=>n.dataset.activity==='underground').onclick();
  const input = byId('weight-fields').children[0].children.find(n=>n.dataset?.statIndex===0);
  input.valueAsNumber = 3;
  input.oninput();
  // 后一次失败不能丢弃上一次已成功写入、还在等待重算的输入。
  const write = ui.localStorage.setItem;
  ui.localStorage.setItem = () => { throw Error('quota'); };
  input.valueAsNumber = 7;
  input.oninput();
  ui.localStorage.setItem = write;
  assert.equal(input.value,'3');
  assert.equal(get(),3);
  assert.equal(JSON.parse(memory.get(key)).weights.underground[0],3);
  input.valueAsNumber = 4;
  input.oninput();
  input.onchange();
  assert.equal(get(),4);
  assert.equal(refreshes,1);
  click('reset-weights');
  assert.equal(get(),1);
  assert.equal(refreshes,2);
  load({weights:{underground:[2,1,1,1,1,1]},overrides:{'legendary/boss/water/S':382}});
  assert.equal(get(),2);
  assert.equal(refreshes,3);
  click('btn-export-custom');
  const exported = JSON.parse(byId('io-textarea').value);
  assert.equal(exported.overrides['legendary/boss/water/S'],382);
  assert.deepEqual(exported.scenario,{boss:'elite',tower:3});
  byId('io-dialog').close();
  const runModule = file => vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), ui, {filename:file, timeout:15000});
  vm.runInNewContext(fs.readFileSync(path.join(root,'scripts/verify-storage.js'),'utf8'), {
    ui, runModule, memory, key, click, byId, dark, input, load, assert, console, exported,
  }, {filename:'scripts/verify-storage.js', timeout:30000});
  click('btn-reset-custom');
  assert.equal(get(),1);
  assert.equal(refreshes,4);
  assert.deepEqual(JSON.parse(memory.get(key)).overrides,{});
  console.log('Scorer UI OK: legacy load, invalid input, merged edits, reset, import and export');
}
verifyScorerControls();

console.log('ALL OFFLINE CHECKS PASSED!');
