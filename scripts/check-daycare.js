'use strict';
// 可选对照。node scripts/bench-loops.js ./app.b24eef4629.json --check-daycare
// 仅在已校验摘要的游戏模块内创建全新沙箱存档，返回用于比较的数值。
function probe(G,C,A,clock,a,setClock) {
  const state=G.freshState();
  return G.sandbox(state,()=>{
    const adv=A.ensure();
    adv.badges=['Forêt'];
    const pen=G.pension();
    const mon=(id,shiny=true,rank=5)=>Object.assign(G.makeMon(id,30,{shiny}),{rank});
    const ditto=mon(132),parent=mon(25),hatch=mon(113),lift=mon(494);
    const trials=[];
    for(const mode of ['dedicated','solo','lift','hatch']){
      pen.mons=[{mon:parent,candy:0},{mon:ditto,candy:0,sup:1,lay:mode==='dedicated'?1:0}];
      if(mode==='lift'||mode==='hatch')pen.mons.push({mon:mode==='lift'?lift:hatch,sup:1,candy:0});
      pen.pts=44000;
      pen.egg=0;
      pen.eggs=[];
      pen.bx=1;
      pen.tick=clock-240*60000;
      G.pensionTick(clock);
      const egg=pen.eggs[0];
      trials.push([mode,G.penSupports().length,egg.sp,egg.sd||1,!!egg.bx,G.eggRate(egg),(egg.hatchAt-egg.laidAt)/60000]);
    }
    // 自然产生双蛋后开第一颗，核对第二颗继承的字段与树果消耗。
    const twins=[];
    for (const queued of [1,2]){
      for(let i=0;i<100;i++){
        pen.eggs=[];pen.egg=0;pen.bx=queued;pen.tick=clock-240*60000;
        G.pensionTick(clock);
        const egg=pen.eggs[0];
        if(!egg.two)continue;
        setClock(egg.hatchAt);
        if(!G.hatchEgg(egg.uid))throw Error('模拟蛋尚未孵化');
        setClock(clock);
        const next=pen.eggs[0];
        twins.push([next.k!==egg.k, next.sd,!!next.bx,G.eggRate(next)]);
        break;
      }
    }
    const ranks=Array.from({length:7},(_,i)=>i);
    const support=[];
    for(const [key,cfg] of Object.entries(C.PENSION.SUPPORTS)){
      for(const id of cfg.mons) if(G.DEX[id])support.push([key,id,...ranks.map(i=>G.supportValue(key,i,id))]);
    }
    const wishes=[true,false].map(forest=>{
      adv.badges=forest?['Forêt']:[];
      return ranks.slice(0,6).map(i=>G.wishGifts(i).map(r=>[r.key,r.w,r.n,r.t]));
    });
    return {trials,twins,support,wishes,mega:!!a.Mega?.open?.(),old:G.eggRate({sp:1}),normal:G.eggRate({}),solo:C.SOLO};
  });
}
function compare(sample) {
  const assert=require('node:assert/strict');
  const site={};site.window=site;
  for(const f of ['data-dex','data-story','data-berries','daycare']){
    require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../js',f+'.js'),'utf8'),site);
  }
  const api=site.PCDaycare;
  assert.equal(sample.solo,true);
  assert.equal(sample.old,api.shinyRate(1));
  assert.equal(sample.normal,api.shinyRate(0));
  for(const [mode,count,sp,sd,bx,rate,minutes] of sample.trials){
    const r=api.forecast({parent:2,ditto:mode==='dedicated'?-1:5,second:['lift','hatch'].includes(mode)?mode:'none',level:5,queue:1});
    assert.equal(count,{dedicated:0,solo:1,lift:2,hatch:2}[mode]);
    assert.equal(sp,2);
    assert.ok(bx);
    assert.deepEqual([sd,rate,minutes],[r.boost,r.first,r.minutes]);
  }
  assert.deepEqual(sample.twins,[[true,1.25,false,.078125],[true,1.25,true,.15625]]);
  for (const [key,id,...actual] of sample.support){
    const cfg=site.PC_BERRY_DATA.support[key];
    const values=key==='seek'?cfg.v[cfg.of[id]]:cfg.v;
    assert.deepEqual(actual,Array.isArray(values)?Array.from(values):Array(7).fill(values));
  }
  sample.wishes.forEach((rows,flag)=>rows.forEach((row,i)=>{
    const expected=api.wishes(i,!flag,sample.mega);
    assert.equal(row.length,expected.length);
    row.forEach(([key,w,n,t],j)=>{
      assert.equal(key,expected[j].key);
      assert.equal(t??n,expected[j].n);
      assert.ok(Math.abs(w-expected[j].pct)<1e-9);
    });
  }));
  console.log('v0.6.41 Game OK',sample.trials,sample.twins,sample.support.length,'supports, 12 wish pools');
}
module.exports={probe,compare};
