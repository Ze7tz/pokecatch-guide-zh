'use strict';
// node scripts/build-raids.js [本地 v0.6.41 文件] [--check]
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const body=fs.readFileSync(process.argv.slice(2).find(s=>s!=='--check') || path.join(root,'app.b24eef4629.json'));
assert.equal(require('node:crypto').createHash('sha256').update(body).digest('hex'),'0899a39c4fc1ef7efb7c2ec38359bff4bb06c99a2898f62e67c99f1c185a3e76');
const lines=body.toString().split(/\r?\n/);
const raw=(i,j)=>lines.slice(i-1,j).join('\n');
function run(task,allowed){
  const prog=[`(function(){
const t={},a=t,cs=t,e=s=>s,Un=()=>{},Mi=Un,To=Un,Eo={now:()=>0},location={hostname:'offline.test',search:''};
cs.I18n={t:e,lang:'fr'};cs._t=e;`,
    raw(1048,29293),raw(29389,47908),raw(49629,70809).trimEnd().slice(0,-1)+';',raw(124962,125323).trimEnd().slice(0,-1)+';',
    'return ('+task.toString()+')(t,'+JSON.stringify(allowed)+')})()'].join('\n');
  return vm.runInNewContext(prog,{}, {timeout:240000});
}
function extract(t,allowed) {
  const {Game:G,CONFIG:C,LegendZones:L,WorldBoss:W,EliteTeam:E,MegaRaid:M}=t;
  const round=x=>+x.toFixed(9);
  const knobs=(zone,id)=>[1,2,3,4,5,6].map(stage=>{
    const k=L.eliteKnobs(zone,id,Math.min(stage,5),stage===6);
    return [round(k.hp),round(k.power)];
  });
  return G.sandbox(G.freshState(),()=>{
    const ids=t.ELITE_WORTH.IDS.split(' ').map(x=>parseInt(x,36)).filter(id=>allowed.includes(id));
    const mons=ids.map(id=>({id,uid:String(id),shiny:true,rank:5,level:100}));
    for (const id in G.DEX) G.S.dex[id]={shiny:1};
    G.S.mons=mons;
    const types=Object.keys(t.TYPES), plates=types.map(k=>t.FORMS.plateForm(k)??493);
    const learned={}, bosses=[], stages={}, moves={}, weather={};
    for (const id of Object.keys(L.ELITE_ADJ).map(Number)) {
      if (G.isArceus(id)) continue;
      const zone=L.zoneOf(id)||L.get(id), key=zone.burst;
      const mon={id,level:100,foe:true,elite:5,rank:5};
      const pool=G.learnOf(mon).filter(([l,k])=>l<=100&&!C.MOVE_BLACKLIST.includes(k)&&G.movePower(k,mon)>0);
      learned[id]=[...new Set(pool.map(([,k])=>k))].map(k=>[k,G.movePower(k,mon)]);
      const stat=stages[id]=knobs(zone.id,id);
      const move=key && t.MOVES[key];
      if (key) moves[id]=key;
      if (zone.weatherDamage) weather[id]=zone.weatherDamage;
      bosses.push([id,move?[move.type,move.cat==='phys'?1:3,G.movePower(key),round(G.moveAcc(key))]:null,...stat[4],...stat[5]]);
    }
    const raid=M.POSTERS.flat(), hp=W.trioHp();
    // Probe actual capture counters before generating the standalone calculator.
    for(const n of [0,249,250,251,1238,1239,1240]) {
      G.S.elite={[raid[0]]:{mc:{tries:n},cx:{tries:249}}};
      if (M.odds(raid[0])!==Math.min(1,.01+Math.max(0,n-249)*.001) || M.odds(raid[0],true)!==.01)
        throw Error('capture boundary');
    }
    G.S.elite={};
    // Exercise the real weekly branch with default hpx, without requesting a live edition.
    const original=W.trio;
    W.trio=()=>types.slice(0,3);
    const arc=knobs(493,493);
    W.trio=original;
    const shield={};
    for (const type of ['first',...types]) {
      const state={two:type!=='first',type,phase:'shield',day:1,n:1};
      G.S.wb={};
      const teams=shield[type]=[];
      for (let i=0;i<C.WORLDBOSS.PER_DAY;i++) {
        const team=W.autoTeam(state);
        const plan=W.plan(team,1,.5,state);
        teams.push(plan.rows.map(r=>[r.id,r.mul,r.dmg]));
        for (const m of team) W.mine(state).used[m.uid]=true;
      }
    }
    const legends=ids.filter(id=>G.isLegend(id)), megas=mons.filter(m=>G.isMegaMon(m)).map(m=>m.id);
    const species=Object.fromEntries(mons.map(m=>[m.id,G.speciesOf(m)]));
    const teams={},trios={},ranks={};
    if (mons.some(m=>G.shinyStat(m)!==.2)) throw Error('shiny dex');
    // Precompute both legal offensive tastes. Average each fixed build across the three plates.
    const builds=mons.map(m=>['atk','spa'].map((key,i)=>({...m,taste:{h:i?'atk':'spa',up:{[key]:C.TASTES.MAX}}})));
    const candidates=mons.map((_,i)=>i), others=candidates.filter(i=>!G.isArceus(ids[i]));
    const table=(foe,level)=>builds.map(pair=>pair.map(m=>E.worth(m,foe,level)));
    function best(i,x,y) {
      const blue=y>x;
      return {m:builds[i][+blue],w:blue?y:x};
    }
    function select(rows,foe,tier) {
      const team=E.team(rows,6,false);
      const sum=team.reduce((n,r)=>n+r.w,0);
      const odds=stage=>Math.min(95,Math.max(5,Math.round(E.odds(sum,foe,stage,hp)*20)*5));
      const encode=r=>r.m.taste.h==='atk'?-r.m.id:r.m.id;
      // A second, non-legendary and non-Mega team without reusing the first six.
      const used=new Set(team.map(r=>r.m.id));
      const reserve=E.team(rows.filter(r=>!used.has(r.m.id)&&!G.isLegend(r.m.id)&&!G.isMegaMon(r.m)),6,false);
      return [odds(tier),tier===5?odds(6):null,team.map(encode),reserve.map(encode)];
    }
    const base=table(493,0);
    const catchTeams=[others,others.filter(i=>!G.isLegend(ids[i])),others.filter(i=>!G.isLegend(ids[i])&&!G.isMegaMon(mons[i]))]
      .map(pool=>E.team(pool.map(i=>best(i,...base[i])),6,true).map(r=>r.m.taste.h==='atk'?-r.m.id:r.m.id));
    for (let level=1;level<=5;level++) {
      for (const id of raid) {
        const values=table(id,level);
        const rows=candidates.map(i=>best(i,...values[i]));
        (teams[id] ||= []).push(select(rows,id,level));
        if (level===5) ranks[id]=rows.sort((a,b)=>b.w-a.w).map(r=>r.m.id);
      }
      const columns=plates.map(id=>table(id,level));
      for(let i=0;i<16;i++) for(let j=i+1;j<17;j++) for(let k=j+1;k<18;k++) {
        const foe=[plates[i],plates[j],plates[k]];
        const rows=others.map(n=>{
          const x=columns[i][n],y=columns[j][n],z=columns[k][n];
          return best(n,(x[0]+y[0]+z[0])/3,(x[1]+y[1]+z[1])/3);
        });
        (trios[[i,j,k].join('-')] ||= []).push(select(rows,foe,level));
      }
    }
    const {BASE,HURT,RESIST,OVER,CHROMA}=C.ELITE, zone=C.LEGEND_ZONE;
    const eliteCfg={baseHp:BASE.hp,basePower:BASE.power,hurt5:HURT[5],resist5:RESIST[5],over:OVER,chromaStat:CHROMA.STAT,
      arceusElite:{hp:arc[4][0],power:arc[4][1],burstPower:G.movePower('judgment'),chromaHp:arc[5][0],chromaPower:arc[5][1]},
      team:C.TEAM_SIZE,hpPerAlly:C.ENEMY_HP_PER_ALLY,counter:zone.COUNTER,rage:zone.RAGE,burst:zone.BURST};
    return {learned,bosses,eliteCfg,ids,legends,megas,species,stages,moves,weather,types,plates,arc,shield,catchTeams,teams,trios,ranks,posters:M.POSTERS,
      apart:C.TEAM_APART,catchRate:CHROMA.CATCH,pity:C.MEGA_RAID.PITY};
  });
}
const dexInput={};
vm.runInNewContext(fs.readFileSync(path.join(root,'js','data-dex.js'),'utf8'),{window:dexInput});
const ids=dexInput.PC_DEX.map(r=>r[0]);
const {finals,statusLearn,statusRules,tower,candy,ug}=run(require('./combat-data.js'),ids);
const result=run(extract,ids);
const {learned,bosses,eliteCfg,...raid}=result;
const read=name=>fs.readFileSync(path.join(root,'js',name+'.js'),'utf8');
const site={}; site.window=site;
for (const name of ['data-engine','data-weights','data-dex','training'])
  vm.runInNewContext(read(name),site);
