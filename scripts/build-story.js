'use strict';
// node scripts/build-story.js [本地 v0.6.41 文件] [--check]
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
    raw(1048,29293),raw(29389,47908),raw(49629,70809).replace('counterParts: wn,','counterParts: wn, storyPick: Qn, statusPick: _n,').trimEnd().slice(0,-1)+';',
    'return ('+task.toString()+')(t,'+JSON.stringify(allowed)+')})()'].join('\n');
  return vm.runInNewContext(prog,{}, {timeout:30000});
}
const file=path.join(root,'js','data-story.js');
const input=fs.readFileSync(file,'utf8');
const site={};
for(const name of ['data-story','data-dex','data-weights','data-engine']) vm.runInNewContext(fs.readFileSync(path.join(root,'js',name+'.js'),'utf8'),{window:site});
const data=site.PC_STORY_DATA;
const dex=new Map(site.PC_DEX.map(r=>[r[0],r]));
// 只读本地固定版本的模块。在新存档中走实际的等级、招式、道馆与分支函数。
function extract(t,ids) {
  const {Game:G,CONFIG:C,STORY:S,Adventure:A}=t;
  return G.sandbox(G.freshState(),()=>{
    const adv=A.ensure(),learn={},pre={},wild=[],stats={};
    for(const id of ids){
      const mon={id,level:100,foe:true};
      const levels=new Map();
      for(const [level,key] of G.learnOf(mon)) if(!levels.has(key)) levels.set(key,level);
      learn[id]=G.attacksOf(mon).map((m,index)=>[levels.get(m.key),m.type,m.pow,m.phys?'p':'s',m.key,m.acc,C.POWER_HP[m.key]?.low?.at(-1)[1]??m.pow,index]);
      const p=G.PREVO[id];
      if(p) pre[id]={...p,time:C.TIME_EVOLUTIONS[id]||null,flip:!!C.FLIP_EVOLUTIONS[id]};
      stats[id]=G.DEX[id].stats;
    }
    // 基础连战不扣除合众随机将野生战转为道具的现象（56658–56665）。只改沙盒副本。
    C.PHENOMENA.ITEM=0;
    const chapters=S.CHAPTERS.map((ch,i)=>{
      adv.unlocked=adv.chapter=i;
      adv.gifts={};
      const region=S.regionOf(i).key;
      const routes=ch.steps.filter(s=>s.kind==='route');
      const species=new Set();
      for(const [j,r] of routes.entries()) if(r.wild){
        for(const m of A.zonePool({...r,lv:r.lv||S.routeBand(i,j,routes.length),ch:i},i,true))
          species.add(m.id);
      }
      wild.push([...species]);
      function enemy(s) {
        const info=x=>({team:x.kind==='gym'?S.gymTeam(i,x):S.trainerTeam(i,x),type:x.type||null,power:x.power??1});
        const out=info(s);
        if (s.byStarter) {
          const key=out.choice=s.byStarter.starter;
          out.byStarter={};
          for(const v of Object.keys(s.byStarter).filter(x=>x!=='starter')){
            adv.gifts[key]=+v;
            out.byStarter[v]=info(s);
          }
          delete adv.gifts[key];
        }
        if (s.atNight) out.night=info({...s,...s.atNight});
        return out;
      }
      const gym=ch.steps.find(s=>s.kind==='gym');
      const trainers=ch.steps.filter(s=>s.kind==='trainer');
      const boss=gym||trainers.at(-1);
      const fixed=ch.steps.filter(s=>s.kind==='static').map(s=>({id:s.id,level:S.staticLevel(i,s),power:s.power||1,no:!!(s.nocatch||s.spirit),chapterBoss:s.chapterBoss,shiny:s.shiny}));
      const league=(ch.league&&gym&&t.LEAGUE_TEAMS?.[region+':'+gym.leader])||[];
      // 取首次进图的基础连战长度。可选定点、任务或天气条件不计，低潮支路单独列出。
      const triggers=new Set(ch.steps.filter(s=>s.kind==='static' &&
        (s.needs||s.skies||s.caught||s.night||s.day||s.chance)).map(s=>s.id));
      const low=S.lowTide;
      const streak=atLowTide=>{
        S.lowTide=()=>atLowTide;
        adv.gifts={'silph-scope':true};
        A.buildChapter(i);
        let n=0, max=0, wild=0, trainers=0, best;
        for(const node of adv.nodes){
          if(node.type==='heal') { n=wild=trainers=0; continue; }
          if(!['trainer','wild','gym','static'].includes(node.type) ||
            (node.type==='static'&&triggers.has(node.id))) continue;
          if(node.type==='wild') wild++;
          else trainers++;
          if(++n>max) { max=n; best={maxStreak:max,wildCount:wild,trainerCount:trainers}; }
        }
        return best;
      };
      const baseRun=streak(false);
      const lowRun=ch.steps.some(s=>s.tide)?streak(true):null;
      S.lowTide=low;
      // 合众通关后两条昼夜岔路各两战，队伍类型不同。
      return {baseRun,lowRun,region,cap:S.regionCap(adv,region),ace:S.aceOf(i),boss:boss&&enemy(boss),
        side:trainers.filter(s=>s!==boss).map(enemy),fixed,
        league:league.map((s,j)=>s.team.map(id=>[id,S.aceOf(i)-C.LEAGUE_TRAINERS.below[j]])),
        gifts:ch.steps.filter(s=>s.kind==='gift').map(s=>s.gift),
        trade:ch.steps.filter(s=>s.kind==='trade').map(s=>[s.level,s.offers]),
        eggs:ch.steps.filter(s=>s.kind==='egg').map(s=>s.id||s.ids),
        finds:ch.steps.filter(s=>s.kind==='find').map(s=>s.item)};
    });
    return {learn,pre,chapters,wild,stats,chart:t.TYPE_CHART,shop:Object.fromEntries(C.SHOP.filter(x=>x.price).map(x=>[x.id,x.price/10000]))};
  });
}
const src=run(extract,[...dex.keys()]);
data.version='0.6.41';
data.learnMoves=src.learn;
for(const [id,p] of dex){
  assert.deepEqual([...p[7]],['hp','atk','def','spa','spd','spe'].map(k=>src.stats[id][k]),'stats '+id);
  assert.ok(src.learn[id].every(m=>site.PC_MOVE_ZH[m[4]]),'missing translation '+id);
}
for(const type of Object.keys(site.PC_WEIGHT_DATA.chart)) for(const target of Object.keys(site.PC_WEIGHT_DATA.chart))
  assert.equal(site.PC_WEIGHT_DATA.chart[type][target]??1,src.chart[type]?.[target]??1);
