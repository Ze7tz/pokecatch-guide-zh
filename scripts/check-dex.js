'use strict';
// node scripts/build-story.js [app.b24eef4629.json] --check
// 共用已锁定摘要的本体 VM。核对整个站内图鉴，不以剧情队伍代替学习池。
const assert = require('node:assert/strict');
module.exports = (run,site) => {
  const rows=site.PC_DEX, data=site.PC_WEIGHT_DATA;
  const types='normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split(' ');
  const result=run((t,ids)=>{
    const G=t.Game;
    return G.sandbox(G.freshState(),()=>{
      const other=Object.keys(G.DEX).map(Number).filter(id=>!ids.includes(id));
      const unown=id=>{
        const m=G.DEX[id],mon={id,level:100,foe:true};
        return JSON.stringify([m.types,m.stats,G.learnOf(mon).map(([lv,k])=>[lv,k]),G.attacksOf(mon)]);
      };
      const variants=t.UNOWN.ids.every(id=>unown(id)===unown(201));
      const entries=ids.map(id=>{
        const m=G.DEX[id];
        const moves=G.attacksOf({id,level:100,foe:true});
        const checks=[];
        const mon={id,level:100,foe:true};
        const levels=new Set([1,100]);
        for (const [lv] of G.learnOf(mon)) {
          if(lv>=1&&lv<=100)levels.add(lv);
          if(lv>1&&lv<=100)levels.add(lv-1);
        }
        for (const level of levels) {
          mon.level=level;
          checks.push([level,G.attacksOf(mon).map(o=>o.key).sort().join('|')]);
        }
        return {id,num:m.num??id,types:m.types,mega:t.FORMS.isMega(id),
          final:!t.EVOLUTIONS[id]?.length,checks,
          attacks:moves.map(x=>[x.key,x.type,x.phys?1:3,x.pow,x.acc,
            t.STATUS.MOVES[x.key]||null,t.STATUS.effectOf(x.key)?.chance??null])};
      });
      // 直接调用 _n，检查目标免疫、主异常与混乱、变化招式禁用和全禁回退。
      const statusChecks=[];
      for(const id of ids) {
        const mon={id,level:100,foe:true};
        const list=G.statusesOf(mon);
        if(!list.length)continue;
        const all=G.attacksOf(mon).map(m=>m.key).concat(list);
        for(const target of [25,6,74,208,143,94,70061,144]) {
          for(const mode of [0,1,2,3,4,5]) {
            const j={id:target,foe:true,status:mode===1?'burn':null,confused:mode===2?2:0};
            const ban=mode===3?[list.at(-1)]:mode===4?all:null;
            const level=mode===5?20:100;
            const expected=t.Adventure.statusPick({id,level,ban,foe:true},j);
            statusChecks.push([id,level,ban,j,expected?.key,expected?.chance]);
          }
        }
      }
      return {entries,other,variants,chart:t.TYPE_CHART,statusChecks};
    });
  },rows.map(p=>p[0]));
  assert.ok(result.variants,'未知图腾属性、种族值或招式出现差异');
  assert.equal([...result.other].sort((a,b)=>a-b).join(),[...Array.from({length:27},(_,i)=>20101+i),90025,90125,90225].join());
  for(const a of types)for(const b of types)assert.equal(data.chart[a][b]??1,result.chart[a]?.[b]??1);
  const dataRows=new Map(rows.map(r=>[r[0],r]));
  const local={PC_WEIGHT_DATA:data,PC_ENGINE_DATA:site.PC_ENGINE_DATA,PC_DEX:rows};
  local.window=local;
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../js/scoring.js'),'utf8'),local);
  const api=local.PCScoring;
  const flat=api.ensureCompiledEnv(data,new Map(types.map((key,i)=>[i+1,key]))).flatChart;
  for(const [id,level,ban,j,key,chance] of result.statusChecks) {
    const [t0,t1=-1]=dataRows.get(j.id)[6].map(s=>api.TYPE_IDX[types[s-1]]);
    const choice=api.statusChoice(id,level,ban,{...j,t0,t1},flat);
    assert.equal(choice?.slug,key,'status '+id+' vs '+j.id+' lv '+level+' banned '+ban);
    if(key)assert.equal(choice.prob,chance/100);
  }
  console.log('v0.6.41 status choices:',result.statusChecks.length);
  let checks=0,count=0,adjusted=0;
  for(const {id,num,types:keys,mega,final,checks:levels,attacks} of result.entries){
    const p=dataRows.get(id);
    assert.equal(p[11]??id,num,'dex #'+id);
    assert.equal(p[6].map(k=>types[k-1]).join(),keys.join(),'types #'+id);
    assert.equal(!!p[14],!!mega,'mega #'+id);
    assert.equal(!!p[8],final,'final #'+id);
    const pool=data.profiles[id][4];
    assert.equal(pool.length,attacks.length);
    for(const [level,expected] of levels){
      assert.equal(pool.filter(m=>m[6]<=level).map(m=>m[5]).sort().join('|'),expected,id+' Lv.'+level);
      checks++;
    }
    for(const [key,type,stat,pow,acc,status,chance] of attacks){
      const row=pool.find(m=>m[5]===key);
      assert.ok(row&&site.PC_MOVE_ZH[key],id+' '+key);
      assert.equal(JSON.stringify([row[0],row[1],row[2],row[3],row[7]]),JSON.stringify([type,stat,pow,acc,status]),id+' '+key);
      if(status){
        assert.equal(Math.min(status[1],site.PC_ENGINE_DATA.statusRules.caps[key]),chance,key);
        if(chance<status[1])adjusted++;
      }
      count++;
    }
  }
  console.log('v0.6.41 dex:',rows.length,'forms,',count,'attacks,',checks,'level pools,',adjusted,'capped effects, 324 matchups');
};