const engine=site.PC_ENGINE_DATA;
const sortedIds=list=>[...list].sort((a,b)=>a-b).join();
assert.equal(sortedIds(finals),sortedIds(site.PC_DEX.filter(p=>p[8]).map(p=>p[0])));
assert.equal(sortedIds(finals),sortedIds(raid.ids));
assert.equal(sortedIds(tower),sortedIds(engine.towerFoes));
for(const [key,lists] of Object.entries(ug))for(const pool of ['wild','guard'])
  assert.equal(lists[pool].join(),engine.ugPools[key][pool].join(),key+' '+pool);
for(const [type,list] of Object.entries(candy[721]))assert.equal(list.join(),engine.candyPools[type].join());
delete engine.statusMoves;
Object.assign(engine,{statusLearn,statusRules,candyByDex:candy,combatVersion:'0.6.41'});
assert.equal(bosses.length,71);
for (const [id,list] of Object.entries(learned)) {
  const moves=site.PC_WEIGHT_DATA.profiles[id][4].map(m=>[m[5],m[2]]);
  assert.equal(JSON.stringify(moves),JSON.stringify(list),'Boss learnset '+id);
}
const sorted=arr=>arr.map(x=>x[0]).sort((a,b)=>a-b).join();
assert.equal(sorted(bosses),sorted(engine.bosses));
Object.assign(engine,{bossVersion:'0.6.41',eliteCfg,bosses,bossWeather:raid.weather});
function output(name,text) {
  if (process.argv.includes('--check')) assert.ok(read(name).replace(/\r\n/g,'\n')===text,name+' 已过期');
  else fs.writeFileSync(path.join(root,'js',name+'.js'),text);
}
// 固定快照不读取在线用户设置。各模式比较两种进攻口味后按组内名次加权。
vm.runInNewContext(read('scoring'),site);
const api=site.PCScoring;
api.setShinyConfig({mode:'flat20'});
const keys=new Map('normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split(' ').map((k,i)=>[i+1,k]));
const dex=new Map(site.PC_DEX.map(([id,name,,,,generation,slots,stats])=>[id,{id,name,generation,slots,stats}]));
function priority(pool, investment=false) {
  const rows=pool.map(id=>({id,takesLeg:raid.legends.includes(id)}));
  for(const mode of ['elite','chroma','underground']){
    api.setScenario({tower:3,boss:mode==='chroma'?'chroma':'elite'});
    const scope=mode==='underground'?mode:'boss';
    const values=new Map(pool.map(id=>[id,Math.max(...[{up:1,down:3},{up:3,down:1}].map(taste=>
      api.scorePokemon(scope,api.defaultWeights[scope],dex.get(id),site.PC_WEIGHT_DATA,keys,taste).score))]));
    assert.ok([...values.values()].every(Number.isFinite));
    rows.sort((a,b)=>values.get(b.id)-values.get(a.id)||a.id-b.id).forEach((r,i)=>r[mode]=i+1);
  }
  const total=r=>investment ? r.elite+r.underground : r.elite+r.chroma+2*r.underground;
  return rows.sort((a,b)=>total(a)-total(b)||a.elite-b.elite||a.id-b.id).map((r,i)=>({...r,rank:i+1}));
}
raid.legendary=priority(raid.legends.filter(id=>!raid.megas.includes(id)));
raid.mega=priority(raid.megas);
raid.investment={};
for(const rarity of ['uncommon','rare']){
  const pool=site.PC_DEX.filter(p=>p[8] && p[9]===rarity && !p[14] && !raid.legends.includes(p[0])).map(p=>p[0]);
  raid.investment[rarity]=priority(pool,true);
}
assert.equal(Object.keys(raid.trios).length,816);
output('data-engine','// 精英、异常、进化与敌池 v0.6.41，其他模块 v0.6.401。使用 scripts/build-raids.js 更新。\nwindow.PC_ENGINE_DATA = '+JSON.stringify(engine)+';\n');
output('data-raids','// v0.6.41 · scripts/build-raids.js 生成。配队负号表示加特攻，正号表示加攻击。\nwindow.PC_RAID_DATA = '+JSON.stringify(raid)+';\n');
console.log('v0.6.41 · 71 Boss · 816 trios · 8 raids', raid.legendary.slice(0,3).map(r=>dex.get(r.id).name),raid.mega.slice(0,3).map(r=>dex.get(r.id).name));
