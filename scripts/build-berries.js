'use strict';
// node scripts/build-berries.js app.b24eef4629.json berries.jsonl > js/data-berries.js
// 只提取经过核对的配置段、数值与标识；线上页面不读取游戏包或模拟日志。
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const check = process.argv[2] === '--check';
const source = fs.readFileSync(check ? (process.argv[3] || path.join(root,'app.b24eef4629.json')) : process.argv[2]);
assert.equal(require('node:crypto').createHash('sha256').update(source).digest('hex'),
  '0899a39c4fc1ef7efb7c2ec38359bff4bb06c99a2898f62e67c99f1c185a3e76');
const a = source.toString('utf8').split(/\r?\n/);
const section = (from,to) => a.slice(from-1,to).join('\n');
const read = expr => vm.runInNewContext('('+expr+')', {}, {timeout:1500,contextCodeGeneration:{strings:false,wasm:false}});
const cfg = read('{'+section(26688,26912)+section(27430,27462)+section(28442,28491)+section(28730,28756)+'}}');
const p = cfg.PENSION;
const berry = k => k?.includes('berry');
const berries = Object.keys(p.SUPPORTS.seek.v);
const tower = read('['+section(27062,27108).split('SHOP: [')[1].split(/\}, \{\s*$/)[0]+'}]').filter(x=>berry(x.id));
const pachinko = Object.fromEntries(read(a[166421].split('b = ')[1]).flat().filter(([k])=>berry(k)));
const table = section(37566,37598).split('ITEM_TABLE: ')[1].replace('a.CONFIG.PENSION.BERRIES',JSON.stringify(p.BERRIES));
const road = read('{ITEM_TABLE:'+table+'}').ITEM_TABLE;
const data = {
  version:'0.6.41', berries, badges:cfg.BERRY_BADGES, tower, pachinko,
  friends:cfg.FRIENDS.GIFT.filter(x=>x.of), wish:cfg.WISH, levels:p.LEVELS, points:p.POINTS,
  support:p.SUPPORTS, minutes:Object.values(p.BERRIES).map(x=>x.minutes),
  egg:{normal:p.SHINY_RATE, parent:p.SHINY_PARENT_RATE, legacy:p.SHINY_PARENT_RATE_OLD,
    boost:p.SHINY_BERRY_MULT, max:p.SHINY_BERRY_MAX, lay:p.EGG_MIN, hatch:p.HATCH_MIN,
    locks:p.SHINY_LOCK, single:p.ONE_ONLY, xp:p.SHINY_CANDY_MULT},
  road:road.map(([w,x])=>[x.item||'other',w]), town:cfg.TOWN_EVENT.itemWeights,
  itemChance:cfg.ITEM_EVENT_CHANCE, townChance:cfg.TOWN_EVENT.weights.item/100
};
// 只读复核静态配置，不依赖本地模拟日志，也不重新生成样本。
if (check) {
  const site = { window:{} };
  vm.runInNewContext(fs.readFileSync(path.join(root,'js/data-berries.js'),'utf8'), site, {timeout:1500});
  const { loops, ...saved } = site.window.PC_BERRY_DATA;
  assert.deepEqual(JSON.parse(JSON.stringify(saved)), JSON.parse(JSON.stringify(data)));
  assert.equal(loops.length,77);
  console.log('Berry configuration OK: '+Object.keys(data).length+' fields, v'+data.version);
  return;
}
const logs = fs.readFileSync(process.argv[3],'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(x=>JSON.parse(x));
assert.equal(logs.length,462);
const loops = new Map();
for (const x of logs) {
  assert.ok(!x.error,JSON.stringify(x));
  const {ch,rep,offline,elapsed,steps,cap,road,town,rates,got} = x;
  assert.ok(Number.isInteger(ch)&&ch>=0&&ch<102&&[0,1,2].includes(rep)&&typeof offline==='boolean');
  assert.equal(elapsed,offline?28800000:28800800);
  const spent=(steps+(offline?cap*3:0))*1120;
  assert.ok(spent>=elapsed&&spent<elapsed+4480);
  const band = {4:0,7:3,10:6,11:8}[Object.keys(rates[0]).length];
  assert.ok(band!=null);
  for(const [i,weights] of [data.road,Object.entries(data.town)].entries()){
    const denom=weights.reduce((n,[k,w])=>n+((data.badges[k]||0)<=band?w:0),0);
    for (const k of berries) {
      const w = (data.badges[k]||0)<=band ? weights.find(([id])=>id===k)?.[1]||0 : 0;
      assert.ok(Math.abs((rates[i][k]||0)-(i?data.townChance:1)*w/denom)<1e-10,k);
    }
  }
  if(!loops.has(ch))loops.set(ch,{ch,band,runs:Array(6).fill(null)});
  const row=loops.get(ch), index=3*Number(offline)+rep;
  assert.equal(band,row.band);
  assert.equal(row.runs[index],null);
  const counts=[elapsed,road,town,...berries.map(k=>got[k]??0)];
  assert.ok(counts.every(v=>Number.isSafeInteger(v)&&v>=0));
  row.runs[index]=counts;
}
assert.equal(loops.size,77);
const rows=[...loops.values()].sort((a,b)=>a.ch-b.ch);
for(const row of rows)assert.ok(row.runs.every(Boolean));
console.log("'use strict';\n// 由 scripts/build-berries.js 生成。每条 3 次在线 + 3 次离线，列为毫秒、道路、城镇、按 berries 顺序的入账数量。\nwindow.PC_BERRY_DATA = {");
for (const [key,value] of Object.entries(data)) console.log('  '+key+':'+JSON.stringify(value)+',');
console.log('  loops:[\n'+rows.map(r=>'    '+JSON.stringify(r)).join(',\n')+'\n  ]\n};');
