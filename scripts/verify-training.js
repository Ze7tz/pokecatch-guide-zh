'use strict';
// verify.js 的隔离站点。数值样本来自 v0.6.401 的 Game、Adventure、TASTES。
const {PCTraining:t,PCBox:box,PC_GUIDES:guides} = site;
const saved = JSON.stringify([...storage]);
assert.equal(t.bigPrice,96000);
assert.deepEqual([1,1.25,1.35].map(t.bigXp),[600000,750000,810000]);
assert.equal(t.purchase(95999,1.35).xp,0);
const buy = t.purchase(710000,1.35);
assert.deepEqual([buy.count,buy.left,buy.xp,buy.longRun],[7,38000,5670000,5990625]);
assert.deepEqual([0,1,2,3,4].map(i=>t.payout('trainer',100,i)),[2700,2025,1620,1350,1350]);
assert.equal(t.payout('wild',100,0),0);
assert.equal(t.payout('league',100,0),1350);
assert.equal(t.payout('gym',10000,0),900);
assert.equal(t.payout('elite',10000,0),1125);
assert.equal(t.battleXp(100,60,'trainer',false,false),5049);
assert.equal(t.battleXp(94,64,'league',true,true),6427);
assert.equal(t.battleXp(2,64,'wild',true,true),4);
assert.equal(t.townYield(120,1,1).interval,120);
assert.equal(t.townYield(59,1,1).interval,177);
assert.equal(t.townYield(119,1,1).interval,238);
assert.equal(t.townYield(120,0,1).xp,0);
assert.equal(t.townYield(0,3,1),null);
assert.equal(Math.round(t.townYield(173,3,1.35).xp),18419811);
const data = site.PC_FARM_DATA;
assert.equal(data.version,'0.6.401');
assert.equal(data.stepMs,1120);
assert.equal(data.periods,3);
assert.equal(guides.farmingGuide.topLoops.length,77);
const chapters = Object.values(site.PC_STORY_DATA.regions).flatMap(r=>
  r.chapters.filter(c=>!c.league || c===r.chapters.find(x=>x.league)).map(c=>c.ci));
assert.deepEqual(Array.from(data.loops,x=>x.ch),chapters);
assert.deepEqual(Array.from(data.fields),['elapsed','steps','cap','loops','defeats','ko','coins','battle','s','m','xl','big']);
for (const {runs} of data.loops) {
  assert.equal(runs.length,18);
  for (const [i,sample] of runs.entries()) {
    assert.equal(sample.length,12);
    assert.ok(sample.every(n=>Number.isSafeInteger(n)&&n>=0));
    const [elapsed,steps,cap,loops,,ko,coins,battle]=sample;
    assert.ok(loops && ko && coins);
    assert.equal(battle===0,i>=12);
    if (i%6<3) {
      assert.equal(steps,25715);
      assert.equal(elapsed,steps*1120);
    } else {
      const spent = (steps+cap*3)*1120;
      assert.equal(elapsed,28800000);
      assert.ok(spent>=elapsed && spent<elapsed+4480);
    }
  }
}
for (const offline of [false,true]) for (const team of [0,1]) {
  const rows = t.farmRows(offline,team,1.35);
  const early = t.farmRows(offline,team,1);
  for (const [i,r] of rows.entries()) {
    const offset = team*6+(offline?3:0);
    const source = data.loops[i].runs.slice(offset,offset+3);
    const sum = j=>source.reduce((n,row)=>n+row[j],0);
    const hours = sum(0)/3600000;
    assert.equal(r.money,sum(6)/hours);
    assert.equal(r.battle,sum(7)/hours);
    assert.equal(r.drops,(810*sum(8)+12150*sum(9)+202500*sum(10)+810000*sum(11))/hours);
    assert.ok(Math.abs(r.total-r.battle-r.drops)<1e-6);
    assert.ok(r.low-1e-6<=r.total && r.total<=r.high+1e-6);
    assert.equal(r.full.battle,0);
    assert.equal(r.bought,r.total+r.money/96000*810000);
    assert.equal(early[i].bought,r.total+r.money/96000*600000);
    assert.equal(early[i].total,r.total);
    assert.ok(r.name && r.key && r.area);
  }
}

// 四组冠军及未取整前的来源，避免时段、队伍、模式被错位合并。
for (const [offline,team,battleId,totalXp,withShop,cash] of [
  [false,0,65,56066907,61142413,1055905],
  [false,1,65,57933021,63212930,1055905],
  [true,0,60,44405856,48556030,1058120],
  [true,1,25,45403875,49618319,1058120],
]) {
  const rows = t.farmRows(offline,team,1.35);
  const best = fn => rows.reduce((a,b)=>fn(a)>=fn(b)?a:b);
  const xp = best(r=>r.total), money = best(r=>r.full.money);
  assert.equal(best(r=>r.battle).ch,battleId);
  assert.equal(best(r=>r.drops).ch,83);
  assert.equal(best(r=>r.bought).ch,83);
  assert.equal(best(r=>r.money).ch,93);
  assert.deepEqual([xp.ch,Math.round(xp.total),Math.round(xp.bought)],[83,totalXp,withShop]);
  assert.deepEqual([money.ch,Math.round(money.full.money),money.full.captures],[93,cash,0]);
}
assert.equal(t.farmRows(true,0,1.35).find(r=>r.ch===83).captures,321);
assert.doesNotMatch(guides.farmingGuide.fixBanner,/4×|4倍/);

