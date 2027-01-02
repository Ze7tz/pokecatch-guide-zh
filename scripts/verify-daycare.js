'use strict';
// 由 verify.js 使用隔离站点执行。常规回归不需要游戏文件。
const {PCDaycare:c, PC_BERRY_DATA:d, PC_DEX:dex} = site;
const saved = JSON.stringify([...storage]);
const near = (a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
assert.equal(d.version,'0.6.41');
assert.equal(d.berries.length,14);
assert.equal(d.tower.length,9);
assert.equal(d.pachinko['belue-berry'],2.5);
assert.equal(d.tower.find(x=>x.id==='belue-berry').price,250);
assert.equal(d.tower.find(x=>x.id==='starf-berry').price,325);
assert.equal(d.support.seek.mons.length,16);
assert.equal(Object.keys(d.support).length,17);
assert.deepEqual(Object.values(d.support).flatMap(v=>Array.from(v.mons)).filter(id=>!dex.some(p=>p[0]===id)),[765]);
assert.equal(d.support.seek.of[43],'belue-berry');
assert.equal(d.support.seek.of[120],'starf-berry');
assert.equal(d.support.seek.v['berry-oran'][5],5);
assert.equal(d.support.seek.v['belue-berry'][5],480);
assert.equal(d.support.seek.v['starf-berry'][5],720);
assert.deepEqual(Array.from(d.support.eggs.v),[1.05,1.08,1.1,1.15,1.2,1.25,1.3]);
assert.deepEqual(Array.from(d.support.hatch.two),[10,12,14,16,18,20,25]);
assert.deepEqual(Array.from(d.support.hatch.v),[260,250,240,230,220,210,210]);
assert.deepEqual(Object.keys(d.support).filter(k=>d.support[k].hold===4),['eggs','hatch','level','lift','polish']);
assert.equal(d.support.sweet.v[6],0.75);
assert.equal(d.support.money.v[5],80000);
assert.equal(d.support.candy.v[4],40);
assert.equal(d.support.candy.size[4],'big');
assert.equal(d.support.typexp.v[5],.8);
assert.equal(d.support.xp.v[5],.5);
assert.equal(d.support.away.fill,12);
assert.equal(d.support.spare.gives[5],4);
assert.equal(d.egg.xp,5);
assert.equal(d.egg.lay,240);
assert.equal(c.slots(2499).support,1);
assert.equal(c.slots(2500).support,2);
assert.deepEqual({...c.slots(44000)},{slots:4,support:2,eggs:4,level:8});
for(const n of [0,2,3,5,6,7,8]) {
  const {road,town}=c.sourceOdds(n);
  for(const k of d.berries){
    assert.equal(!!town[k],n>=(d.badges[k]||0));
    assert.equal(!!road[k],!!town[k]&&!['belue-berry','rowap-berry','pomeg-berry'].includes(k));
  }
}
const odds=c.sourceOdds(8);
near(odds.road['starf-berry'],.75/95.5);
near(odds.town['belue-berry'],.7*3.5/91);
const early=c.sourceOdds(8,false,false).town;
assert.ok(!early['rowap-berry']&&!early['pomeg-berry']);
near(early['belue-berry'],.7*3.5/83);
assert.deepEqual(Array.from(d.loops,r=>r.ch),Array.from(site.PC_FARM_DATA.loops,r=>r.ch));
assert.equal(d.loops.length,77);
for(const row of d.loops){
  assert.equal(row.runs.length,6);
  row.runs.forEach((r,i)=>{
    assert.equal(r.length,17);
    assert.equal(r[0],i<3?28800800:28800000);
    assert.ok(r.every(n=>Number.isSafeInteger(n)&&n>=0));
    assert.ok(r.slice(3).reduce((a,b)=>a+b,0)<=r[1]+r[2]);
  });
}
for(const off of [false,true]){
  const rows=c.routes(off);
  const best=fn=>rows.reduce((a,b)=>fn(a)>=fn(b)?a:b);
  assert.equal(best(r=>r.total).ch,83);
  assert.equal(best(r=>r.starf).ch,83);
  assert.equal(best(r=>r.rates[3]).ch,83);
  assert.equal(best(r=>r.rates[6]).ch,36);
  assert.equal(best(r=>r.rates[12]).ch,off?48:31);
  const giant=rows.find(x=>x.ch===83);
  assert.equal(giant.total.toFixed(3),off?'49.609':'56.459');
  near(giant.rates[3],giant.town*.7*3.5/91);
  for(const r of rows){
    assert.ok(r.label&&r.actual.every(Number.isFinite));
    near(r.total+r.oran,r.rates.reduce((a,b)=>a+b,0));
    if(r.label.endsWith('联盟'))assert.equal(r.town,0);
  }
}
assert.equal(c.shinyRate(0),1/512);
assert.equal(c.shinyRate(1),.1);
assert.equal(c.shinyRate(2),1/16);
assert.equal(c.forecast({parent:2,queue:4}).first,.125);
const config={parent:2,ditto:5,second:'hatch',level:5,queue:1};
const one=c.forecast(config);
assert.deepEqual([one.first,one.next,one.minutes,one.twin,one.leftTwin],[.15625,.078125,210,.2,0]);
near(one.expected,.171875);
assert.equal(c.forecast({...config,queue:2}).next,.15625);
assert.equal(c.forecast({...config,queue:4}).leftTwin,2);
assert.equal(c.forecast({...config,single:true}).twin,0);
assert.equal(c.forecast({...config,second:'lift'}).first,.1625);
assert.equal(c.forecast({parent:0,ditto:0}).first,1.05/512);
assert.throws(()=>c.forecast({...config,queue:5}));
assert.throws(()=>c.forecast({...config,hatchLift:true}));
assert.equal(c.forecast({...config,ditto:-1,hatchLift:true}).twin,.25);
assert.deepEqual({...c.juice(2,5,240)},{used:true,save:90,points:120});
assert.equal(c.juice(2,5,30).used,false);
assert.equal(c.juice(2,5,45).save,45);
assert.equal(c.juice(2,5,240,false).save,30);
assert.equal(c.juice(2,5,0),null);
assert.deepEqual(Array.from(c.findRates(5)),[36,34,28,2]);
for(let n=0;n<=6;n++){
  near(c.findRates(n).reduce((a,b)=>a+b,0),100);
  for(const mega of [false,true]){
    const g=c.geo(n,mega),polished=c.geo(n,mega,true);
    near(g.reduce((a,b)=>a+b,0),1);
    near(polished[2],g[2]+g[1]);
    near(polished[4],g[4]);
    if(!mega)assert.equal(g[4],0);
    if(n===6)continue;
    for(const forest of [false,true]){
      const pool=c.wishes(n,forest,mega);
      near(pool.reduce((v,r)=>v+r.pct,0),100);
      assert.equal(pool.find(x=>x.key==='egg')?.pct||0,[0,0,0,0,3,5][n]);
      assert.equal(pool.find(x=>x.key==='geode')?.pct||0,n&&forest?5:0);
    }
  }
}
near(c.geo(5,true)[4],.45*.45*.2*.35);
near(c.wishes(5,false,true).find(x=>x.key==='belue-berry').pct,7*95/90);
assert.equal(c.wishes(5,true,false).find(x=>x.key==='geode').n,3);
assert.equal(c.wishes(5,true,true).find(x=>x.key==='geode').n,4);
assert.equal(JSON.stringify([...storage]),saved);
console.log('P1 daycare OK: 462 runs, sources, 17 support effects, egg queue, twins, geodes, wishes and storage');
