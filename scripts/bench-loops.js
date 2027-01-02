'use strict';
// 离线基准。node scripts/bench-loops.js [本地 v0.6.401 文件] [并行数] [起始批次 0–2] [批次数] [可选的循环首章编号]
// 每行输出一条 JSON，顺序随工作线程完成先后变化。仅接受已核对的本地版本。
// 传入 app.b24eef4629.json 时跑 v0.6.41 树果基准，仅使用帝牙卢卡带练。
const fs = require('node:fs'),path=require('node:path');
const {isMainThread,Worker,parentPort,workerData}=require('node:worker_threads');
if(isMainThread) process.env.TZ='Asia/Shanghai';
const file=process.argv[2] || path.join(__dirname,'..','app.95b6422fe0.json');
const body=fs.readFileSync(file);
const sha=require('node:crypto').createHash('sha256').update(body).digest('hex');
const berries=sha==='0899a39c4fc1ef7efb7c2ec38359bff4bb06c99a2898f62e67c99f1c185a3e76';
if(!berries && sha!=='7a776e077834e073a77af93bca215b4ebb3b71c6f0b27a9dc5f42d08ffd4a67e') throw Error('请使用原始 v0.6.401 或 v0.6.41 文件');
const a=body.toString('utf8').split(/\r?\n/);
const raw=(i,j)=>a.slice(i-1,j).join('\n');
// 只装入战斗、道具和冒险模块。隔离虚拟时钟与骰子，不载入界面、联网或读档模块。
// Ao 可能递归，最外层只观察一次事件。基准中的五个练级位固定在 80 级。
const vm=require('node:vm');
const prog=[
`function benchmark(...job){
const t={},ds=t,e=(s,p)=>p?s.replace(/\\{(\\w+)\\}/g,(_,k)=>p[k]??_):s,Kn=()=>{},Xi=Kn,ar=Kn,Uo={now:()=>0}, location={hostname:'offline.test',search:''};
const a=t,cs=t,Un=Kn,Mi=Kn,To=Kn,Eo=Uo;
let seed=1,clock=globalThis.Date.UTC(2026,11,30,12);
const Math=Object.create(globalThis.Math);
Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
const Date=class extends globalThis.Date{constructor(...v){super(...(v.length?v:[clock]))}static now(){return clock}};
ds.I18n={t:e,lang:'fr'};ds._t=e;`,
berries?raw(1048,29293):raw(1040,29267),berries?raw(29389,47908):raw(29363,47882),
berries?raw(49629,70809)
 .replace('return gr()\n            } finally','return cn===1 ? watch(gr()) : gr()\n            } finally')
 .replace('const Lt = n.TOWN_EVENT;', 'tally.town++; const Lt = n.TOWN_EVENT;')
 .replace('if ($a = Rt($a, E.chapter),','if (!vn && tally.road++, $a = Rt($a, E.chapter),')
 .trimEnd().slice(0,-1)+';':raw(49603,70707).replace('return Rr()\n            } finally','return Va===1 ? watch(Rr()) : Rr()\n            } finally').trimEnd().slice(0,-1)+';',
`const tally={town:0,road:0};let watch=x=>x;const G=t.Game,A=t.Adventure,X=t.STORY,C=t.CONFIG;`
].join('\n');

