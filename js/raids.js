'use strict';
// 展示离线快照。用户切换对手和阶段不改评分场景、权重或电脑记录。
window.PCRaids = (function(d) {
  const version='v0.6.41', date='离线参考';
  const names='一般 火 水 草 电 冰 格斗 毒 地面 飞行 超能力 虫 岩石 幽灵 龙 恶 钢 妖精'.split(' ');
  const stages=['精英 I','精英 II','精英 III','精英 IV','精英 V','异色'];
  const bands=['S','A','B','C','D','F'], colors=['#b45309','#b44062','#6653af','#2476a4','#267967','#646e84'];
  const tiered=(rows,ends)=>ends.map((end,i)=>{
    const start=ends[i-1]||0;
    return {tier:bands[i],color:colors[i],label:(start+1)+'–'+end,items:rows.slice(start,end)};
  });
  const footer='固定参考榜，按组内名次排序，地下占 50%，普通精英 V 和异色各占 25%。用评分器默认权重，逐模式取加攻击降特攻、加特攻降攻击两种满口味中的高分。各项异常与敌池按 v0.6.41 核对，地下为单体战损估算。未计入阿尔宙斯收集加成和动态切形。个人权重请在宝石评分器查看。';
  const note=r=>'普 '+r.elite+' · 异 '+r.chroma+' · 地下 '+r.underground;
  const legend=d.legendary.map(r=>({...r,formNote:'#'+r.rank+' · '+note(r)}));
  const mega=d.mega.map(r=>({...r,note:note(r)}));
  const top=mode=>mega.slice().sort((x,y)=>x[mode]-y[mode]).slice(0,5).map(r=>({...r,rank:r[mode]}));
  const summary='卡片列出普通精英 V、异色和地下的组内排名，数字越小越靠前。只推精英时看对应单项，兼顾挖矿时看综合名次。';
  const legendaryTiers={version,date,summary,footnote:footer,tiers:tiered(legend,[5,15,30,50,70,legend.length]),
    changes:[{title:'传说位怎么留',text:'精英限 1 只传说或幻之宝可梦。想带传说主力时，超级位选择非传说。传说超级单列在超级进化榜。'},
      {title:'优先看对手',text:'同一对手的异色 HP 和攻击倍率会另算，并再加 15% 属性。请按下方参数和招式选抗性，不要只看种族值。'},
      {title:'普通传说捕获',text:'符合条件的普通传说区域按形态累计尝试，第 251 次起每次加 0.1 个百分点。精英、异色、世界 Boss 和周二团战另算。'}]};
  const megaTop20={version,date,summary,footnote:footer,tiers:tiered(mega,[5,12,20]),items:mega.slice(0,20),
    bestElite:top('elite'),bestChroma:top('chroma'),bestUnderground:top('underground'),
    nextUp:mega.slice(20).filter(r=>Math.min(r.elite,r.chroma,r.underground)<=15).slice(0,6).map(r=>({...r,label:r.note})),
    rules:[{title:'超级位',text:'每队只留一个超级位，原始回归也占用。带传说超级参加精英战时还会占传说位。'},
      {title:'按需求升阶',text:'先看队伍缺哪个位置。想保留传说名额，优先看不带星标的超级。传说超级通过周二团战捕获，无需超级石。'}]};
  const bosses=d.posters.flat();
  const sections=[
    ['nonMega','常规主力',50,id=>!d.megas.includes(id)&&!d.legends.includes(id)],
    ['mega','超级进化',40,id=>d.megas.includes(id)],
    ['legendary','传说与幻之',20,id=>d.legends.includes(id)&&!d.megas.includes(id)]
  ].map(([key,title,n,include])=>{
    const pool=d.ids.filter(include);
    const sums=new Map(pool.map(id=>[id,0]));
    for(const boss of bosses) {
      d.ranks[boss].filter(include).forEach((id,i)=>sums.set(id,sums.get(id)+i+1));
    }
    const rows=pool.sort((a,b)=>sums.get(a)-sums.get(b)||a-b).slice(0,n).map(id=>({id,leg:d.legends.includes(id),score:(sums.get(id)/bosses.length).toFixed(2)}));
    return {key,title:title+' Top '+n,subtitle:'8 个对手的组内平均名次，越小越好',tiers:tiered(rows,[5,10,Math.ceil(n*.75),n])};
  });
  const legendaryRaidNote='巴黎时间周二开放。解锁超级进化、通关卡洛斯并持有对应本体后，可在本期同组首领之间切换，各自保留进度。传说超级无需超级石。先捕获普通形态，再打精英 I–V，最后挑战异色。';
  const shinyLegendaryMegaRaids={version,date,bosses,sections,subtitle:legendaryRaidNote,
    method:'先按游戏海报选首领。若只缺一只，优先看单场阵容和场地修正。下方跨组榜适合挑通用主力。普通精英 V 与异色共用本体五阶配队分，整队胜算用不同阶段校准。',
    footnote:'各对手等权，组内按本体 EliteTeam.worth 排序，平均名次相同按编号排列。超级传说只归入超级组。分组榜未套用整队限制，不可直接把前六名当阵容。'};
  const arceusGuide={version,date,teams:d.catchTeams.map(team=>({members:team.map(Math.abs)})),shieldBestSix:d.shield.first[0].map(([id])=>({id}))};
  function trioKey(indices) {
    if(indices.length!==3 || new Set(indices).size!==3 || indices.some(i=>!Number.isInteger(i)||i<0||i>=18)) return null;
    return [...indices].sort((a,b)=>a-b).join('-');
  }
  function odds(tries) {
    return Math.min(1,d.catchRate+Math.max(0,Math.floor(Number(tries)||0)-d.pity.FROM+1)*d.pity.STEP);
  }
  return {legendaryTiers,megaTop20,arceusGuide,shinyLegendaryMegaRaids,legendaryRaidNote,trioKey,odds,init};
  function init({$,el,pokemonById,createSprite,openProfile}, tab = 'legendary') {
    const name=id=>pokemonById.get(id).name;
    const labels=['普通捕获','不带传说','不带传说和超级'];
    const makeOptions=(id,list,value)=>{
      const input=$(id);
      for (const [key,label] of list) input.add(new Option(label,String(key)));
      input.value=String(value);
    };
    const stageOptions=stages.map((s,i)=>[i,s]);
    const stats=(row,i)=>`HP ×${row[0]} · 攻击倍率 ×${row[1]}`+(i===5?' · 另加 15% 全属性':'');
    const member=(id,detail)=>{
      const b=el('button','','raid-pick');
      b.type='button';
      b.append(createSprite(id,'sm'),el('strong',name(id)),el('span',detail,'section-sub'));
      b.onclick=()=>openProfile(id);
      return b;
    };
    function lineup(wrap,team){
      const grid=el('div','','raid-grid');
      for(const id of team) grid.append(member(Math.abs(id),id<0?'加特攻 · 降攻击':'加攻击 · 降特攻'));
      wrap.append(grid);
    }
    function battle(wrap,entries,knobs,i) {
      const [normal,shiny,team,reserve]=entries[Math.min(i,4)];
      wrap.replaceChildren(el('p',stages[i]+' · '+stats(knobs[i],i)));
      lineup(wrap,team);
      wrap.append(el('p',`满配主队的本体估计胜算 ${i===5?shiny:normal}%（按 5 个百分点取整，上限 95%）。仅供选队参考，实际胜负受行动顺序和异常状态等影响。`,'section-sub'));
      const extra=el('details');
      extra.append(el('summary','缺主力时可用的第二队 · 无传说、无超级'));
      lineup(extra,reserve);
      extra.append(el('p','按同一对手重新配队，排除上方六个形态。与主队混搭时仍要检查同种及形态冲突。','section-sub'));
      wrap.append(extra);
    }
    if (tab === 'mega') {
      makeOptions('slm-target',d.posters.flatMap(group=>group.map(id=>[id,name(id)])),bosses[0]);
      makeOptions('slm-stage',stageOptions,5);
      function raid(){
        const id=+$('slm-target').value;
        const group=d.posters.find(list=>list.includes(id));
        const weather=Object.entries(d.weather[id]).map(([key,mul])=>names[d.types.indexOf(key)]+' ×'+mul);
        $('slm-field').textContent='同组可选 · '+group.map(name).join('、')+'　场地招式修正 · '+weather.join('，');
        battle($('slm-team'),d.teams[id],d.stages[id],+$('slm-stage').value);
      }
      $('slm-target').onchange=$('slm-stage').onchange=raid;
      raid();
      function chance(){
        const n=$('slm-tries').value;
        $('slm-rate').textContent=(odds(n)*100).toFixed(1)+'%';
      }
      $('slm-tries').oninput=chance;
      chance();
      return;
    }
    const all=Object.keys(d.stages).map(Number);
    makeOptions('leg-boss',all.map(id=>[id,name(id)]),481);
    function params(){
      const id=+$('leg-boss').value;
      const move=window.PC_MOVE_ZH?.[d.moves[id]] || d.moves[id];
      $('leg-stats').replaceChildren(...d.stages[id].map((r,i)=>el('div',stages[i]+' · '+stats(r,i),'change-item')));
      $('leg-burst').textContent=move?'怒气招式 · '+move+'。遇到免疫目标时会另选招式。':'没有指定怒气招式，按对位选招。';
    }
    $('leg-boss').onchange=params;
    params();
    makeOptions('arc-shield',[['first','第一阶段 · 无属性加成'],...d.types.map((t,i)=>[t,'第二阶段 · '+names[i]])],'first');
    function shield(){
      const wrap=$('arc-teams');
      wrap.replaceChildren();
      d.shield[$('arc-shield').value].forEach((team,i)=>{
        wrap.append(el('h3',`第 ${i+1} 队 · 参考伤害 ${team.reduce((n,r)=>n+r[2],0).toLocaleString('zh-CN')}`));
        const grid=el('div','','raid-grid');
        for(const [id,mul,damage] of team) grid.append(member(id,(mul>1?'克制 ×1.5 · ':'')+damage));
        wrap.append(grid);
      });
    }
    $('arc-shield').onchange=shield;
    shield();
    d.catchTeams.forEach((team,i)=>{
      $('arc-catch').append(el('h3',labels[i]));
      lineup($('arc-catch'),team);
    });
    const picks=['arc-one','arc-two','arc-three'];
    function trio(){
      const key=trioKey(picks.map(id=>+$(id).value));
      if(!key) {
        $('arc-team').textContent='请选择三个不同属性。';
        return;
      }
      battle($('arc-team'),d.trios[key],d.arc,+$('arc-stage').value);
    }
    picks.forEach((id,i)=>{
      makeOptions(id,names.map((s,j)=>[j,s]),i);
      $(id).onchange=trio;
    });
    makeOptions('arc-stage',stageOptions,4);
    $('arc-stage').onchange=trio;
    trio();
  }
})(window.PC_RAID_DATA);
