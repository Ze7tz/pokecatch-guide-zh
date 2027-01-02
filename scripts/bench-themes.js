'use strict';
// node scripts/bench-themes.js [app.b24eef4629.json] [--check]
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const assert=require('node:assert/strict');
const {Worker,isMainThread,parentPort}=require('node:worker_threads');
const root=path.resolve(__dirname,'..');
const source=process.argv.slice(2).find(s=>!s.startsWith('--'))||path.join(root,'app.b24eef4629.json');

function engine(){
  const body=fs.readFileSync(source);
  assert.equal(require('node:crypto').createHash('sha256').update(body).digest('hex'),
    '0899a39c4fc1ef7efb7c2ec38359bff4bb06c99a2898f62e67c99f1c185a3e76');
  const lines=body.toString().split(/\r?\n/);
  function patch(n,from,to){
    assert.ok(lines[n-1].includes(from),from);
    lines[n-1]=lines[n-1].replace(from,()=>to);
  }
  patch(53765,'get S()', 'mock(){O=St()}, get S()');
  patch(36608,'Math.min(Ue[1], $(Mt))','test.raw && a.MOVES?.[Mt]?.power ? Ue[1] : Math.min(Ue[1], $(Mt))');
  patch(58076,'if (','if (test.fixed || ');
  patch(58100,'const $a','test.switches++; const $a');
  // Loot is generated after the fight. Rankings use only the cleared floor and defeat cause.
  patch(61409,'Je($n, Da, yt, _)','[]');
  const raw=(i,j)=>lines.slice(i-1,j).join('\n');
  const prog=[`(function(){
    const {Math,Array,Object,Number,Set,Map,JSON,String}=globalThis;
    const t={},a=t,cs=t,e=s=>s,Un=fn=>fn(),Mi=()=>{},To=Mi,Eo={now:()=>0},location={hostname:'offline.test',search:''};
    cs.I18n={t:e,lang:'fr'};cs._t=e;`,
    raw(1048,29293),raw(29389,47908),raw(49629,70809).trimEnd().slice(0,-1)+';',
    'return ('+replay.toString()+')(t,test)})()'].join('\n');
  return vm.runInNewContext(prog,{test:{}},{timeout:30000});
}

function replay(t,test){
  const G=t.Game, U=t.Underground, C=t.CONFIG.UNDERGROUND;
  const forms=t.FORMS.formsOf(493);
  const finals=Object.values(G.DEX).filter(x=>!t.EVOLUTIONS[x.id]?.length).map(({id})=>({
    id,base:t.FORMS.baseOf(id),legend:G.isLegend(id),mega:t.FORMS.isMega(id),arc:G.isArceus(id)
  }));
  for(const r of t.STORY.REGIONS)if(r.dex)r.open=true;
  async function run({key,rank,ids,mode,raw,offset,n}){
    G.mock();
    const S=G.S;
    S.trainer={since:1,id:'themes41'};
    t.Adventure.ensure().unlocked=t.STORY.CHAPTERS.length;
    const make=(id,i)=>({uid:'m'+i,id,rank,level:100,xp:0,shiny:false});
    const team=ids.map(make);
    S.mons=team.slice();
    const arc=team.find(x=>G.isArceus(x.id));
    if(mode==='fixed'||mode==='auto'){
      for(const id of forms)if(id!==arc.id)S.mons.push(make(id,id));
    }
    test.fixed=mode==='fixed';
    test.raw=!!raw;
    const faces=arc?G.godFaces(arc).length:0, god=arc?G.godStat(arc):0;
    const zone=C.THEMES.find(z=>z.key===key);
    if(!G.regionDone('kalos')||!zone||team.filter(x=>G.isArceus(x.id)).length>1||
       team.filter(x=>G.isMegaMon(x)).length>1||team.some(x=>G.rankOf(x)!==rank||G.shinyStat(x)!==0))throw Error('invalid roster');
    const rows=[];
    for(let i=offset;i<offset+n;i++){
      test.switches=0;
      const r=await U.simulate(team,zone,1,'themes41-'+key+'-'+i);
      rows.push([r.floors,+(r.lost==='guard'),test.switches]);
    }
    return {rows,faces,god};
  }
  return {finals,apart:t.CONFIG.TEAM_APART,zones:C.THEMES.map(({key,types})=>({key,types})),run};
}

if(!isMainThread){
  const {run}=engine();
  parentPort.on('message',async batch=>{
    const results=[];
    for(const job of batch)results.push(await run(job));
    parentPort.postMessage(results);
  });
}

