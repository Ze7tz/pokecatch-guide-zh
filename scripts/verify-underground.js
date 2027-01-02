'use strict';

// 此脚本只操作 verify.js 的 Map 存档及 VM 中的模拟个体。
const { PCBox: box, PCScoring: scoring, PCApp: app } = site;
const ug = box.underground;
const env = scoring.ensureCompiledEnv(site.PC_WEIGHT_DATA, typeKeys);
const el = id => site.document.getElementById(id);
const snapshot = () => {
  el('box-btn-export').onclick();
  return el('io-textarea').value;
};
const before = snapshot();
const profiles = site.PC_WEIGHT_DATA.profiles;
const mons = [493,49301,49302].map(id=>({id,level:100,rank:5}));
mons.push({id:49317,shiny:true,rank:5,level:100}, {id:493,shiny:true,rank:5,level:100},
  {id:49304,level:37,rank:2,up:{atk:10},h:'spa',ban:['cut']});
box.importBoxPayload({format:'pc-box-1',mons});
const saved = new Map(storage);
const exported = snapshot();
const units = box.getAllOwnedUnits(true);
const unit = key => units.find(u=>u.unitKey===key);
const origin = unit('493:n'), fire = unit('49301:n'), water = unit('49302:n');
const faces = ug.dispatchFaces(origin);
assert.equal(faces.map(u=>u.unitKey).sort().join(','),'49301:n,49302:n,49304:n,493:n');
assert.equal(ug.dispatchFaces(unit('493:s')).length,2);
assert.ok(ug.dispatchFaces(unit('493:s')).every(u=>u.shiny));
assert.ok(!faces.includes(unit('49317:s')));
assert.ok(!faces.some(u=>u.id===49303));
assert.ok(Math.abs(origin.mult / 1.15**5 - 1.04)<1e-10, '同形态的普通和异色满阶只能计一次神格');
const electric = faces.find(u=>u.id===49304);
assert.equal(electric.realStats.level,37);
assert.equal(electric.rank,2);
assert.equal(electric.meta.up.atk,10);
assert.equal(electric.meta.h,'spa');
assert.ok(electric.battleMoves.every(m=>m.slug!=='cut' && profiles[49304][4].some(r=>r[5]===m.slug && r[6]<=37)));
assert.ok(fire.battleMoves.some(m=>m.slug==='judgment-fire' && m.tIdx===scoring.TYPE_IDX.fire));
assert.ok(water.battleMoves.some(m=>m.slug==='judgment-water' && m.tIdx===scoring.TYPE_IDX.water));

// 严格超过 0.05 才切换。这个留场加分不应进入之后的队员比较。
const select = delta => ug.chooseFace(fire,[water,fire],u=>u===fire ? 0 : delta);
assert.equal(select(0.05).face,fire);
assert.equal(select(0.05).oa,0);
assert.equal(select(0.050001).face,water);
assert.equal(select(0.050001).oa,0.050001);
const slot = {origin,face:origin,hp:Math.floor(origin.realStats.hp*0.43),status:5,sleep:2,bit:1};
const expectedHp = Math.round(electric.realStats.hp * (slot.hp/origin.realStats.hp));
assert.equal(ug.changeFace(slot,electric),true);
assert.equal(slot.hp,expectedHp);
assert.equal(slot.face.realStats,electric.realStats);
assert.equal(slot.face.battleMoves,electric.battleMoves);
assert.equal(slot.status,5);
assert.equal(slot.sleep,2);
assert.equal(slot.bit,1);
slot.hp = 0;
assert.equal(ug.changeFace(slot,water),false);
assert.equal(slot.hp,0);
ug.healTeam([slot]);
assert.equal(slot.face,origin);
assert.equal(slot.hp,origin.realStats.hp);
assert.equal(slot.status+slot.sleep+slot.bit,0);
slot.hp=1;
assert.ok(ug.changeFace(slot,electric));
assert.equal(slot.hp,1);

