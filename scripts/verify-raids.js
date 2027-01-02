'use strict';
// 无需应用包、网络和玩家存档。源码对照另运行 build-raids.js --check。
const {PC_RAID_DATA:d,PCRaids:api,PC_GUIDES:g,PC_ENGINE_DATA:engine}=site;
const saved=JSON.stringify([...storage]);
const dex=new Set(site.PC_DEX.map(r=>r[0]));
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9,x+' != '+y);
assert.equal(engine.bossVersion,'0.6.41');
assert.equal(d.ids.length,527);
assert.ok(d.ids.every(id=>dex.has(id)));
assert.equal(Object.keys(d.stages).length,71);
for (const [id,burst,hp,power,cHp,cPower] of engine.bosses) {
  const s=d.stages[id];
  assert.equal(s.length,6);
  assert.ok(s.flat().every(n=>n>0&&Number.isFinite(n)));
  assert.equal(s[4].join(),[hp,power].join());
  assert.equal(s[5].join(),[cHp,cPower].join());
  assert.equal(!!burst,!!d.moves[id]);
  if (burst) assert.ok(site.PC_MOVE_ZH[d.moves[id]]);
}
near(d.stages[38602][5][1],5.152648);
near(d.stages[38603][5][1],3.77454);
near(d.stages[71501][5][0],1.3585995);
near(d.arc[0][0],2.624);
near(d.arc[4][1],1.2192);
near(d.arc[5][1],1.0443);
const env=site.PCScoring.ensureCompiledEnv(site.PC_WEIGHT_DATA,typeKeys);
const counter=(id,def,best)=>site.PCScoring.bossCounter(env.bosses.find(b=>b.id===id),
  d.types.indexOf(def),-1,env.flatChart,{slug:best}).slug;
assert.equal(counter(150,'normal'),'psyshock');
assert.equal(counter(150,'dark','aura-sphere'),'swift');
assert.equal(counter(150,'dark','swift'),'ancient-power');
assert.equal(counter(71501,'ghost'),'psychic');
assert.equal(counter(73841,'fairy'),'fly');
for (const pool of [env.bosses,env.chromaBosses]) {
  assert.equal(pool.filter(b=>b.field).length,8);
  near(pool.find(b=>b.id===73841).field[d.types.indexOf('ice')],.5);
  near(pool.find(b=>b.id===71501).field[d.types.indexOf('psychic')],1.1);
}
assert.equal(d.posters.map(ids=>ids.join()).join('|'),'71501,71502|77191|73801,73811|73821,73831,73841');
for (const [n,p] of [[0,.01],[249,.01],[250,.011],[251,.012],[1238,.999],[1239,1],[2000,1]]) near(api.odds(n),p);
function team(ids,world,elite=true) {
  assert.equal(ids.length,6);
  assert.equal(new Set(ids).size,6);
  assert.ok(ids.every(id=>dex.has(id)&&(!world||!d.plates.includes(id))));
  assert.ok(ids.filter(id=>d.megas.includes(id)).length<=1);
  for(const [id,others] of d.apart) if(ids.includes(id)) assert.ok(!others.some(i=>ids.includes(i)));
  if (elite) {
    assert.ok(ids.filter(id=>d.legends.includes(id)).length<=1);
    assert.equal(new Set(ids.map(i=>d.species[i])).size,6);
  }
}
for (const list of d.catchTeams) team(list.map(Math.abs),true,false);
for (const key of ['first',...d.types]){
  const used=new Set(),teams=d.shield[key];
  assert.equal(teams.length,3);
  for (const rows of teams){
    team(rows.map(r=>r[0]),true,false);
    for(const [id,mul,damage] of rows){
      assert.ok(!used.has(id)&&damage>0);
      used.add(id);
      const types=site.PC_DEX.find(r=>r[0]===id)[6];
      const strong=types.some(slot=>site.PC_WEIGHT_DATA.chart[typeKeys.get(slot)]?.[key]>1);
      assert.equal(mul,strong?1.5:1);
    }
  }
}
assert.equal(d.shield.first[0][0].join(),'71502,1,69520');
assert.equal(d.shield.dragon[0][0].join(),'73841,1.5,96840');
function stages(entries,world){
  assert.equal(entries.length,5);
  entries.forEach(([a,b,plan,subs],i)=>{
    assert.ok(a>=5&&a<=95&&a%5===0);
    assert.ok(i===4?b>=5&&b<=95&&b%5===0:b===null);
    const first=plan.map(Math.abs),second=subs.map(Math.abs);
    team(first,world);
    team(second,world);
    assert.ok(second.every(id=>!first.includes(id)&&!d.legends.includes(id)&&!d.megas.includes(id)));
  });
}
assert.equal(api.trioKey([1,1,3]),null);
assert.equal(api.trioKey([0,2,18]),null);
assert.equal(Object.keys(d.trios).length,816);
for(let i=0;i<16;i++) for(let j=i+1;j<17;j++) for(let k=j+1;k<18;k++){
  const key=api.trioKey([k,i,j]);
  assert.equal(key,[i,j,k].join('-'));
  stages(d.trios[key],true);
}
for(const id of d.posters.flat()){
  stages(d.teams[id],false);
  assert.equal(new Set(d.ranks[id]).size,d.ids.length);
}
assert.equal(g.legendaryTiers.tiers.flatMap(t=>t.items).length,87);
assert.equal(g.megaTop20.items.length,20);
assert.equal(g.megaTop20.bestChroma.length,5);
const ids=new Set();
for(const [i,section] of g.shinyLegendaryMegaRaids.sections.entries()){
  const list=section.tiers.flatMap(t=>t.items);
  assert.equal(list.length,[50,40,20][i]);
  list.forEach(({id,score},n)=>{
    assert.ok(!ids.has(id)&&+score>0&&(!n||+score>=+list[n-1].score));
    ids.add(id);
  });
}
assert.equal(JSON.stringify([...storage]),saved);
console.log('P1 raids OK: 71 × 6 stages, 19 shield settings, 816 trios + 8 Tuesday bosses, 8240 teams, pity, ranking and storage');
