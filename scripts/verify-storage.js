// 由 verifyScorerControls 提供隔离的 DOM 和 Map。通过实际控件触发写入。
const storage = ui.localStorage;
const toast = byId('toast');
const snapshot = () => JSON.stringify([...memory]);
const read = k => JSON.parse(memory.get(k));
const change = (id, value, field = 'value') => {
  const target = byId(id);
  target[field] = value;
  (target.onchange || target.handlers.change)({ target });
};
function reject(keys, action) {
  const before = snapshot();
  const writes = [];
  const original = storage.setItem;
  toast.textContent = '';
  storage.setItem = (k,v) => {
    writes.push(k);
    if (writes.length === keys.length) throw Error('quota');
    original(k,v);
  };
  try { action(); } finally { storage.setItem = original; }
  assert.equal(snapshot(), before);
  assert.match(toast.textContent, /未保存/);
  assert.deepEqual(writes, keys.length === 2 ? [...keys, keys[0]] : keys);
}
function rejectControl(k, id, value, field = 'value') {
  const prev = byId(id)[field];
  assert.notEqual(String(prev), String(value), id);
  reject([k], () => change(id,value,field));
  assert.equal(String(byId(id)[field]), String(prev), id);
}

rejectControl(key, 'scorer-shiny-mode', 'none');
rejectControl(key, 'scorer-tower-mode', '0');
rejectControl(key, 'scorer-boss-mode', 'chroma');
reject([key], () => {
  input.valueAsNumber = 9;
  input.oninput();
  input.onchange();
});
assert.equal(input.value, '2');
reject([key], () => click('reset-weights'));
reject([key], () => click('btn-reset-custom'));
reject([key], () => load({ weights:{ underground:[9,1,1,1,1,1] } }));
assert.match(byId('io-desc').textContent, /写入失败/);
byId('io-dialog').close();

// 将同列第一档拖至第二档，旧位置和新位置必须一起保持不变。
const rows = byId('board').children[1].children;
const col = rows[0].children.findIndex(cell => cell.children[0]?.draggable);
assert.ok(col > 0);
reject([key], () => {
  rows[0].children[col].children[0].ondragstart({ dataTransfer:{ setData() {} } });
  rows[1].children[col].ondrop({ preventDefault() {} });
});
click('btn-export-custom');
assert.equal(JSON.stringify(JSON.parse(byId('io-textarea').value)), JSON.stringify(exported));
byId('io-dialog').close();
reject(['pokecatch-zh-theme'], () => dark.onclick());
assert.equal(ui.document.documentElement.dataset.theme, 'light');

const boxKey = 'pokecatch-zh-box-v2', metaKey = 'pokecatch-zh-box-meta-v1';
const backup = 'pokecatch-zh-box-before-import-v1', dex = 'pokecatch-zh-shinydex-v1';
const bays = 'pokecatch-zh-bays-v1', daily = 'pokecatch-zh-daily-v1', story = 'pokecatch-zh-story-v1';
const priorBox = ui.PCBox;
ui.confirm = () => true;
memory.set(boxKey, ' { "25": { "n": { "rank": 2 } } } ');
memory.set(metaKey, JSON.stringify({'25:n':{level:5, up:{atk:8}, h:'spa', ban:['thunder-shock']}}));
memory.set(backup, 'prior backup');
memory.set(dex, '[80,70,60,50,40,30]');
memory.set(bays, JSON.stringify({bays:['volcanic','flooded','',''],teamSize:1,strictNoDupSpecies:false}));
runModule('js/box-dispatch.js');
const box = ui.PCBox;
const visit = name => ui.PCApp.switchTab('tab-' + name);
visit('box');
visit('underground');
const units = () => box.getAllOwnedUnits(true);
const originalUnit = units()[0];
assert.equal(originalUnit.level,5);
assert.equal(originalUnit.rank,2);
let notifications = 0;
box.onBoxChange(() => notifications++);
box.syncDialogControls(ui.PCApp.pokemonById.get(25));
const variants = () => byId('dlg-box-ctrl').children[1].children;
const rank = () => variants()[0].children[1].children[4].onclick();
const remove = () => variants()[0].children[0].onclick();
const clear = () => click('box-btn-clear');
reject([boxKey], rank);
reject([boxKey], () => variants()[1].children[0].onclick());
reject([boxKey], () => click('box-btn-preset'));
ui.confirm = () => false;
byId('box-storage-warning').hidden = true;
const beforeCancel = snapshot();
clear();
assert.equal(snapshot(),beforeCancel);
ui.confirm = () => true;
click('dispatch-btn-excl-all');
assert.equal(box.getAllOwnedUnits().length,0);
for (const action of [remove,clear]) {
  reject([boxKey], action);
  reject([boxKey,metaKey], action);
  assert.equal(units().length,1);
  assert.equal(units()[0],originalUnit);
  assert.equal(box.getAllOwnedUnits().length,0);
}
click('dispatch-btn-undo-excl');
assert.equal(box.getAllOwnedUnits().length,1);
const originalGet = storage.getItem;
storage.getItem = k => { if (k === metaKey) throw Error('read denied'); return originalGet(k); };
reject([],clear);
storage.getItem = originalGet;
const slider = byId('box-shinydex-grid').children[0].children[1];
reject([dex], () => { slider.value = '10'; slider.oninput(); });
assert.equal(slider.value,'80');
reject([dex], () => click('box-btn-shinydex-reset'));
rejectControl(bays,'dispatch-team-size','3');
rejectControl(bays,'dispatch-no-dup-species',true,'checked');
const firstBay = byId('dispatch-bay-selectors').children[0].children[0].children[0];
reject([bays], () => { firstBay.value = 'flooded'; firstBay.onchange(); });
assert.equal(firstBay.value,'volcanic');
assert.equal(notifications,0);
change('dispatch-team-size','2');
assert.equal(memory.get(bays),JSON.stringify({bays:['volcanic','flooded','',''],teamSize:2,strictNoDupSpecies:false}));
rank();
assert.equal(units()[0].level,5);
assert.equal(units()[0].rank,4);
assert.equal(read(boxKey)[25].n.rank,4);
assert.equal(box.getUnitMeta('25:n').up.atk,8);
assert.equal(notifications,1);