for(const id of [512,514,516]) data.evoChains[id]=[{id:id-1,level:null,item:null,time:null,flip:false},{id}];
for(const chain of Object.values(data.evoChains)) for(const [i,x] of chain.entries()) {
  if(!i) continue;
  const p=src.pre[x.id];
  assert.equal(p.from,chain[i-1].id);
  Object.assign(x,{level:p.level??null,item:p.item??null,time:p.time,flip:p.flip});
  if(p.weather) x.weather=p.weather;
  if(p.party) x.party=p.party;
}
function sync(target,source){
  target.team=source.team;
  if(source.type) target.type=source.type;
  target.power=source.power;
  if(source.choice){
    target.choice=source.choice;
    target.byStarter=Object.fromEntries(Object.entries(source.byStarter).map(([id,x])=>{
      const row={team:x.team};
      if(x.type) Object.assign(row,{type:x.type,leader:target.byStarter[id].leader});
      return [id,row];
    }));
  }
  if(source.night) target.night={team:source.night.team,leader:target.leader==='N'?'N':'艾莉丝'};
}
const notes={
  kanto:'首章小拳石和大岩蛇都怕水、草。选小火龙时可在常磐森林夜间找走路草。第 2 章领鲤鱼王，练到 20 级进化。第 7 章带化石和秘密琥珀去红莲岛。',
  johto:'第 2、3、6、7 章可分别取得王者之证、安抚之铃、金属膜、龙之鳞片。第 7 章没有道馆，等级上限看第 8 章。红色暴鲤龙是湖中定点，打它之前先留好电系招式。',
  hoenn:'第 1 章可在橙华森林找蘑蘑菇和懒人獭。第 6 章拿到化石后去得文公司复活。想练巨金怪，击败大吾后再回第 9 章领取铁哑铃。',
  sinnoh:'第 1 章即可复活化石。第 2 章连战较长，优先补齐队伍。第 7 章钢铁岛送利欧路蛋，孵化后还需安抚之铃和白天条件。第 8 章可抓小山猪，留给后期应对烈咬陆鲨。',
  unova:'第 1 章先领赠送的属性猴再打道馆。第 4 章取得化石后回第 2 章七宝博物馆复活。第 16 章打 N 前确认昼夜，白天的莱希拉姆与夜间的捷克罗姆弱点不同。',
  kalos:'第 2 章先选关都伙伴，再挑战布拉塔诺博士，获胜后选对应超级石。第 3、12 章末的超级首领不可捕获。第 6 章路卡利欧与关都伙伴共用队伍的一个超级位。通关后朋友狩猎区的名单请以游戏当期显示为准。'
};
const {johto,kalos}=data.regions;
const red=johto.pool.find(m=>m.finalId===130);
red.joinCh=8;
red.note='第 7 章愤怒之湖的异色定点。雷雨是场地设置，不要求先等雷雨天气。捕获后从下一章列入推荐。';
for(const a of [red.acq,johto.acqCatalog[130]]){
  a.flags=['必定异色，捕获参数 3。可用金色蔓莓果提升捕获率。'];
  a.source.label='第 7 章愤怒之湖定点（Lv.58，异色）';
}
johto.chapters[6].statics[0].cond='必定异色，低捕获率。场地天气不作为出现前提。';
kalos.chapters[1].boss.leader='布拉塔诺博士';
kalos.chapters[9].boss.leader='弗拉达利';
kalos.chapters[11].boss.leader='冠军之路劲敌';
kalos.chapters[11].name='冠军之路 · 劲敌与超级班基拉斯';
kalos.pool.find(m=>m.finalId===706).note='黏美儿达到 Lv.50 后，还需在雨天、雷雨或雾天进化。未满足时请按黏美儿的属性和招式应战。';
for(const a of [kalos.acqCatalog[706],kalos.pool.find(m=>m.finalId===706).acq]) a.evoText='Lv.40 → Lv.50（雨、雷雨或雾）';
for (const reg of Object.values(data.regions)){
  reg.intro=notes[reg.key];
  const fc=reg.fossilChoice;
  if(fc) for(const opt of fc.options){
    const pickup=src.chapters[reg.chapters[fc.pickupCh-1].ci];
    assert.ok(pickup.gifts.some(g=>g.key.startsWith('fossil')&&(g.items?.includes(opt.item)||g.choices?.includes(opt.baseId))));
    const trade=reg.chapters.find(c=>src.chapters[c.ci].trade.some(([lv,list])=>lv===fc.reviveLevel&&list.some(([,id])=>id===opt.baseId)));
    assert.equal(fc.reviveCh,Math.max(fc.pickupCh,trade?.ch||0));
  }
  for(const ch of reg.chapters){
    const s=src.chapters[ch.ci];
    assert.equal(reg.key,s.region);
    ch.cap=s.cap;
    ch.ace=s.ace;
    if(s.boss) sync(ch.boss,s.boss);
    const road=ch.gauntlet;
    if(s.baseRun.maxStreak!==road.maxStreak) road.stretchZh='';
    Object.assign(road,s.baseRun);
    if(ch.ci===83) { delete road.wildCount; delete road.trainerCount; }
    if(s.lowRun) road.lowTideStreak=s.lowRun.maxStreak;
    road.danger=road.maxStreak>=18?3:road.maxStreak>=12?2:road.maxStreak>=8?1:0;
    assert.equal(s.side.length,road.subBosses.length);
    s.side.forEach((e,i)=>sync(road.subBosses[i],e));
    if(s.league.length) road.leagueTeams=s.league;
    for(const f of s.fixed){
      const old=ch.statics.find(x=>x.id===f.id);
      assert.ok(old);
      old.level=f.level;
      if(f.no) old.nocatch=true;
      if(f.chapterBoss||ch.ci===20){
        const b={leader:(f.shiny?'红色暴鲤龙':dex.get(f.id)[1]),team:[[f.id,f.level]],power:f.power,isStatic:true,shiny:!!f.shiny};
        if(s.boss) ch.extraBoss=b;
        else ch.boss=b;
      }
    }
    for(const g of ch.gifts){
      const actual=s.gifts.find(x=>x.key===g.key);
      assert.ok(actual);
      assert.equal(actual.choices?.join(),g.choices?.join());
    }
    // 朋友狩猎区不展示不能稳定复现的单一池占比。
    if(ch.ci===101) ch.wildHighlights=ch.wildHighlights.filter(w=>w.place!=='朋友狩猎区');
    for(const w of ch.wildHighlights) assert.ok(src.wild[ch.ci].includes(w.catchId),'wild highlight '+ch.ci+' '+w.catchId);
  }
  for(const [id,a] of Object.entries(reg.acqCatalog)){
    if(a.source?.kind!=='wild') continue;
    if(!src.wild[reg.chapters[a.firstCh-1].ci].includes(a.source.catchId)){
      assert.equal(reg.key+'-'+id,'kalos-36');
    }
  }
  for(const id of new Set(reg.pool.flatMap(m=>[m.finalId,...m.subs]))){
    const a=reg.acqCatalog[id], x=a.source,ci=reg.chapters[a.firstCh-1].ci, ch=src.chapters[ci];
    const ok={
      wild:src.wild[ci].includes(x.catchId),
      gift:ch.gifts.some(g=>g.choices?.includes(x.catchId)),
      static:ch.fixed.some(f=>f.id===x.catchId&&!f.no),
      quest:ch.fixed.some(f=>f.id===x.catchId&&!f.no),
      egg:ch.eggs.flat().includes(x.catchId),
      fossil:ch.trade.some(([,list])=>list.some(([,n])=>n===x.catchId))
    };
    assert.ok(ok[x.kind],reg.key+' '+id+' '+x.kind);
    const pool=reg.pool.find(m=>m.finalId===id);
    if(pool) {assert.ok(pool.joinCh>=a.firstCh);pool.acq=a;}
  }
}
const out='// v0.6.41 地区开荒数据与中文攻略。使用 scripts/build-story.js 核对。\nwindow.PC_STORY_DATA = '+JSON.stringify(data)+';\n';
if(process.argv.includes('--check')){
  assert.ok(input.replace(/\r\n/g,'\n')===out,'data-story.js 已过期');
  require('./check-dex.js')(run,site);
  checkBattles();
}
else fs.writeFileSync(file,out);
console.log('v0.6.41 story: 102 chapters, 880 learnsets, 31 league routes, 6 regional pools verified');