const checkDaycare=berries && process.argv[3]==='--check-daycare';
const check=checkDaycare?require('./check-daycare'):null;
const exercise=new vm.Script(prog+(checkDaycare?'\nreturn ('+check.probe.toString()+')(G,C,A,clock,a,ms=>clock=ms);':'')+'\n'+String.raw`
const berryMode=${berries};
const parties=[
[483,3,6,9,25,149],[64602,3,6,9,25,149],[64602,483,382,383,644,71811]
];
function trial(ch,team,offline,duration,rep=0) {
 const start=Date.UTC(2026,11,28,0)+rep*3600000*8,stamp=100000+ch*100+rep*7;
 seed=stamp;
 clock=start;
 const state=G.freshState();
 return G.sandbox(state,()=>{
 const p=parties[team];
 state.trainer={id:'offline-test-'+stamp,since:stamp};
 state.travel={to:X.REGIONS.filter(r=>r.key).map(r=>r.key)};
 for(const r of X.REGIONS)if(r.key)r.open=true;
 state.autoSwitch=team===2;
 state.money=0;
 state.mons=p.map((id,i)=>{
 const full=team===2||i===0,phys=[383,644,71811].includes(id);
 const m=G.makeMon(id,full?100:80,{shiny:full});
 if(full)Object.assign(m,{rank:5,taste:{h:phys?'spa':'atk',up:{[phys?'atk':'spa']:25}}});
 return m;
 });
 state.team=state.mons.map(m=>m.uid);
 for(const id of Object.keys(G.DEX))state.dex[id]={shiny:true};
 const adv=A.ensure();
 adv.speed=Math.max(...C.SPEEDS);adv.unlocked=X.CHAPTERS.length-1;adv.paidLeaders={};adv.leaguePaid={};
 for(let [i,c] of X.CHAPTERS.entries()){
   for(let step of c.steps){
    if(step.badge)adv.badges.push(step.badge);
    if(step.leader)adv.paidLeaders[i+':'+step.leader]=1;
    if(step.once)adv.gifts[step.once]=1;
    if(step.candy)adv.gifts[step.candy]=1;
    if(step.questFind?.until)adv.gifts[step.questFind.until]=1;
    for(const [item,loot] of Object.entries(step.loot||{}))if(loot.sure)adv.gifts[item]=1;
    if(step.gift?.key)adv.gifts[step.gift.key]=step.gift.choices?.[0]?.id||1;
    if(step.key)adv.gifts[step.key]=step.choices?.[0]?.id || 1;
   }
   for(let j=0;j<4;j++)adv.leaguePaid[i+':'+j]=1;
 }
 adv.redo={"fossil-unova":1};adv.loops=[A.loopKey(ch)];adv.townAny=0;
 // A.ensure() 为新档预建第 0 章。舍弃这部分尚未访问的城镇事件。
 tally.road=0;
 tally.town=0;
 A.buildChapter(ch,true);G.healTeam();
 const step=C.ACTION_MS/A.speed();let count=0;
  const out={ch,team,offline,rep,step,coins:0,battle:0,loops:0,items:{},defeats:0,cap:0,steps:0,ko:0};
 if (step!==1120 || G.expCandyXp('exp-candy-big')!==810000 || G.shinyStat(state.mons[0])!==.2 || G.teamMons().length!==6 || G.currentRegion().key!=='kalos')throw Error('bad setup');
 if(X.REGIONS.some(r=>r.key&&!G.regionDone(r.key)))throw Error('unfinished');
 const teamIds=new Set(state.team),levels=state.mons.slice(0,6).map(m=>m.level);
 function record(events){
    out.steps++;
    for(const ev of events){
      if(ev.type==='xp'&&teamIds.has(ev.uid)){
        out.battle+=ev.amount;
        if(ev.levels)throw Error('unexpected level');
      }
      if(ev.type==='enemyKo')out.ko++;
      if(ev.type==='capture')out.cap++;
      if(ev.type==='defeat'||ev.type==='fled'&&ev.lost)out.defeats++;
    }
    // 固定带练位等级，不把重复捕获发给家族的经验计入击倒经验。
    for(let i=1;i<6;i++)state.mons[i].xp=0;
    return events;
 }
 watch=record;
 let nodes=adv.nodes;
 Object.defineProperty(adv,'nodes',{get:()=>nodes,set:v=>{
    nodes=v;
    if(adv.chapter===ch)out.loops++;
    if(A.loopKey(adv.chapter)!==A.loopKey(ch))throw Error('changed chapter to '+adv.chapter);
 }});
 const oldMoney=state.money,old={...state.items};
 if(offline){
   clock+=duration;
   const task=A.offline(duration); task.run(); const r=task.sum;
   if(r.steps!==out.steps||r.defeats!==out.defeats||state.stats.awayMs!==duration)throw Error('offline interrupted '+r.steps+' '+out.steps);
   out.elapsed=duration;
 }else{
   for(;count*step<duration;count++) {
    A.addTime(C.ACTION_MS); A.step(); clock+=step;
    if(adv.pending)throw Error('pending '+JSON.stringify(adv.pending).slice(0,120));
   }
   out.elapsed=count*step;
 }
 out.coins=state.money-oldMoney;
 for(const k of Object.keys(C.EXP_CANDIES))out.items[k]=(state.items[k]||0)-(old[k]||0);
 out.rare=(state.items['rare-candy']||0)-(old['rare-candy']||0);
 out.candy=Object.entries(out.items).reduce((v,[item,n])=>v+n*G.expCandyXp(item),0);
 if(out.rare)throw Error("一次性糖果未清零");
 if(!out.loops||!out.ko||!out.coins||!!out.battle!==(team!==2)||state.mons.slice(0,6).some((m,i)=>m.level!==levels[i]||m.id!==p[i]))throw Error(JSON.stringify(out));
 if(offline && (out.steps+3*out.cap)*1120<duration)throw Error('lost steps');
 if (berryMode) {
   const townOdds=A.townOdds(ch);
   if(!townOdds.towns && tally.town)throw Error('无城镇循环出现事件');
   const odds=list=>Object.fromEntries(list.filter(x=>x.item?.includes('berry')).map(x=>[x.item,x.p]));
   const rates=[odds(A.itemOdds(ch)),odds(townOdds.list)];
   const got=Object.fromEntries(Object.keys(rates[1]).map(k=>[k,(state.items[k]||0)-(old[k]||0)]));
   return {ch,rep,offline,elapsed:out.elapsed,steps:out.steps,cap:out.cap,...tally,rates,got};
 }
 return out;
 });
}

return job.length ? trial(...job) : [...new Map(X.CHAPTERS.map((c,i)=>[A.loopKey(i),i]).reverse()).values()].reverse();
}
`);
function context(){
 const ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY,{codeGeneration:{strings:false,wasm:false}});
 exercise.runInContext(ctx,{timeout:30000});
 return ctx;
}
if(checkDaycare){
 const sample=vm.runInContext('benchmark()',context(),{timeout:30000});
 check.compare(JSON.parse(JSON.stringify(sample)));
}else if(isMainThread){
 const chapters=vm.runInContext('benchmark()',context());
 if(chapters.length!==77)throw Error('循环数变化');
 const selected=process.argv[6]===undefined ? chapters : [Number(process.argv[6])];
 if(!selected.every(ch=>chapters.includes(ch)))throw Error('请指定循环首章编号');
 const jobs=[];
 const start=Number(process.argv[4]||0), end=start+Number(process.argv[5]||3);
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>3||start>=end)throw Error('批次范围错误');
 for(let rep=start;rep<end;rep++)
  for(const ch of selected) for(const team of berries?[0]:[0,1,2]) for(const offline of [false,true])jobs.push([ch,team,offline,28800000,rep]);
 const workers=Math.max(1,Math.min(jobs.length,16,Number(process.argv[3])||6));
 for(let i=0;i<workers;i++){
  const w=new Worker(__filename,{argv:[file],workerData:i});
  function next(){if(jobs.length) w.postMessage(jobs.shift());else w.terminate();}
  w.on('message',r=>{console.log(JSON.stringify(r));if(r.error)process.exitCode=1;next()});
  next();
 }
}else{
 const ctx=context();
 parentPort.on('message',job=>{
  try{
   parentPort.postMessage(vm.runInContext('benchmark('+job.join(',')+')',ctx,{timeout:300000}));
  }catch(e){parentPort.postMessage({job,error:e.message,stack:e.stack.split('\n').slice(0,7).join('\n')})}
 });
}