// 固定属性的野怪和守卫，让真实模拟循环必须先用火形态，再用水形态。
const foe = type => {
  const t0 = scoring.TYPE_IDX[type];
  return { t0,t1:-1,name:type,stats:{level:100,hp:240,atk:80,def:110,spa:80,spd:110,spe:1},
    moves:scoring.getCompactMoves([[type,3,80,100,'','test']],t0,-1) };
};
const grass = foe('grass'), wet = foe('water');
const testEnv = {flatChart:env.flatChart,ugZones:{test:{wild:[grass],guard:[wet]}}};
const simulate = () => box.simulateTeamFloors([origin],'test',testEnv,2,1000);
const result = simulate();
assert.equal(result.cappedRuns,2);
assert.equal(result.firstFloorLosses,0);
const wall = { ...grass, stats:{ ...grass.stats, hp:1e8, atk:1e6, spa:1e6, spe:1e6 } };
const lost = box.simulateTeamFloors([origin],'test',{
  flatChart:env.flatChart,ugZones:{test:{wild:[wall],guard:[wet]}}
},1,150);
assert.equal(lost.firstFloorLosses,1);
assert.equal(lost.avg,149);
assert.equal(lost.cappedRuns,0);
assert.equal(result.maxFloor,1000);
assert.equal(result.med,1000);
assert.equal(result.formUses[49301],6);
assert.equal(result.formUses[49302],2);
assert.equal(result.switches,4);
assert.deepEqual(result,simulate());
assert.equal(origin.id,493);
assert.equal(origin.hp,undefined);
assert.equal(origin.realStats.hp,box.calcUnitRealStats(origin.entry,origin.rank,false).hp);
assert.throws(()=>box.simulateTeamFloors([origin],'test',testEnv,1,0));
assert.equal(ug.floorConfig(1).level,30);
assert.equal(ug.floorConfig(25).level,47);
assert.equal(ug.floorConfig(99).high,0);
assert.equal(ug.floorConfig(100).high,1);
assert.equal(ug.floorConfig(150).rank,1);
assert.equal(ug.floorConfig(150).high,2);
assert.equal(ug.floorConfig(250).extra,0);
assert.equal(ug.floorConfig(400).extra,2);
assert.equal(ug.floorConfig(350).over,1);
assert.equal(ug.floorConfig(351).over,1.01);
const dispatch = box.computeOptimalDispatch(['volcanic','flooded','crystal','ancient'],3);
const picks = dispatch.teams.flatMap(t=>t.picks);
assert.equal(picks.length,2);
assert.equal(new Set(picks.map(p=>p.unit.variant)).size,2);
assert.ok(dispatch.teams.every(t=>t.picks.length<=1));
assert.ok(dispatch.teams.filter(t=>t.sim).every(t=>t.sim.startFloor===150));
const start = el('dispatch-start-floor');
assert.equal(start.options.map(o=>o.value).join(','),'1,25,50,75,100,150');
start.value='1';
start.onchange();
assert.ok(el('dispatch-summary').textContent.includes('第 1 层'));
start.value='150';
start.onchange();
assert.equal(snapshot(),exported);
assert.deepEqual(new Map(storage),saved);
box.importBoxPayload({format:'pc-box-1',mons:[493,...Array.from({length:17},(_,i)=>49301+i)]
  .map(id=>({id,rank:5,level:100}))});
assert.ok(Math.abs(box.getMultiplier(5,false,app.pokemonById.get(493))/1.15**5 - 1.2)<1e-10);
box.importBoxPayload(JSON.parse(before));
assert.equal(snapshot(),before);
console.log('P1 underground OK: same-color forms, switching, HP/status, camp, guards, floor limits, deploy slots and storage');

