'use strict';
// node scripts/build-farm.js samples.jsonl > js/data-farm.js （使用 UTF-8）
// 只接收已保存的数值日志。离线验证不需要游戏本体。
const fs = require('node:fs');
const assert = require('node:assert/strict');
const samples = process.argv.slice(2).flatMap(file =>
  fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(line => JSON.parse(line)));
const fields = ['elapsed','steps','cap','loops','defeats','ko','coins','battle','s','m','xl','big'];
const result = new Map();
for (const sample of samples) {
  const {ch,team,offline,rep,step,elapsed,steps,cap,candy,rare,items,battle} = sample;
  assert.ok(!sample.error,JSON.stringify(sample));
  assert.ok(Number.isInteger(ch) && ch>=0 && ch<102);
  assert.ok([0,1,2].includes(team) && [0,1,2].includes(rep) && typeof offline==='boolean');
  assert.equal(step,1120);
  assert.equal(elapsed,offline?28800000:28800800);
  const used = (steps+(offline ? cap*3 : 0))*step;
  assert.ok(used>=elapsed && used<elapsed+step*4);
  assert.equal(rare,0);
  assert.equal(team===2,battle===0);
  const loot = ['s','m','xl','big'].map(k=>items['exp-candy-'+k]);
  assert.equal(loot.reduce((sum,n,i)=>sum+n*[810,12150,202500,810000][i],0),candy);
  const values = [...fields.slice(0,8).map(k=>sample[k]),...loot];
  assert.ok(values.every(v => Number.isSafeInteger(v) && v>=0));
  if (!result.has(ch)) result.set(ch,Array(18).fill(null));
  const runs = result.get(ch), idx = team*6+Number(offline)*3+rep;
  assert.equal(runs[idx],null,'重复样本 '+ch+'/'+idx);
  runs[idx] = values;
}
assert.equal(result.size,77);
const entries = [...result].sort(([a],[b])=>a-b).map(([ch,runs])=>{
  assert.ok(runs.every(Boolean),'缺少样本 '+ch);
  return '    '+JSON.stringify({ch,runs});
});
console.log(`'use strict';
// scripts/build-farm.js 自动生成。每章用队伍 × 在线/离线 × 三个时段索引原始计数。
window.PC_FARM_DATA = {
  version: '0.6.401', stepMs:1120, periods:3, fields:${JSON.stringify(fields)},
  loops:[
${entries.join(',\n')}
  ]
};`);