for (const [region,sample] of [
  [1,[216,2570855,26379607]], [1.25,[270,3213568,32974509]], [1.35,[291,3470654,35612470]]
]) {
  assert.deepEqual([t.nextXp(5,1,region),t.nextXp(75,3,region),t.nextXp(99,5,region)],sample);
  const {allBig,stages,thresholds,frontier} = t.rankPlans(region);
  assert.deepEqual(Array.from(stages,s=>s.at(-1).big),[139,208,312,468,702]);
  assert.equal(allBig,1829);
  assert.equal(thresholds.length,10);
  const five = thresholds.find(r=>r.thr===5);
  assert.deepEqual([five.big,five.rare],[340,110]);
  // 独立按本体每颗大糖结转、神奇糖果补足当前级、升阶清零的顺序回放。
  stages.forEach((choices,i) => {
    for (const part of choices) {
      let level=5, xp=0;
      for (let n=0; n<part.big; n++) {
        xp += t.bigXp(region);
        while (level < 100 && xp >= t.nextXp(level,i+1,region)) xp -= t.nextXp(level++,i+1,region);
      }
      assert.equal(level,part.level);
      assert.equal(level+part.rare,100);
    }
  });
  const plan=t.schedule(region,15,3,0,0);
  const best=plan.best;
  assert.deepEqual([best.periods,best.big,best.rare],[31,460,89]);
  assert.equal(plan.rows.find(r=>r.thr===5).periods,37);
  assert.equal(plan.rows.find(r=>r.thr===6).periods,32);
  assert.ok(!frontier.some(p=>p.big<=450 && p.rare<=90));
  assert.equal(t.schedule(region,15,3,300,30).best.periods,16);
  assert.equal(t.schedule(region,0,3,0,0).best.periods,159);
  assert.equal(t.schedule(region,15,0,0,0).best.periods,122);
  assert.equal(t.schedule(region,0,0,0,0).best,null);
  assert.equal(t.schedule(region,0,0,0,475).best.periods,0);
  assert.equal(t.schedule(region,0,0,1829,0).best.periods,0);
}
assert.equal(t.schedule(1,NaN,3,0,0),null);
assert.equal(t.schedule(1,1,1,-1,0),null);
assert.equal(t.schedule(1,1,1,0,1.5),null);

assert.equal(t.initialPoints,9.0377);
const start = {h:'def',up:{atk:t.initialPoints}};
const end = {h:'def',up:{atk:25}};
assert.equal(t.multiplier(end,'hp'),1);
assert.equal(box.calcTasteMult(end,'def'),0.8);
assert.equal(box.calcTasteMult(end,'atk'),1.2);
assert.equal(t.feed(null,'atk').no,'none');
assert.equal(t.feed(end,'def').no,'hate');
assert.equal(t.feed(end,'atk').no,'max');
assert.equal(t.feed(start,'atk').t.up.atk,10.0377);
assert.ok(t.bonus(1)>t.bonus(25)-t.bonus(24));
let state = t.feed(end,'spa').t;
assert.deepEqual([state.up.atk,state.up.spa],[21.040607,1]);
assert.equal(t.feed(state,'spe').reset,'spa');
assert.equal(t.feed(state,'spe').t.up.spa,undefined);
assert.equal(end.up.atk,25);
for (let i=1; i<25; i++) {
  state = t.feed(state,'spa').t;
  assert.ok(Object.values(state.up).reduce((n,v)=>n+t.bonus(v),0)<=0.20000002);
}
assert.deepEqual([state.up.atk,state.up.spa],[undefined,25]);
for (const unit of box.tasteCandidates()) {
  const snap = JSON.stringify(unit.meta);
  for (const key of t.keys) t.feed(unit.meta,key);
  assert.equal(JSON.stringify(unit.meta),snap);
}
// 多丽米亚全部 20 种喜恶组合，顺序为攻、防、特攻、特防、速度。
const colors=['red','yellow','blue','green','pink'];
const trimIds=[[0,6,6,8,8],[3,0,2,3,2],[3,9,0,3,9],[5,7,7,0,5],[1,4,4,1,0]];
colors.forEach((like,i)=>colors.forEach((hate,j)=>{
  const match = guides.tastesGuide.furfrouTrims.filter(r=>r.like.includes(like) && r.hate.includes(hate));
  assert.equal(match.length,i===j?0:1);
  if (i!==j) assert.equal(match[0].id,67600+trimIds[i][j]);
}));
assert.equal(JSON.stringify([...storage]),saved);
console.log('P1 training OK: 77 loops / 1386 samples, farm rewards, shop, town events, rank plans, stocks, taste transitions, trims and storage');