// Check offline panels separately from the live 60-run personal-box estimator.
{
  const {stats,starts,stops,matrix,runs}=site.PC_UG_REPLAY;
  const {undergroundOneMap:map,undergroundStartFloorFaq:faq}=site.PC_GUIDES;
  const storeBefore=new Map(storage);
  assert.equal(runs,13080);
  assert.equal(starts.map(x=>x.floor).join(','),'1,25,50,75,100,150');
  assert.equal(starts.map(x=>x.bonus).join(','),'1,1,1.05,1.1,1.15,1.3');
  assert.equal(starts.map(x=>x.seconds).join(','),'30,28,25,22,18,10');
  assert.equal(faq.rows.length,5);
  assert.equal(faq.live.length,6);
  assert.equal(faq.rows.map(row=>starts[row.cells.findIndex(x=>x.best)].floor).join(','),'50,100,100,150,150');
  for(const {floor} of starts){
    const p=stats[floor];
    assert.equal(p.ancient.n,floor===150?80:40);
    assert.equal(p.ancient.god,.01);
    assert.equal(p.ancientMixed.god,.2);
    assert.equal(p.ancientMixed.faces,1);
    assert.equal(p.ancientFixed.faces,18);
    assert.equal(p.ancientFull.faces,18);
    assert.equal(p.ancientMixed.fl,p.ancientFixed.fl);
    assert.equal(p.ancientFixed.switches,0);
    assert.ok(p.ancientFull.switches>0);
    assert.ok(p.ancientFull.fl>p.ancientFixed.fl);
    for(const [i,x] of matrix[floor].entries()){
      const eq=x.shards+x.money/5000+x.candy*20+x.g0*50+x.g1*85+x.g2*170+x.g3*500+x.g4*2500;
      assert.ok(Math.abs(eq-x.eq)<.002);
      assert.ok(x.minutes>0 && x.n>0);
      if(i)assert.ok(x.g4>matrix[floor][i-1].g4);
    }
  }
  for(const [i,row] of faq.rows.entries()){
    assert.equal(row.falls,stops[i]);
    const values=starts.map(x=>matrix[x.floor][i]);
    const bound=.98*Math.max(...values.map(x=>x.eq));
    const fastest=Math.min(...values.filter(x=>x.eq>=bound).map(x=>x.minutes));
    assert.equal(row.cells.length,6);
    for(const [j,cell] of row.cells.entries()){
      assert.equal(cell.gold,values[j].eq>=bound);
      assert.equal(cell.best,values[j].minutes===fastest);
      assert.equal(cell.n,values[j].n);
    }
  }
  const p=stats[150];
  assert.equal(p.ancientFull.fl-p.ancientFixed.fl,7.5);
  assert.equal(p.ancientFull.losses,1);
  assert.equal(p.ancientFixed.losses,7);
  assert.ok(p.floodedAlt.split.every((v,i)=>v>p.flooded.split[i]));
  assert.equal(p.floodedAlt.cap.changed,34);
  assert.ok(p.crystal.cap.fl>0 && p.industrial.cap.fl<0);
  assert.equal(map.benchmarks.length,6);
  let last=Infinity;
  for(const b of map.benchmarks){
    const key=b.presetKey, preset=map.presets[key], used=new Set();
    let sum=0, borrowed=0, arcs=0;
    for(const z of map.zones){
      const tm=preset.overrides[z.key]||z.teams[0];
      assert.equal(tm.members.length,3);
      assert.ok(tm.members.filter(m=>m.borrow).length<=1);
      assert.ok(tm.members.filter(m=>m.id>=70000).length<=1);
      sum+=tm.fl;
      for(const m of tm.members){
        assert.ok(app.pokemonById.has(m.id));
        if(m.alt)assert.ok(app.pokemonById.has(m.alt.id));
        if(m.id===49317){arcs++;assert.equal(m.shiny,key!=='normal')}
        if(m.borrow){borrowed++;assert.equal(m.id,73761);continue}
        assert.ok(!used.has(m.id));used.add(m.id);
      }
    }
    assert.equal(arcs,key==='noArc'?0:1);
    assert.equal(borrowed,key==='zeroBorrow'?0:1);
    assert.equal(used.size+borrowed,30);
    assert.ok(Math.abs(sum-b.fl)<1e-8 && sum<=last);
    last=sum;
  }
  assert.equal(map.zones.find(z=>z.key==='flooded').teams[0].members[2].id,70031);
  assert.deepEqual(new Map(storage),storeBefore);
  console.log('P1 underground guide OK: 6 presets, 30 cells, cap and fixed-form controls');
}

