'use strict';

// 由 verify.js 在隔离的 VM 内运行，含导入后自动触发的派遣及每日活动。
const { PCBox: box, PCDaily: daily, PCScoring: scoring } = site;
const el = id => site.document.getElementById(id);
const click = id => el(id).onclick();
const snapshot = () => {
  click('box-btn-export');
  return el('io-textarea').value;
};
const pikachu = { format: 'pc-box-1', mons: [{ id: 25, level: 5 }] };
const before = snapshot();
const saved = new Map(storage);
const expectUnchanged = () => {
  assert.equal(snapshot(), before);
  assert.deepEqual(new Map(storage), saved);
};

for (const bad of [
  null, [], {}, { weights: {}, overrides: {} }, { format: 'pc-box-1' },
  { format: 'other', box: { 25: { rank: 3 } } },
  { format: 'pc-box-1', mons: [] }, { format: 'pc-box-1', mons: [{ id: 999999 }] },
  { format: 'pc-box-1', mons: [{ id: 25 }, null] },
  { box: [] }, { 25: { stats: [] } }, { box: { 25: { n: {} } } },
  { version: 3, box: { 25: { rank: 2 } }, shinyDexPct: [0] },
]) {
  assert.throws(() => box.importBoxPayload(bad));
  expectUnchanged();
}

// 三个入口共用确认流程，取消不能覆盖原电脑。
let previews = 0;
site.confirm = msg => { assert.match(msg, /导入后 1 只/); previews++; return false; };
site.FileReader = class {
  readAsText(file) { this.result = file; this.onload(); }
};
const file = JSON.stringify(pikachu);
click('box-btn-import');
el('io-textarea').value = file;
click('io-action-btn');
el('box-file-input').files = [file];
el('box-file-input').onchange();
el('box-dropzone').ondrop({ preventDefault() {}, dataTransfer: { files: [file] } });
assert.equal(previews, 3);
expectUnchanged();

// 模拟快照、电脑、元数据、探险位、图鉴分别写入失败，含此前不存在的键。
const write = site.localStorage.setItem;
const replacement = {
  version: 3, box: { 25: { n: { rank: 2 } } }, bays: ['ancient', '', '', ''],
  boxMeta: { '25:n': { level: 5 } }, shinyDexPct: [1, 2, 3, 4, 5, 6],
};
for (let failAt = 1; failAt <= 5; failAt++) {
  let writes = 0;
  site.localStorage.setItem = (key, value) => {
    if (++writes === failAt) throw new Error('QuotaExceededError');
    write(key, value);
  };
  assert.throws(() => box.importBoxPayload(replacement), /原存档已保留/);
  site.localStorage.setItem = write;
  expectUnchanged();
}

site.confirm = () => true;
click('box-btn-import');
el('io-textarea').value = file;
click('io-action-btn');
const units = box.getAllOwnedUnits(true);
assert.equal(units.length, 1);
assert.equal(units[0].level, 5);
assert.equal(units[0].id, 25);
assert.equal(storage.get('pokecatch-zh-shinydex-v1'), saved.get('pokecatch-zh-shinydex-v1'));
assert.equal(box.computeOptimalDispatch(['flooded'], 3).teams[0].picks.length, 1);
const candy = daily.computeCandyTeam('ground', 721, false, 3);
assert.ok(Number.isFinite(candy.sim.avg));
assert.equal(candy.sim.avg, daily.computeCandyTeam('ground', 721, false, 3).sim.avg);

// 守卫免疫电击，双方均无有效属性招式。守卫战不会重新选择同一个存活成员。
const ally = { ...units[0], matchups: { test: { wOa: [1], gOa: [1] } } };
const foe = {
  t0: scoring.TYPE_IDX.ground, t1: -1, name: '免疫守卫', moves: [],
  stats: { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 },
};
const env = scoring.ensureCompiledEnv(site.PC_WEIGHT_DATA, typeKeys);
const guard = { ...foe, stats: { ...foe.stats, hp: 1e8 } };
const result = box.simulateTeamFloors([ally], 'test', {
  flatChart: env.flatChart, ugZones: { test: { wild: [foe], guard: [guard] } },
}, 1, 150);
assert.equal(result.topKiller, '守卫·免疫守卫');
assert.equal(result.avg, 149);

// 第一位免疫时能换人，尝试过的超时队员不重复出战。
const pair = [{ hp: 10 }, { hp: 20 }];
const calls = [];
assert.ok(scoring.resolveEncounter(pair, {}, (_, i) => 2 - i, (mon, _, fallback) => {
  calls.push(mon.hp);
  assert.equal(fallback, null);
  return mon === pair[0] ? null : true;
}));
assert.equal(calls.join(','), '10,20');
let tries = 0;
assert.equal(scoring.resolveEncounter(pair, {}, () => 1, () => { tries++; return false; }), false);
assert.equal(tries, 2);

click('box-btn-restore');
assert.equal(snapshot(), before);
for (const payload of [
  { 25: { rank: 3, shiny: true } },
  { version: 1, box: { 25: { rank: 3, shiny: true } } },
  { version: 2, box: { 25: { s: { rank: 3 } } } },
]) {
  const info = box.importBoxPayload(payload);
  assert.equal(info.totalUnique, 1);
  assert.equal(JSON.parse(snapshot()).box['25'].s.rank, 3);
}
box.importBoxPayload(replacement);
assert.deepEqual(JSON.parse(snapshot()), replacement);
const mixed = box.importBoxPayload({ ...pikachu, mons: [...pikachu.mons, { id: 999999 }, { id: 25, level: 11 }] });
assert.equal(mixed.skippedUnknown, 1);
assert.equal(mixed.duplicates, 1);
assert.equal(box.getUnitMeta('25:n').level, 11);
box.importBoxPayload(JSON.parse(before));
assert.equal(snapshot(), before);
console.log('P0 OK: immune matchups, bounded retries, import validation, cancellation, rollback, recovery and v1/v2/v3 compatibility');
