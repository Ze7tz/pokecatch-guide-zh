'use strict';
// node scripts/bench-underground.js [app.b24eef4629.json] [--check]
// Replay offline in isolated workers. No browser, network, save or trainer input.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict');
const { Worker, isMainThread, parentPort } = require('node:worker_threads');
const root = path.resolve(__dirname, '..');
const source = process.argv.slice(2).find(x => !x.startsWith('--')) || path.join(root,'app.b24eef4629.json');
const count = 40, starts = [1,25,50,75,100,150], stops = [200,250,300,350,400];
// Negative IDs denote Sp. Atk taste. Each line keeps the order of the original 10-team preset.
const base = {
  lush:[250,-485,73061], galleries:[639,-64602,73761], frozen:[486,644,-73821],
  industrial:[-483,64501,74451], crystal:[494,-643,72141], hideout:[-717,716,73831],
  meteor:[-382,-48701,72481], flooded:[487,64601,-71811], volcanic:[383,-484,-74601],
  ancient:[-249,-49317,73761]
};
const extra = {
  lushFree:[250,-485,72121], galleriesFree:[639,-64602,73061],
  ancientFree:[-249,716,-73821], hideoutFree:[-385,-717,73831], frozenFree:[486,644,73761],
  ancientMixed:base.ancient, ancientNormal:base.ancient, ancientFull:base.ancient,
  ancientFixed:base.ancient, ancientBare:base.ancient,
  industrialOld:[-483,64501,73761], meteorShark:[-382,-48701,74451], meteorOld:[-382,-48701,71301],
  hideoutBlue:[-717,-716,73831], ancientBlue:[-249,-716,-73821],
  ossuaryWater:[-382,-48701,71301], darkWater:[-382,-48701,71301],
  ossuaryGrass:[-382,-48701,-70031], darkSand:[-382,-48701,72481],
  dark:base.ancient, ossuary:base.ancient, darkFull:base.ancient, ossuaryFull:base.ancient,
  galleriesAlt:[638,-64602,73761], frozenAlt:[145,644,-73821],
  crystalAlt:[244,-643,72141], crystalBlaze:[494,-643,72571], hideoutAlt:[-385,716,73831],
  floodedAlt:[487,64601,-70031], volcanicAlt:[383,-245,-74601], lushBlaze:[250,-485,72571]
};
const teams = {...base,...extra};
const zone = name => name.match(/^[a-z]+/)[0];
function engine() {
  const body = fs.readFileSync(source);
  assert.equal(require('node:crypto').createHash('sha256').update(body).digest('hex'),
    '0899a39c4fc1ef7efb7c2ec38359bff4bb06c99a2898f62e67c99f1c185a3e76');
  const lines = body.toString().split(/\r?\n/);
  // Expose only synthetic state initialization, eligible loot pool, and two isolated control toggles.
  function patch(i, from, to) {
    assert.ok(lines[i-1].includes(from), from);
    lines[i-1] = lines[i-1].replace(from, () => to);
  }
  patch(53765, 'get S()', 'mock(){O=St()}, get S()');
  patch(36608, 'Math.min(Ue[1], $(Mt))', 'test.raw && a.MOVES?.[Mt]?.power ? Ue[1] : Math.min(Ue[1], $(Mt))');
  patch(58076, 'if (', 'if (test.fixed || ');
  patch(58100, 'const $a', 'test.switches++; const $a');
  patch(61444, 'return Se()', 'return test.pool = Se()');
  const raw = (i,j) => lines.slice(i-1,j).join('\n');
  const prog = [`(function(){
    const {Math,Array,Object,Number,Set,Map,JSON,String}=globalThis; const t={},a=t,cs=t,e=s=>s,Un=fn=>fn(),Mi=()=>{},To=Mi,Eo={now:()=>0},location={hostname:'offline.test',search:''};
    cs.I18n={t:e,lang:'fr'};cs._t=e;`,
    raw(1048,29293),raw(29389,47908),raw(49629,70809).trimEnd().slice(0,-1)+';',
    'return (' + replay.toString() + ')(t,test)})()'].join('\n');
  return vm.runInNewContext(prog,{test:{}},{timeout:30000});
}
function replay(t,test) {
  const G=t.Game, U=t.Underground, C=t.CONFIG.UNDERGROUND;
  return async function({name,theme,ids,start,raw,n,stops,offset}) {
    G.mock();
    const S=G.S;
    S.trainer={since:1,id:'guide41'};
    t.Adventure.ensure().unlocked=t.STORY.CHAPTERS.length;
    for (const r of t.STORY.REGIONS) if(r.dex) r.open=true;
    for (const id in G.DEX) S.dex[id]={shiny:1};
    const normal=name.endsWith('Normal')||name.endsWith('Bare');
    const make=(id,shiny=true)=>{
      const up=id<0?'spa':'atk';
      return {uid:'m'+id+Number(shiny),id:Math.abs(id),rank:5,level:100,xp:0,shiny,
        taste:{up:{[up]:25},h:id<0?'atk':'spa',n:25}};
    };
    const team=ids.map(id=>make(id,id!==-49317||!normal));
    S.mons=team.slice();
    const arc=team.find(m=>G.isArceus(m.id));
    if (arc && /Mixed|Full|Normal|Fixed/.test(name)) {
      for (const id of t.FORMS.formsOf(493)) {
        const m=make(-id,!normal&&!name.endsWith('Mixed'));
        if(m.uid!==arc.uid) S.mons.push(m);
      }
    }
    if (!t.Mega.open() || !G.regionDone('kalos') || S.mons.some(m=>!t.TASTES.valid(m.taste) ||
        G.shinyStat(m)!==(m.shiny ? .2 : 0) || G.rankOf(m)!==5)) throw Error('invalid endgame '+name);
    test.fixed=name.endsWith('Fixed');
    test.raw=raw;
    const rows=[];
    for(let i=0;i<n;i++){
      test.switches=0;
      const res=await U.simulate(team,C.THEMES.find(z=>z.key===theme),start,'guide41-'+theme+'-'+(offset+i));
      const loot=U.lootSum({res},res.floors);
      const end=(Math.max(res.end??0,res.at.at(-1)??res.steps)+1)*C.STEP_MS;
      rows.push({f:res.floors,guard:+(res.lost==='guard'),end,switches:test.switches,
        at:stops.map(f=>res.at[f-1]*C.STEP_MS||0),
        shards:loot.shards,sup:loot.geodes[4],candy:loot.items['rare-candy']||0});
    }
    if (test.pool.length!==C.LOOT.ITEMS.length) throw Error('incomplete loot pool');
    return {rows,god:arc?G.godStat(arc):0,faces:arc?G.godFaces(arc).length:0,
      config:{C,pool:test.pool.map(({of,...x})=>x),friends:t.CONFIG.FRIENDS.LOOT}};
  };
}