const workers=[];
const keyOf=j=>[j.rank,j.key,j.ids.join('.'),(j.mode||'base')+(j.holdout?'-confirm':''),+!!j.raw].join('/');
const data=new Map();
function pool(jobs,label){
  const start=Date.now();
  let next=0,done=0;
  async function lane(w){
    while(next<jobs.length){
      const batch=jobs.slice(next,next+=3);
      const answers=await new Promise((resolve,reject)=>{
        const failed=err=>reject(err);
        w.once('error',failed);
        w.once('message',x=>{w.off('error',failed);resolve(x)});
        w.postMessage(batch);
      });
      batch.forEach((job,i)=>{
        const k=keyOf(job), v=answers[i], prev=data.get(k);
        assert.equal(prev?.rows.length||0,job.raw||job.mode||job.holdout?0:job.offset);
        if(prev)prev.rows.push(...v.rows);
        else data.set(k,v);
      });
      done+=batch.length;
      if(done%600===0||done===jobs.length)console.log(label,done,'/',jobs.length,Math.round((Date.now()-start)/1000)+'s');
    }
  }
  return Promise.all(workers.map(lane));
}
const triple=id=>[id,id,id];
const task=(z,ids,n,offset=0,mode='',raw=false)=>({rank:z.rank,key:z.key,ids,n,offset,mode,raw});
async function main(){
  const {finals:all,zones,apart}=engine();
  const site={};vm.runInNewContext(fs.readFileSync(path.join(root,'js/data-dex.js'),'utf8'),{window:site});
  const ids=new Set(site.PC_DEX.filter(p=>p[8]).map(p=>p[0]));
  const finals=all.filter(m=>ids.has(m.id));
  assert.equal(finals.length,527);
  assert.equal(zones.length,12);
  const mons=finals.filter(x=>!x.arc&&!x.mega);
  const megas=finals.filter(x=>x.mega);
  const arcs=finals.filter(x=>x.arc);
  assert.deepEqual([mons.length,megas.length,arcs.length],[459,50,18]);
  const panels=zones.flatMap(z=>[0,5].map(rank=>({...z,rank})));
  for(let i=0;i<Math.min(16,require('node:os').availableParallelism());i++)
    workers.push(new Worker(__filename,{argv:process.argv.slice(2)}));
  // Do not reuse screening outcomes for the final means. Pair all modes on seeds 4–27.
  await pool(mons.flatMap(m=>panels.map(z=>task(z,triple(m.id),4))),'screen');
  const get=(z,ids,mode='',raw=false)=>data.get(keyOf(task(z,ids,0,0,mode,raw)));
  const sum=(rows,i)=>rows.reduce((s,r)=>s+r[i],0);
  const N=24;
  const detail=(z,m,ids,screen=false,mode='',raw=false)=>{
    const {rows,god,faces}=get(z,ids,mode,raw);
    const sample=screen?rows.slice(0,4):rows.slice(-N);
    assert.equal(sample.length,screen?4:N);
    return {id:m.id,base:m.base,legend:m.legend,score:sum(sample,0),guards:sum(sample,1),
      ...(m.arc?{faces,god,switches:sum(sample,2)}:{})};
  };
  const order=(a,b)=>b.score-a.score||a.guards-b.guards||a.id-b.id;
  const unique=list=>list.filter((p,i)=>list.findIndex(m=>m.base===p.base)===i);
  for(const z of panels){
    const first=mons.map(m=>detail(z,m,triple(m.id),true)).sort(order);
    const selected=new Set([...first.slice(0,26),...first.filter(m=>!m.legend).slice(0,22)].map(m=>m.id));
    z.finalists=mons.filter(m=>selected.has(m.id));
  }
  await pool(panels.flatMap(z=>z.finalists.map(m=>task(z,triple(m.id),N,4))),'finals');
  const pair=(z,id)=>[...z.leads,id];
  const allowed=ids=>!apart.some(([a,others])=>ids.includes(a)&&others.some(id=>ids.includes(id)));
  for(const z of panels){
    const list=unique(z.finalists.map(m=>detail(z,m,triple(m.id))).sort(order));
    z.best=list.slice(0,8);
    z.noLeg=list.filter(m=>!m.legend).slice(0,8);
    const leads=[];
    for(const m of list)if(leads.length<3&&allowed([...leads,m.id]))leads.push(m.id);
    assert.equal(leads.length,3);
    z.leads=leads.slice(0,2);
    z.third=leads[2];
    z.singles=[...new Set([...z.best,...z.noLeg])];
    for(const m of [...arcs,...megas])assert.ok(allowed(pair(z,m.id)));
  }
  await pool(panels.flatMap(z=>[...megas,...arcs].map(m=>task(z,pair(z,m.id),4))),'partner screen');
  for(const z of panels){
    const pick=(pool,n)=>pool.map(m=>detail(z,m,pair(z,m.id),true)).sort(order).slice(0,n);
    z.megaFinal=pick(megas,20);
    z.arcFinal=pick(arcs,6);
  }
  await pool(panels.flatMap(z=>[
    ...[...z.megaFinal,...z.arcFinal].map(m=>task(z,pair(z,m.id),N,4)),
    task(z,pair(z,z.third),N,4,'regular')
  ]),'partner finals');
  for(const z of panels){
    const finish=pool=>pool.map(m=>detail(z,m,pair(z,m.id))).sort(order);
    z.bestMega=finish(z.megaFinal).slice(0,8);
    z.stones=finish(z.arcFinal);
  }
  await pool(panels.flatMap(z=>{
    const ids=pair(z,z.stones[0].id);
    return [
      ...z.singles.map(m=>task(z,triple(m.id),N,4,'',true)),
      ...z.bestMega.map(m=>task(z,pair(z,m.id),N,4,'',true)),
      ...['fixed','auto'].flatMap(mode=>[false,true].map(raw=>task(z,ids,N,4,mode,raw))),
      task(z,ids,N,4,'',true),
      task(z,pair(z,z.third),N,4,'regular',true)
    ];
  }),'matched controls');
  // Fresh seeds for an independent check of the selected starting form.
  const extra=(z,mode)=>({...task(z,pair(z,z.stones[0].id),N,28,mode),holdout:true});
  const common=z=>z.noLeg.slice(0,3).map(m=>m.id);
  for(const z of panels)assert.ok(allowed(common(z)));
  await pool(panels.flatMap(z=>[
    ...['','fixed','auto'].map(mode=>extra(z,mode)),
    ...[false,true].map(raw=>task(z,common(z),N,4,'common',raw))
  ]),'independent checks');
  const counted=[...data.values()].reduce((s,x)=>s+x.rows.length,0);
  const output={version:'0.6.41',runs:counted,n:N,pool:[mons.length,megas.length,arcs.length],panels:[]};
  const byId=new Map(finals.map(x=>[x.id,x]));
  for(const z of panels){
    function record(id,ids,mode=''){
      const m=byId.get(id);
      const a=get(z,ids,mode).rows.slice(-N);
      const b=get(z,ids,mode,true).rows;
      assert.equal(b.length,N);
      const r=detail(z,m,ids,false,mode);
      return {...r,delta:r.score-sum(b,0),changed:a.filter((row,i)=>row[0]!==b[i][0]).length};
    }
    const one=({id})=>record(id,triple(id));
    const third=({id})=>record(id,pair(z,id));
    const lead=z.stones[0].id;
    const [single,fixed,auto]=['','fixed','auto'].map(mode=>record(lead,pair(z,lead),mode));
    assert.equal(single.faces,1);
    assert.equal(single.god,z.rank===5 ? .01:0);
    assert.equal(auto.god,z.rank===5 ? .2:0);
    assert.equal(fixed.god,auto.god);
    assert.equal(fixed.faces,18);
    assert.equal(auto.faces,18);
    assert.ok(auto.switches>0 && fixed.switches===0 && single.switches===0);
    if(z.rank===0)assert.equal(single.score,fixed.score);
    const diff=get(z,pair(z,lead),'auto').rows.map((r,i)=>r[0]-get(z,pair(z,lead),'fixed').rows[i][0]);
    const commonIds=common(z);
    const confirm=['','fixed','auto'].map(mode=>{
      const r=data.get(keyOf(extra(z,mode)));
      assert.equal(r.rows.length,N);
      return sum(r.rows,0);
    });
    if(z.rank===0)assert.equal(confirm[0],confirm[1]);
    output.panels.push({key:z.key,rank:z.rank,foes:z.types,finalists:z.finalists.length,
      best:z.best.map(one),noLeg:z.noLeg.map(one),bestMega:z.bestMega.map(third),
      leads:z.leads,regular:record(z.third,pair(z,z.third),'regular'),
      common:record(commonIds[2],commonIds,'common'),arc:{confirm,single,fixed,auto,better:diff.filter(x=>x>0).length,worse:diff.filter(x=>x<0).length}});
  }
  const file=path.join(root,'js/data-themes.js');
  const text='// Generated by scripts/bench-themes.js from v0.6.41.\nwindow.PC_THEME_DATA = '+JSON.stringify(output)+';\n';
  if(process.argv.includes('--check'))assert.ok(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')===text,'Underground theme results differ');
  else fs.writeFileSync(file,text);
  console.log('Underground themes v0.6.41 OK',counted,'replays');
}
if(isMainThread)main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>workers.forEach(w=>w.terminate()));