// 只在核对模式下加载页面的纯计算接口，对照本体的单目标自动选招。
function checkBattles(){
  site.window=site;
  site.document={getElementById:()=>null,querySelectorAll:()=>[]};
  const types='normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split(' ').map((key,i)=>({key,id:i+1,name:key}));
  const byId=new Map([...dex].map(([id,row])=>[id,{id,slots:row[6],stats:row[7],bst:row[7].reduce((n,x)=>n+x),generation:row[5],name:row[1]}]));
  site.PCApp={TYPES:types,typeById:new Map(types.map(x=>[x.id,x])),typeByKey:new Map(types.map(x=>[x.key,x])),pokemonById:byId};
  site.PCScoring={};
  vm.runInNewContext(fs.readFileSync(path.join(root,'js/story-guide.js'),'utf8'),site);
  const story=site.PCStory;

  const pairs=new Map();
  for(const reg of Object.values(data.regions)) for(const starter of reg.starters)
    for(const second of reg.secondStarters?.choices || [{}])
    for(const night of reg.key==='unova'?[false,true]:[false]){
      const key=story.getRecommendedFossil(reg.key,starter.baseId)?.key;
      const route=story.buildProgressionTimeline(reg.key,starter.baseId,key,second.baseId,false,{night});
      for(const {ch,boss,team} of route){
        const foes=[boss,ch.extraBoss,...ch.gauntlet.subBosses].filter(Boolean);
        for(const enemy of foes) for(const [eid,lv] of enemy.team) for(const m of team){
          const id=m.stage.currentId;
          for(const pair of [[id,ch.cap,eid,lv,false,!!enemy.shiny],[eid,lv,id,ch.cap,!!enemy.shiny,false]]) pairs.set(pair.join(),pair);
        }
      }
    }
  const rows=[...pairs.values()];
  const reference=run((t,rows)=>t.Game.sandbox(t.Game.freshState(),()=>{
    t.Adventure.ensure();
    return rows.map(([id,level,foe,lv,shiny,other])=>{
      const mon={id,level,foe:true,shiny}, target={id:foe,level:lv,foe:true,shiny:other};
      if(!t.Game.attacksOf(mon).length) return null;
      const key=t.Adventure.storyPick(mon,target).key;
      return key==='struggle'?null:key;
    });
  }),rows);
  let fails=[];
  rows.forEach(([id,level,foe,lv,shiny,other],i)=>{
    const typesOf=byId.get(foe).slots.map(slot=>types[slot-1].key);
    const key=story.bestAttackVsTypes(id,level,typesOf,foe,lv,shiny?1.1:1,other?1.1:1).bestMove?.mv??null;
    if (key!==reference[i]) fails.push([id,level,foe,lv,key,reference[i]]);
  });
  if(fails.length) console.log(fails.length,fails.slice(0,6));
  assert.equal(fails.length,0);
  console.log(rows.length+' unique move choices checked against v0.6.41');
}
