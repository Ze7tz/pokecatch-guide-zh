'use strict';

// 仅使用离线回放，不读取个人电脑或浏览器存档。
window.PCUndergroundGuide = (() => {
  const {stats, teams, base, starts, stops, matrix} = window.PC_UG_REPLAY;
  const ref = stats[150];
  const fmt = (n, d = 1) => n.toLocaleString('zh-CN', {minimumFractionDigits:d, maximumFractionDigits:d});
  const delta = (n, d = 2) => (n > 0 ? '+' : '') + fmt(n, d);
  const zone = name => name.match(/^[a-z]+/)[0];
  const zones = {
    lush:['繁茂区','#22c55e','grass bug fairy'], galleries:['坑道区','#f59e0b','normal bug flying'],
    frozen:['冰封区','#38bdf8','ice water flying'], industrial:['工业区','#94a3b8','electric steel poison'],
    crystal:['水晶区','#60a5fa','ice psychic steel'], hideout:['巢穴区','#f43f5e','fighting dark normal'],
    meteor:['陨石区','#c084fc','dragon fire psychic'], flooded:['水淹区','#0ea5e9','water grass electric'],
    volcanic:['火山区','#fb923c','fire rock ground'], ancient:['远古区','#facc15','dragon fighting fairy']
  };
  const lineups = {
    optimal:['单闪妖精阿尔宙斯','ancient','仅有一种满阶形态，神格 +1%。远古区借超级巨金怪。'],
    zeroBorrow:['全自备','', '繁茂区用超级巨钳螳螂，超级波士可多拉转到坑道区，超级巨金怪留给远古区。'],
    noArc:['无阿尔宙斯','frozen','远古区调入哲尔尼亚斯和原始盖欧卡，巢穴区补基拉祈，冰封区借超级巨金怪。'],
    full:['18 异色自动切换','ancient','18 种异色形态全部满阶，均用特攻口味。远古区以妖精形态出发。'],
    mixed:['18 普通加单闪妖精','ancient','18 种普通形态满阶提供 +20% 神格。仅有一种异色，出战的异色妖精形态无法切换。'],
    normal:['18 普通自动切换','ancient','阿尔宙斯改用满阶普通形态，能在 18 种普通形态间切换，其他队员仍用异色。']
  };
  const replacements = {
    zeroBorrow:{lush:'lushFree',galleries:'galleriesFree'},
    noArc:{ancient:'ancientFree',hideout:'hideoutFree',frozen:'frozenFree'},
    full:{ancient:'ancientFull'},mixed:{ancient:'ancientMixed'},normal:{ancient:'ancientNormal'}
  };
  const names = key => base.map(z => replacements[key]?.[z] || (z==='flooded'?'floodedAlt':z));
  const sum = (rows, fn) => rows.reduce((s,x) => s+fn(x),0);
  const total = (panel, list, k) => sum(list, n => panel[n][k]);
  const standard = names('optimal');
  const baseline = total(ref,standard,'fl');
  const capDelta = (panel,k) => sum(standard,n => panel[n].cap[k]);
  const arc = ref.ancientFull, fixed = ref.ancientFixed;
  const comparisons = {
    lush:'lushFree',galleries:'galleriesAlt',frozen:'frozenAlt',crystal:'crystalAlt',
    hideout:'hideoutAlt',meteor:'meteorOld',floodedAlt:'flooded',volcanic:'volcanicAlt'
  };
  function team(name, borrow) {
    const r = ref[name], alt = comparisons[name];
    const members = teams[name].map((num,i) => {
      const id = Math.abs(num), m = {id,shiny:name!=='ancientNormal'||id!==49317,taste:num<0?'spa':'atk'};
      if (i===2 && borrow) m.borrow=true;
      else if (i===2 && ![73821,73831].includes(id)) m.borrowOpt=true;
      if (alt && teams[alt][i]!==num) {
        m.alt={id:Math.abs(teams[alt][i]),kind:'swap',shiny:true,diff:`${delta(ref[alt].fl-r.fl)} 层`};
      }
      return m;
    });
    const cap = r.cap;
    const note = [`单趟期望 ${fmt(r.shards)} 直接碎片、${fmt(r.g4,3)} 至尊晶洞。`,
      cap ? `攻击附带异常封顶后，${cap.changed}/${r.n} 趟层数变化，均值 ${delta(cap.fl)} 层。` : `本组通过层与满神格锁定妖精形态的对照相同。`];
    if (r.god) note.push(`神格 +${Math.round(100*r.god)}%，可用 ${r.faces} 种同色形态，平均切换 ${fmt(r.switches)} 次。`);
    if (name==='industrial') note.push(`超级烈咬陆鲨比另借超级巨金怪平均多过 ${fmt(r.fl-ref.industrialOld.fl,2)} 层。`);
    if (name==='hideout') note.push(`哲尔尼亚斯改用特攻时均值 ${fmt(ref.hideoutBlue.fl)} 层，守卫败 ${ref.hideoutBlue.losses}/80。`);
    return {fl:r.fl,range:`${r.lo}–${r.hi}`,guardLoss:`${r.losses}/${r.n}`,dur:`约 ${fmt(r.min,0)} 分`,members,note:note.join('')};
  }
  const presets={}, benchmarks=[];
  for(const [key,[label,borrow,hint]] of Object.entries(lineups)){
    const list=names(key), get=k=>total(ref,list,k), fl=get('fl'), overrides={};
    for(const name of list){
      const z=zone(name);
      if (!standard.includes(name) || (z==='ancient'&&!borrow)) {
        overrides[z]={...team(name,z===borrow),changed:label};
      }
    }
    presets[key]={label,overrides,stripBorrowOpt:!borrow,
      summary:`${hint} 10 趟合计平均 ${fmt(fl)} 层，预计获得 ${fmt(get('g3'))} 颗传说晶洞、${fmt(get('g4'),2)} 颗至尊晶洞、${fmt(get('candy'))} 颗神奇糖果和 ${fmt(get('big'))} 颗大糖。`};
    benchmarks.push({presetKey:key,name:label,borrow:borrow?'超级巨金怪 ×1':'无需借用',fl,totalFl:fmt(fl),avgFl:fmt(fl/10,2),
      diff:key==='optimal'?'基准':delta(fl-baseline),shards:fmt(get('shards')),supreme:fmt(get('g4'),3)});
  }
  benchmarks.sort((a,b)=>b.fl-a.fl);
  benchmarks[0].top=true;
  const undergroundOneMap = {
    version:'v0.6.41 · 150 层出发',image:'assets/underground-onemap-v0629.png',presets,benchmarks,
    subtitle:'每队两组各 40 趟，按平均最后通过层排序。全员 100 级、满阶、单攻口味满级，异色图鉴 +20%。同一主题使用相同种子。原图仅供历史对照。',
    banner:`旧阵容同种子重跑为 ${fmt(total(ref,base,'fl'),2)} 层。水淹区用超级妙蛙花换下超级电龙，两组分别多过 ${ref.floodedAlt.split.map((v,i)=>fmt(v-ref.flooded.split[i],2)).join('、')} 层。没好友可借就用全自备，10 趟平均只少 ${fmt(baseline-total(ref,names('zeroBorrow'),'fl'),2)} 层。`,
    variants:[
      {title:'远古区先看神格，再看能否切换',text:`单闪妖精 ${fmt(ref.ancient.fl,2)} 层。补齐 18 种满阶普通形态后，异色妖精固定出战为 ${fmt(fixed.fl,2)} 层。18 种异色同为 +20% 神格，平均切换 ${fmt(arc.switches)} 次，达到 ${fmt(arc.fl,2)} 层，比锁定妖精多 ${fmt(arc.fl-fixed.fl,2)} 层、${fmt(arc.shards-fixed.shards,2)} 直接碎片和 ${fmt(arc.g4-fixed.g4,3)} 至尊晶洞，守卫败从 ${fixed.losses} 次降至 ${arc.losses} 次。`},
      {title:'异常概率上限对双方都生效',text:`一般伤害招式附带异常上限为 30%，特例为 75%。单闪基准的 800 趟中，${capDelta(ref,'changed')} 趟层数变化。与仅去掉攻击附带异常上限的对照相比，10 趟平均 ${delta(capDelta(ref,'fl'),3)} 层、${delta(capDelta(ref,'shards'))} 直接碎片、${delta(capDelta(ref,'g4'),3)} 至尊晶洞。纯变化招式保持原规则。此对照用于检查模型，不能解释为版本增减。`},
      {title:'按可用主题派遣',text:`基础每天 8 趟，前两次扩槽后可达 10 趟。主题随机轮换。将满异色远古队原班调去幽暗区或骸骨区，分别为 ${fmt(ref.darkFull.fl)}、${fmt(ref.ossuaryFull.fl)} 层，低于远古区的 ${fmt(arc.fl)} 层。优先给远古区留出阿尔宙斯名额。`}
    ],
    zones:standard.map(n=>{
      const key=zone(n), [name,color,types]=zones[key];
      return {key,name,color,foes:types.split(' '),teams:[team(n,key==='ancient')]};
    }),
    footnote:'10 趟合计按列出的各主题各打一趟计算，实际主题、练度和可借队员会影响收益。普通和异色阿尔宙斯各限每日一次，同队最多一只。神格跨颜色按满阶形态去重，切换要求同色且可用，对位分须超过当前形态 0.05。每队至多借一只，按同练度模拟。好友等级可令领取的金钱、直接碎片和道具增加 3% 至 15%，晶洞不加成。表内统一不计好友加成。平替只比较本队，换人时需检查其他队占用。排名限已测阵容。'
  };

  const colors=['#7dd3fc','#86efac','#facc15','#fb923c','#c4b5fd'];
  const best=[], geodesCols=[];
  const rows=stops.map((falls,i)=>{
    const vals=starts.map(s=>matrix[s.floor][i]);
    const max=Math.max(...vals.map(x=>x.eq));
    const selected=vals.filter(x=>x.eq>=max*.98).sort((a,b)=>a.minutes-b.minutes)[0];
    const pick=starts[vals.indexOf(selected)].floor;
    const most=starts[vals.findIndex(x=>x.eq===max)].floor;
    best.push(selected);
    geodesCols.push(`通过 ${falls} 层 · ${pick} 层开`);
    const cells=vals.map(x=>({
      loot:fmt(x.eq,0),time:fmt(x.minutes,0)+' 分',perHr:fmt(x.eq*60/x.minutes,0)+'/时',
      gold:x.eq>=max*.98,best:x===selected,n:x.n,
      tone:x.eq>=max*.98?'good':x.eq>=max*.9?'ok':x.eq>=max*.7?'mid':'bad'
    }));
    const verdict=most===pick?`选 ${pick} 层，单趟折算最高。`:
      `${most} 层出发总值最高。选 ${pick} 层少 ${fmt(100*(1-selected.eq/max))}%，约省 ${fmt(vals.find(x=>x.eq===max).minutes-selected.minutes,0)} 分钟。`;
    return {falls,cells,verdict,color:colors[i]};
  });
  const geodesRows=[['稀有晶洞','g2'],['传说晶洞','g3'],['至尊晶洞','g4'],['神奇糖果','candy'],['大糖','big'],['直接碎片','shards']]
    .map(([name,k])=>({name,vals:best.map(x=>fmt(x[k],k==='g4'?3:2))}));
  const live=starts.map(({floor})=>{
    const panel=stats[floor], get=k=>total(panel,standard,k);
    const full=panel.ancientFull, fixed=panel.ancientFixed;
    return [floor,panel.ancient.n,fmt(get('fl')),fmt(get('shards')),fmt(get('candy')),fmt(get('g4'),3),fmt(get('eq'),0),
      delta(capDelta(panel,'fl')),delta(full.fl-fixed.fl),delta(full.g4-fixed.g4,3)];
  });
  const undergroundStartFloorFaq = {
    image:'assets/underground-starting-floor-faq.png',version:'v0.6.41 · 六档起始层',
    subtitle:'固定通过 200 层可从 50 层出发，250 或 300 层选 100 层，350 或 400 层选 150 层。终局 10 队样本中，直接碎片以 100 层出发最多，神奇糖果以 50 层最多，至尊晶洞和折算总值以 150 层最多。',
    legend:'先按队伍通常能通过的层数查表。金框表示单趟等价碎片距最高值不超过 2%，其中用时最短的一档标为推荐。起始层本身也要打，跳过的层没有奖励。若开局经常减员，先选较浅一档。',
    starts:starts.map(s=>({floor:s.floor,label:s.floor+' 层出发',bonus:`×${s.bonus} · ${s.seconds} 秒/岩`})),
    rows,geodesCols,geodesRows,live,
    method:'按 v0.6.41 全地区、已开放超级进化和石板的掉落池计算。逐层累计战斗金钱、墙体抽取、每 10 层守卫抽取及保底碎片，倍率为 1.2 × 起始加成。250 层起基础凿岩 5 秒，至尊晶洞权重为墙体 0.45、守卫 0.57，需按各自总权重折算。等价碎片采用社区估价，五档晶洞各折 50、85、170、500、2500，神奇糖果折 20，每 5000 金钱折 1。大糖等其他物品未折价。',
    footnote:'矩阵固定最后通过层，耗时取单闪方案成功到达该层的回放时间，含战斗、凿岩与减员减速。400 层样本少，时长和每小时收益仅供参考。10 队对比使用每一趟实际通过层的掉落期望，不含好友加成。实际领取有随机波动。'
  };
  const startFloorTable={
    title:'固定通过层的单项收益最高起点 · v0.6.41',
    note:'金钱与传说晶洞分开比较。综合估价与耗时见起始层数选择指南。',
    rows:stops.map((f,i)=>{
      const max=k=>starts.reduce((a,b)=>matrix[a.floor][i][k]>=matrix[b.floor][i][k]?a:b).floor+' 层出发';
      return {endAt:f+' 层',mostMoney:max('money'),mostGeodes:max('g3')};
    })
  };
  return {undergroundOneMap,undergroundStartFloorFaq,startFloorTable};
})();
