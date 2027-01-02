'use strict';
// 由 build-raids.js 在校验摘要后的 v0.6.41 沙盒中执行。
module.exports = function extractCombat(t, ids) {
  const {Game:G,CONFIG:C,STATUS:S,EVOLUTIONS:evo}=t;
  return G.sandbox(G.freshState(),()=>{
    const final=(id,max=Infinity)=>!(evo[id]||[]).some(x=>x.to<=max && G.DEX[x.to]);
    const finals=ids.filter(id=>final(id));
    const statusLearn={}, caps={}, banGuards={};
    for(const id of ids) {
      const mon={id,level:100,foe:true};
      const learn=G.learnOf(mon);
      // _s 的回退检查先于 MOVE_BLACKLIST。保留判定用的威力招，不加入战斗池。
      const guards=learn.filter(([lv,key])=>C.MOVE_BLACKLIST.includes(key)&&G.movePower(key,mon)>0).map(([lv,key])=>[lv,key]);
      if(guards.length) banGuards[id]=guards;
      const list=G.statusesOf(mon).map(k=>{
        const m=t.MOVES[k], [condition,chance]=S.MOVES[k];
        return [learn.find(x=>x[1]===k)[0],k,m.type,condition,Math.min(m.acc||chance,S.capOf(k))];
      });
      if(list.length) statusLearn[id]=list;
      for (const m of G.attacksOf(mon)) if(S.MOVES[m.key]) caps[m.key]=S.capOf(m.key);
    }
    const statusRules={caps,banGuards,select:C.STATUS_MOVE_CHANCE,resist:C.STATUS_RESIST,confusion:C.CONFUSION_SELF_HIT,
      para:C.FULL_PARA_CHANCE,thaw:C.THAW_CHANCE,dot:C.STATUS_FX.DOT_TURNS,paraTurns:C.STATUS_FX.PARA_TURNS,bossDot:C.BOSS_STATUS.DOT_TURNS};
    const common=m=>!m.legendary&&!m.mythical&&!m.baby;
    const tower=t.POKEDEX.filter(m=>m.id<=C.TOWER.MAX_DEX&&common(m)&&final(m.id,C.TOWER.MAX_DEX)).map(m=>m.id);
    const candy={};
    for(const max of [386,493,649,721]){
      candy[max]={};
      for(const type of Object.keys(t.TYPES)){
        const all=t.POKEDEX.filter(m=>m.id<=max&&common(m)&&m.types.includes(type));
        const preferred=all.filter(m=>final(m.id,max));
        candy[max][type]=(preferred.length>=C.CANDY_RUN.SIZE?preferred:all).map(m=>m.id);
      }
    }
    const ug={};
    const bst=m=>Object.values(m.stats).reduce((a,b)=>a+b,0);
    for(const z of C.UNDERGROUND.THEMES) {
      const pool=(min,max)=>Object.values(G.DEX).filter(m=>m.id>=min&&m.id<=max&&common(m)&&!m.unique&&m.types.some(k=>z.types.includes(k))&&final(m.id,max));
      ug[({dark:"shadowy",galleries:"tunnels"})[z.key]||z.key]={wild:pool(1,721).map(m=>m.id),guard:pool(387,493).sort((a,b)=>bst(b)-bst(a)).slice(0,C.UNDERGROUND.GUARD_POOL).map(m=>m.id)};
    }
    return {finals,statusLearn,statusRules,tower,candy,ug};
  });
};
