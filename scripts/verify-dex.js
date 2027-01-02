'use strict';
// 由 verify.js 在独立内存存档的页面中执行。
const {PCApp:app, PCTypeTools:tools, PC_STORY_DATA:story}=ui;
const {pokemon,weightData,dexMatcher,typeById}=app;
const snapshot=JSON.stringify([...memory]);
const ids=q=>pokemon.filter(dexMatcher(q)).map(p=>p.id).sort((a,b)=>a-b).join();
for(const q of ['1','001',' #001 ','＃００１','妙蛙种子','bulbasaur','Bulbizarre']) assert.equal(ids(q),'1',q);
assert.equal(ids('006'),'6,70061,70062');
assert.equal(ids('#70061'),'70061');
for(let i=20101;i<=20127;i++)assert.equal(ids('#'+i),'201');
assert.equal(ids('90125'),'');
assert.equal(ids('mega-dracaufeu'),'70061,70062');
assert.equal(ids('000'),'');
assert.equal(ids('#493').split(',').length,18);
for(const p of pokemon){
  assert.ok(dexMatcher('#'+String(p.baseId??p.id).padStart(3,'0'))(p));
  if(p.baseId)assert.equal(ids(String(p.id)),String(p.id));
}
const input=(id,v)=>{const n=byId(id);n.value=String(v);n.oninput?.({});n.onchange?.();};
for(const prefix of ['dex','dlg'])for(const k of ['q','type','cat','lv','reset'])assert.ok(htmlIds.has(prefix+'-move-'+k));
const cards=()=>byId('dex-grid').children;
assert.equal(cards().length,72);
byId('dex-more').onclick();
assert.equal(cards().length,144);
const search=byId('dex-search');
search.handlers.compositionstart();
input('dex-search','#025');
assert.equal(cards().length,144);
search.handlers.compositionend();
assert.equal(cards().length,1);
input('dex-move-q','Double Pied');
for (const invalid of ['',0,101,'17.5']){
  input('dex-move-lv',invalid);
  assert.equal(cards().length,0);
}
input('dex-move-lv',17);
assert.equal(cards().length,0);
input('dex-move-lv',18);
assert.equal(cards().length,1);
input('dex-move-type','electric');
assert.equal(cards().length,0); // 不能混用电击的属性与二连踢的招式名
input('dex-move-type','fighting');
input('dex-move-cat',3);
assert.equal(cards().length,0);
input('dex-move-cat',1);
cards()[0].onclick();
assert.equal(byId('dlg-moves-list').children.length,1);
input('dlg-move-lv',5);
assert.equal(byId('dlg-btn-coverage').disabled,true);
byId('dlg-move-reset').onclick();
assert.equal(byId('dlg-moves-list').children.length,16);
input('dlg-move-q','zap-cannon');
assert.match(byId('dlg-moves-list').children[0].children[1].textContent,/麻痹 75%/);
byId('dlg-btn-coverage').onclick();
assert.match(byId('cov-source').children[0].textContent,/1 \/ 1/);
app.openProfile(132);
assert.equal(byId('dlg-btn-coverage').disabled,true);
tools.inspectPokemonCoverage(app.pokemonById.get(132));
assert.equal(byId('cov-list-count').textContent,'未选择招式属性');
byId('pokemon-dialog').close();
app.switchTab('tab-pokedex');
byId('dex-move-reset').onclick();
input('dex-search','');
assert.equal(cards().length,72);

let count=0,changed=0;
for(const p of pokemon){
  const pool=weightData.profiles[p.id][4], expected=story.learnMoves[p.id];
  assert.equal(pool.length,expected.length);
  for(const [type,stat,pow,acc,,key,level,status] of pool){
    const m=expected.find(x=>x[4]===key);
    assert.ok(m&&ui.PC_MOVE_ZH[key]);
    assert.equal([m[0],m[1],m[2],m[3],m[5]].join(),[level,type,pow,stat===1?'p':'s',acc].join());
    if(status&&app.attackChance(key,status[1])<status[1])changed++;
    count++;
  }
}
assert.equal(count,10316);
assert.equal(changed,104);
assert.equal(app.attackChance('sacred-fire',50),50);
assert.equal(app.attackChance('poison-fang',50),30);
assert.equal(tools.eff('normal','ghost'),0);
assert.equal(tools.effCombo('ice',['dragon','flying']),4);
assert.equal(tools.effCombo('grass',['fire','flying']),.25);
assert.equal(tools.effCombo('electric',['water','ground']),0);
assert.equal(tools.bestEff(['fire','water'],['grass','rock']),1);
assert.equal(tools.bestEff([],['normal']),null);
const keys=[...app.TYPES].sort((a,b)=>a.id-b.id).map(t=>t.key);
const rows=byId('tc-full-matrix').children[2].children;
assert.equal(rows.length,18);
let tabs=0;
rows.forEach((row,i)=>{
  assert.equal(row.children[0].scope,'row');
  assert.equal(row.children.length,19);
  row.children.slice(1).forEach((td,j)=>{
    const btn=td.children[0];
    const mult=weightData.chart[keys[i]][keys[j]]??1;
    assert.equal(btn.textContent,mult===.5?'½':String(mult));
    assert.ok(btn.attrs['aria-label'].includes(mult+' 倍'));
    if(btn.tabIndex===0)tabs++;
  });
});
assert.equal(tabs,1);
rows[0].children[1].children[0].onkeydown({key:'ArrowRight',preventDefault(){}});
assert.equal(rows[0].children[2].children[0].tabIndex,0);
assert.match(byId('tc-mx-result').textContent,/一般 攻击 格斗/);
const combos=keys.flatMap((k,i)=>[[k],...keys.slice(i+1).map(j=>[k,j])]);
const types=p=>p.slots.map(s=>typeById.get(s).key);
const targets={
  final:pokemon.filter(p=>app.dexFinal(p)).map(types),all:pokemon.map(types),
  species:pokemon.filter(p=>!p.baseId).map(types), theory:combos
};
assert.equal(Object.values(targets).map(x=>x.length).join(),'527,880,721,171');
assert.ok(app.dexFinal(app.pokemonById.get(137)));
for(const [scope,pool] of Object.entries(targets)){
  for(const attack of [...keys.map(k=>[k]),['ice','ground'],['water','electric','ice'],keys]){
    const stats=tools.coverageFor(attack,scope);
    assert.equal(stats.totalCount,pool.length);
    const dist={0:0,.25:0,.5:0,1:0,2:0,4:0};
    for(const def of pool){
      const m=Math.max(...attack.map(a=>def.reduce((v,d)=>v*(weightData.chart[a][d]??1),1)));
      dist[m]++;
    }
    for(const k of Object.keys(dist))assert.equal(stats.dist[k],dist[k],scope+' '+attack+' x'+k);
  }
  assert.equal(tools.coverageFor([],scope).totalCount,0);
}
assert.equal(JSON.stringify([...memory]),snapshot);
console.log('P1 dex OK: 880 forms, 10316 attacks, 324 cells, 4 coverage scopes, IME, filters and storage');
