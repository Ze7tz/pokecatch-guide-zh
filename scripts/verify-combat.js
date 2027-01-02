'use strict';
// v0.6.41 异常、进化与各榜共用回归。site 由 verify.js 在隔离存档中注入。
const {PCScoring:sc,PCBox:box,PCDaily:daily,PC_ENGINE_DATA:eng,PC_RAID_DATA:raid,
  PC_WEIGHT_DATA:data,PC_GUIDES:guides,PCApp:app}=site;
const initial=JSON.stringify([...storage]);
const flat=sc.ensureCompiledEnv(data,typeKeys).flatChart;
const idx=sc.TYPE_IDX, close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' != '+b);
assert.equal(eng.combatVersion,'0.6.41');
const final=app.pokemon.filter(p=>p.finalEvolution);
assert.equal(final.length,527);
assert.equal(final.map(p=>p.id).sort().join(),[...raid.ids].sort().join());
for(const id of [137,233,474])assert.ok(final.some(p=>p.id===id));
assert.equal(app.pokemonById.get(25).finalEvolution,false);
assert.ok(eng.towerFoes.includes(137));
assert.ok(eng.ugPools.tunnels.wild.includes(137));
assert.equal(eng.towerFoes.length,332);
for(const max of [386,493,649,721]){
  for(const [type,list] of Object.entries(eng.candyByDex[max])){
    assert.equal(daily.getCandyPool(type,max).map(m=>m.id).join(),list.join());
  }
  assert.ok(eng.candyByDex[max].normal.includes(137));
}
const learned=Object.values(eng.statusLearn).flat();
assert.equal(learned.length,489);
assert.ok(learned.every(x=>x[4]<=75));
let capped=0;
for (const [id,profile] of Object.entries(data.profiles)){
  const list=sc.getCompactMoves(profile[4],0,-1,true);
  for(const m of list){
    const raw=profile[4].find(x=>x[5]===m.slug);
    if(!raw[7])continue;
    const limit=['sacred-fire','inferno','zap-cannon','dynamic-punch','nuzzle'].includes(m.slug)?75:30;
    close(m.onHit,Math.min(limit,raw[7][1])/100);
    close(m.stProb,m.onHit*m.acc/100);
    if(raw[7][1]>limit)capped++;
  }
}
assert.equal(capped,104);
const pick=(id,level,t0=idx.normal,ban=[],other={})=>
  sc.statusChoice(id,level,ban,{face:{t0,t1:-1},...other},flat)?.slug;
assert.equal(pick(25,4),undefined);
assert.equal(pick(25,5),'thunder-wave');
assert.equal(pick(25,5,idx.electric),undefined);
assert.equal(pick(25,5,idx.ground),undefined);
assert.equal(pick(25,14,idx.electric),'sweet-kiss');
assert.equal(pick(25,14,idx.normal,[],{status:1}),'sweet-kiss');
assert.equal(pick(25,14,idx.normal,[],{confused:2}),'thunder-wave');
assert.equal(pick(94,100,idx.steel),'will-o-wisp');
assert.equal(pick(1,34,idx.normal,['sleep-powder']),'poison-powder');
const ekans=data.profiles[23][4], all=ekans.map(x=>x[5]).concat('glare','toxic');
assert.ok(sc.usableMoves(ekans,84,all,23).length);
assert.equal(sc.usableMoves(ekans,85,all,23).length,0);
assert.equal(pick(23,85,idx.normal,all),undefined);
assert.equal(pick(23,85,idx.normal,all.concat('belch')),'toxic');
const apply=box.trainer.applyEffect;
const target=(t0=idx.normal,t1=-1)=>({face:{t0,t1},hp:100,status:0});
const roll=x=>()=>x;
const zap=box.evaluatePokemonForUnderground(app.pokemonById.get(25),0,false,{level:100}).battleMoves.find(x=>x.slug==='zap-cannon');
assert.ok(zap.stProb<.75);
assert.equal(apply(target(),4,zap.onHit,roll(.7499)),true);
assert.equal(apply(target(),4,zap.onHit,roll(.75)),false);
assert.equal(apply(target(idx.water,idx.electric),4,1,roll(0)),false);
const mon=target();
assert.ok(apply(mon,1,1,roll(0)));
assert.ok(apply(mon,6,.3,roll(.29)));
assert.equal(mon.status,1);
assert.equal(mon.confused,3);
assert.equal(apply(mon,6,.3,roll(0)),false);
assert.equal(apply(target(idx.fire),7,.2,roll(0)),false);
const tri=target();
let seq=[.45,0];
assert.ok(apply(tri,7,.2,()=>seq.shift()));
assert.equal(tri.status,4);
assert.equal(apply({...tri,status:0},5,.75,roll(.46)),false);
assert.ok(apply({...tri,status:0},5,.75,roll(.44)));
close(sc.lockResist(2),.36);
close(sc.lockResist(3),.25);
assert.ok(!apply({...target(),hp:0},2,1,roll(0)));
assert.ok(!apply(target(idx.steel),2,1,roll(0)));
assert.equal(apply(target(),2,.30,roll(.30)),false);
const fixed=raid.investment;
for (const [key,n] of [['rare',132],['uncommon',239]]){
  const rows=fixed[key];
  assert.equal(rows.length,n);
  assert.equal(new Set(rows.map(x=>x.id)).size,n);
  const sum=x=>x.elite+x.underground;
  for(const [i,row] of rows.entries()){
    const p=app.pokemonById.get(row.id);
    assert.ok(p.finalEvolution&&!p.isMega&&!row.takesLeg&&p.gemRarity===key);
    assert.equal(row.rank,i+1);
    if(i)assert.ok(sum(rows[i-1])<=sum(row));
  }
  assert.equal(guides.investmentTiers.sections.find(x=>x.key===key).items.map(x=>x.id).join(),rows.slice(0,10).map(x=>x.id).join());
}
assert.ok(fixed.rare.some(r=>r.id===137));
assert.equal(JSON.stringify([...storage]),initial);
console.log('P1 combat OK: 527 finals, 489 status moves, 104 caps, immunity, resistance, bans, regional pools and investment ranks');