// 即使恢复旧值也被拒绝，仍保留内存版本供导出，并明确提示风险。
assert.equal(byId('box-storage-warning').hidden,true);
const previous = memory.get(boxKey);
const set = storage.setItem;
let writes = 0;
storage.setItem = (k,v) => { if (++writes > 1) throw Error('denied'); set(k,v); };
clear();
storage.setItem = set;
assert.match(toast.textContent,/回滚.*导出/);
assert.equal(byId('box-storage-warning').hidden,false);
click('box-btn-export');
const rescued = JSON.parse(byId('io-textarea').value);
assert.equal(rescued.box[25].n.rank,4);
assert.equal(rescued.boxMeta['25:n'].level,5);
assert.equal(rescued.boxMeta['25:n'].ban[0],'thunder-shock');
byId('io-dialog').close();
assert.equal(units()[0].level,5);
assert.equal(notifications,1);
memory.set(boxKey,previous);
remove();
assert.equal(memory.get(boxKey),'{}');
assert.equal(memory.get(metaKey),'{}');
assert.equal(units().length,0);
rank();
clear();
assert.equal(units().length,0);
assert.equal(memory.get(backup),'prior backup');

memory.set(daily,JSON.stringify({dailySub:'bloc',blocBossId:143}));
runModule('js/daily-dispatch.js');
runModule('js/story-guide.js');
visit('daily');
visit('story');
rejectControl(daily,'candy-region-select','151');
rejectControl(daily,'candy-no-dup',true,'checked');
rejectControl(daily,'bloc-no-dup',true,'checked');
const nextBoss = byId('bloc-boss-select').options.find(opt => opt.value !== '143').value;
rejectControl(daily,'bloc-boss-select',nextBoss);
reject([daily], () => click('farm-btn-jump-candy'));
reject([daily], () => byId('bloc-taste-pills').children[1].onclick());
rejectControl(story,'story-budget-only',true,'checked');
reject([story], () => byId('story-starter-grid').children[1].handlers.click());
reject([story], () => byId('story-region-pills').children[1].handlers.click());
reject([story], () => byId('story-next-ch').handlers.click());
change('story-budget-only',true,'checked');
assert.equal(read(story).region,'kanto');
assert.equal(read(story).starterByRegion.kanto,1);
assert.equal(read(story).chapterByRegion.kanto,1);
change('candy-no-dup',true,'checked');
assert.equal(read(daily).candyMaxDex,721);
assert.equal(read(daily).blocStrictNoDup,false);
assert.equal(read(daily).blocBossId,143);
assert.equal(read(daily).dailySub,'bloc');
visit('scorer');
ui.PCBox = priorBox;
console.log('Storage OK: manual edits, rollback, retry, score settings, drag, dex, dispatch, daily, story and theme');