const jobs=[];
for(const start of starts.slice().reverse()){
  for (const name of Object.keys(teams)){
    const main = name in base || ['floodedAlt','meteorOld','ancientFull','ancientFixed','ancientMixed','ancientNormal','ancientFree','galleriesFree','lushFree','hideoutFree','frozenFree'].includes(name);
    if(start!==150&&!main) continue;
    for (const raw of main && name!=='ancientMixed' ? [false,true] : [false]) {
      const job={name,theme:zone(name),ids:teams[name],start,raw,n:count,stops,offset:0};
      jobs.push(job);
      if (start===150) jobs.push({...job,offset:count});
    }
  }
}
if (!isMainThread) {
  const run=engine();
  parentPort.on('message',async job=>parentPort.postMessage(await run(job)));
} else {
  const data={};
  const queue=[...jobs];
  let completed=0;
  function dispatch(w) {
    const job=queue.shift();
    if(!job){w.terminate();return}
    const key=[job.name,job.start,job.offset?(job.raw?'uncapped':'hold'):+job.raw].join('-');
    w.once('message',({config,...result})=>{
      data.config ||= config;
      data[key]=result;
      if(++completed===jobs.length){
        const target=path.join(root,'js/data-underground.js'), text=build(data);
        if(process.argv.includes('--check'))assert.ok(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')===text,'Underground replay data differs');
        else fs.writeFileSync(target,text);
        console.log('Underground v0.6.41 OK',completed*count,'replays');
      }
      dispatch(w);
    });
    w.postMessage(job);
  }
  for(let i=0;i<Math.min(12,require('node:os').availableParallelism());i++)dispatch(new Worker(__filename,{argv:process.argv.slice(2)}));
}

// Average random rounding is unbiased. A plate with no eligible type consumes its roll.
// Use a prefix sum on *cleared* floors, not a lookup at the rounded mean depth.
function rewards({C,pool},start){
  const L=C.LOOT, mult=C.LOOT_MULT*(C.START_BONUS[start]||1);
  const totals={money:0,shards:0,candy:0,big:0,g0:0,g1:0,g2:0,g3:0,g4:0};
  const out=[{...totals}];
  for(let f=1;f<=C.FLOORS;f++){
    if(f>=start){
      const b=L.BANDS.findLastIndex(x=>x<=f);
      totals.money+=L.FIGHT[b]*mult;
      for(const guard of [false,true]){
        if(guard && f%C.GUARD_EVERY) continue;
        if(guard) totals.shards+=L.GUARD_SHARDS[b]*mult;
        const weight=item=>guard&&!item.guard?0:(guard&&item.g||item.w)[b];
        const denom=pool.reduce((s,i)=>s+weight(i),0);
        for(const item of pool){
          const p=weight(item)/denom*(guard?L.GUARD_ROLLS:L.WALL_ROLLS)*mult;
          if(item.kind==='geode') totals['g'+item.tier]+=p;
          if(item.id==='rare-candy') totals.candy+=p;
          if(item.id==='exp-candy-big') totals.big+=p;
          if(item.kind==='money'||item.kind==='shards')
            totals[item.kind]+=p*L[item.kind.toUpperCase()][b]*(guard?L.GUARD_MULT:1);
        }
      }
    }
    out.push({...totals,eq:totals.shards+totals.money/5000+20*totals.candy+
      C.GEM_PRICE.reduce((s,v,i)=>s+v/2*totals['g'+i],0)});
  }
  return out;
}
function build(data){
  const {C,pool,friends}=data.config;
  assert.deepEqual([1,...C.START_FLOORS],starts);
  assert.equal(C.PER_DAY+C.PER_BOUGHT.reduce((a,b)=>a+b),10);
  assert.equal(pool.length,18);
  assert.deepEqual(C.GEM_PRICE,[100,170,340,1000,5000]);
  assert.equal(friends.at(-1),.15);
  const round=x=>+x.toFixed(6);
  const mean=(rows,fn)=>round(rows.reduce((s,x,i)=>s+fn(x,i),0)/rows.length);
  const output={version:'0.6.41',runs:jobs.length*count,base:Object.keys(base),teams,starts:[],stops,stats:{},matrix:{}};
  for(const start of starts){
    const exp=rewards(data.config,start);
    const stats=output.stats[start]={};
    output.starts.push({floor:start,bonus:C.START_BONUS[start]||1,seconds:(C.WALL_FROM[start]||C.WALL_MS)/1000});
    const timed=[];
    // Sanity check actual lootSum against expectations over the seed panel.
    const checks={shards:0,candy:0,sup:0};
    let samples=0;
    for(const name in teams){
      const get=k=>data[[name,start,k].join('-')];
      if(!get(0))continue;
      const {god,faces}=get(0);
      const rows=get(0).rows.concat(get('hold')?.rows||[]);
      const raw=get(1)?.rows.concat(get('uncapped')?.rows||[]);
      assert.equal(rows.length,start===150?80:40);
      if(raw)assert.equal(raw.length,rows.length);
      if((name in base && name!=='flooded')||name==='floodedAlt')timed.push(...rows);
      const fields=['shards','candy','big','g3','g4','eq'];
      const f=rows.map(r=>r.f);
      const o=stats[name]={n:f.length,fl:mean(rows,r=>r.f),lo:Math.min(...f),hi:Math.max(...f),
        losses:rows.filter(r=>r.guard).length,min:mean(rows,r=>r.end/60000),
        ...Object.fromEntries(fields.map(k=>[k,mean(rows,r=>exp[r.f][k])]))};
      if(god)Object.assign(o,{god,faces,switches:mean(rows,r=>r.switches)});
      if(start===150)o.split=[mean(rows.slice(0,count),r=>r.f),mean(rows.slice(count),r=>r.f)];
      if(raw)o.cap={fl:mean(rows,(r,i)=>r.f-raw[i].f),changed:rows.filter((r,i)=>r.f!==raw[i].f).length,
        ...Object.fromEntries(['shards','g4','eq'].map(k=>[k,mean(rows,(r,i)=>exp[r.f][k]-exp[raw[i].f][k])]))};
      samples+=rows.length;
      for(const r of rows)for(const k of Object.keys(checks))checks[k]+=r[k]-exp[r.f][k==='sup'?'g4':k];
    }
    assert.ok(Math.abs(checks.shards)<samples*2 && Math.abs(checks.candy)<samples && Math.abs(checks.sup)<samples*.1);
    assert.deepEqual(stats.ancientFixed.fl,stats.ancientMixed.fl);
    assert.deepEqual(getFloors('ancientFixed'),getFloors('ancientMixed'));
    function getFloors(name){return data[name+'-'+start+'-0'].rows.map(x=>x.f)}
    assert.equal(stats.ancientFull.faces,18);
    assert.equal(stats.ancientFixed.switches,0);
    assert.ok(stats.ancientFull.switches>0);
    assert.equal(stats.ancientMixed.faces,1);
    assert.equal(stats.ancientMixed.god,.2);
    assert.equal(stats.ancient.god,.01);
    output.matrix[start]=stops.map((f,i)=>{
      const times=timed.map(r=>r.at[i]).filter(Boolean);
      assert.ok(times.length);
      return {n:times.length,minutes:mean(times,x=>x/60000),
        ...Object.fromEntries(Object.entries(exp[f]).map(([k,v])=>[k,round(v)]))};
    });
  }
  return '// Generated by scripts/bench-underground.js from v0.6.41.\nwindow.PC_UG_REPLAY = '+JSON.stringify(output)+';\n';
}