// Theme rankings use the game replay panels, independent of the local box.
{
  const {PC_THEME_DATA:d,PC_GUIDES:g,PCScoring,PC_ENGINE_DATA:engine}=site;
  const ids=new Map(site.PC_DEX.map(row=>[row[0],row]));
  const beforeRanks=new Map(storage);
  assert.equal(d.version,'0.6.41');
  assert.equal(d.n,24);
  assert.equal(d.pool.join(','),'459,50,18');
  assert.equal(d.panels.length,24);
  const keys=PCScoring.undergroundZoneNames.map(z=>z.key).join(',');
  const validTeam=team=>{
    assert.equal(new Set(team).size,3);
    assert.ok(team.filter(id=>ids.get(id)[14]).length<=1);
    const singles=team.map(id=>engine.singleMap[id]).filter(Boolean);
    assert.equal(singles.length,new Set(singles).size);
    assert.ok(!engine.teamApart.some(([id,others])=>team.includes(id)&&others.some(x=>team.includes(x))));
  };
  let replayCount=0;
  for(const [rank,guide] of [[5,g.undergroundGuideRank5],[0,g.undergroundGuide]]){
    assert.equal(guide.zones.length,12);
    assert.equal(guide.zones.map(z=>z.key).join(','),keys);
    assert.ok(guide.version.includes('0.6.41'));
    for(const z of guide.zones){
      const key=({shadowy:'dark',tunnels:'galleries'})[z.key]||z.key;
      const panel=d.panels.find(p=>p.rank===rank&&p.key===key);
      assert.equal(z.foes.join(','),panel.foes.join(','));
      assert.equal(z.leads.length,2);
      const {single,fixed,auto,better,worse}=z.arc;
      const distinct=new Set([...z.best,...z.noLeg].map(p=>p.id));
      replayCount+=527*4+(panel.finalists+20+6+1+distinct.size+8+6+5)*d.n;
      for(const group of [z.best,z.noLeg,z.bestMega]){
        assert.equal(group.length,8);
        if(group!==z.bestMega)assert.equal(new Set(group.map(p=>p.base)).size,8);
        for(const [i,row] of group.entries()){
          assert.ok(ids.get(row.id)[8]);
          assert.equal(!!ids.get(row.id)[14],group===z.bestMega);
          if(group===z.noLeg)assert.equal(!!row.legend,false);
          if(group===z.bestMega)validTeam([...z.leads,row.id]);
          if(i)assert.ok(group[i-1].score>=row.score);
        }
      }
      const common=z.noLeg.slice(0,3).map(p=>p.id);
      validTeam(common);
      assert.equal(z.common.id,common[2]);
      assert.equal(z.arc.confirm.length,3);
      assert.ok(z.arc.confirm.every(x=>Number.isInteger(x)&&x>0&&x<=1000*d.n));
      if(rank===0)assert.equal(z.arc.confirm[0],z.arc.confirm[1]);
      validTeam([...z.leads,z.regular.id]);
      validTeam([...z.leads,auto.id]);
      assert.equal(single.id,fixed.id);
      assert.equal(fixed.id,auto.id);
      assert.equal(single.faces,1);
      assert.equal(single.god,rank ? .01 : 0);
      assert.equal(fixed.god,rank ? .2 : 0);
      assert.equal(fixed.god,auto.god);
      assert.equal(auto.faces,18);
      assert.equal(fixed.faces,18);
      assert.equal(fixed.switches+single.switches,0);
      assert.ok(auto.switches>0 && better+worse<=d.n);
      if(!rank)assert.equal(single.score,fixed.score);
      for(const r of [...z.best,...z.noLeg,...z.bestMega,z.regular,z.common,single,fixed,auto]){
        assert.equal(r.fl,r.score/d.n);
        assert.ok(r.fl>0&&r.fl<=1000&&r.guards>=0&&r.guards<=d.n);
        assert.ok(r.changed>=0&&r.changed<=d.n);
        assert.ok(Number.isInteger(r.delta));
        if(!r.changed)assert.equal(r.delta,0);
      }
    }
  }
  assert.equal(replayCount,d.runs);
  assert.equal(d.runs,110328);
  const zone=(data,key)=>data.zones.find(z=>z.key===key);
  const full=g.undergroundGuideRank5, zero=g.undergroundGuide;
  const v=zone(full,'volcanic').arc;
  assert.equal(v.auto.score-v.fixed.score,683);
  assert.equal(v.confirm[2]-v.confirm[1],799);
  const tunnels=zone(zero,'tunnels').arc;
  assert.ok(tunnels.auto.score<tunnels.fixed.score && tunnels.confirm[2]<tunnels.confirm[1]);
  assert.equal(zone(zero,'flooded').leads.join(','),'64602,483');
  const capSummary=data=>{
    const cards=data.zones.flatMap(z=>[...new Map([...z.best,...z.noLeg,...z.bestMega].map(m=>[m.id,m])).values()]);
    return [cards.length*d.n,cards.reduce((s,x)=>s+x.changed,0)].join('/');
  };
  assert.equal(capSummary(full),'6792/1095');
  assert.equal(capSummary(zero),'6792/213');
  assert.deepEqual(new Map(storage),beforeRanks);
  console.log('P1 theme rankings OK: 12 themes at both ranks, 576 seats, legal partners, matched controls and storage');
}
