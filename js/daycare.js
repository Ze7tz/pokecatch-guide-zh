'use strict';

// v0.6.41 树果与培育屋。只读内置配置，不加载或修改玩家数据。
window.PCDaycare = (function(){
  const data = window.PC_BERRY_DATA, {support:s,egg:e,berries:keys} = data;
  const dex = new Map(window.PC_DEX.map(r=>[r[0],r[1]]));
  const labels = ['橙橙果','桃桃果','文柚果','靛莓果','樱子果','凰梨果','金色蔓莓果','墨莓果','蕉香果','谜芝果','兰萨果','嘉珍果','榴石果','星桃果'];
  const effects = ['产蛋 −5 分','产蛋 −15 分','产蛋 −30 分','下一颗蛋闪率 ×2','限定常见','经验 ×1.25','捕获率 ×1.5','少见权重 ×2','稀有权重 ×2','新图鉴权重 ×3','金钱 ×1.25','游走 ×2','宝可梦群 ×2','野生闪率 ×2'];
  const rankNames = ['无阶','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅴ + 比克提尼'];
  const name = key=>labels[keys.indexOf(key)];
  const seekers = key=>s.seek.mons.filter(id=>s.seek.of[id]===key).map(id=>dex.get(id)).join('、');
  const rank = n=>{if(!Number.isInteger(n)||n<0||n>6)throw new RangeError('辅助等级无效');return n;};
  function sourceOdds(badges,roam=true,horde=true) {
    function pool(entries,base) {
      const active = entries.filter(([k])=>badges>=(data.badges[k]||0) && (k!=='rowap-berry'||roam) && (k!=='pomeg-berry'||horde));
      const sum = active.reduce((v,[,w])=>v+w,0);
      return Object.fromEntries(active.filter(([k])=>keys.includes(k)).map(([k,w])=>[k,base*w/sum]));
    }
    return {road:pool(data.road,1),town:pool(Object.entries(data.town),data.townChance)};
  }
  const chapters = new Map();
  for(const r of Object.values(window.PC_STORY_DATA.regions))for(const c of r.chapters)
    chapters.set(c.ci,c.league ? r.zh+'联盟' : r.zh+' · '+c.name.split(' · ')[0]);
  function routes(offline) {
    return data.loops.map(({ch,band,runs})=>{
      const start=offline?3:0;
      const group=runs.slice(start,start+3);
      const sum=i=>group.reduce((n,r)=>n+r[i],0);
      const hours=sum(0)/3600000, road=sum(1)/hours,town=sum(2)/hours;
      const odds=sourceOdds(band);
      const rates=keys.map(k=>road*(odds.road[k]||0)+town*(odds.town[k]||0));
      const add=arr=>arr.reduce((v,n)=>v+n,0);
      return {ch,label:chapters.get(ch),hours,band,road,town,rates,actual:keys.map((k,i)=>sum(i+3)/hours),
        total:add(rates.slice(3)),oran:add(rates.slice(0,3)),starf:rates[keys.indexOf('starf-berry')]};
    });
  }
  // sp=1 是历史标记。本体 52636–52641，sd 和 bx 是该颗蛋保存的值。
  function shinyRate(sp,sd=1,bx=false) {
    return (sp===2?e.parent:sp===1?e.legacy:e.normal)*sd*(bx?e.boost:1);
  }
  function forecast({parent=0,ditto=-1,second='none',level=0,queue=0,single=false,hatchLift=false}) {
    if (![0,2].includes(parent)||!Number.isInteger(queue)||queue<0||queue>e.max||
        !['none','hatch','lift'].includes(second)||ditto>5||level>5||
        (hatchLift&&(second!=='hatch'||ditto!==-1)))throw new RangeError('无效产蛋配置');
    const active=ditto!==-1;
    const boost=active?s.eggs.v[rank(ditto)+Number(second==='lift')]:1;
    const hatch=second==='hatch';
    const effectiveLevel=rank(level)+Number(hatchLift);
    const twin=hatch&&!single?s.hatch.two[effectiveLevel]/100:0;
    const first=shinyRate(parent,boost,queue>0),next=shinyRate(parent,boost,queue>1);
    return {boost,twin,first,next,expected:first+twin*next,minutes:hatch?s.hatch.v[effectiveLevel]:e.hatch,
      left:Math.max(0,queue-1),leftTwin:Math.max(0,queue-2)};
  }
  function findRates(n) {
    const extra=s.find.shiny[rank(n)];
    const [a,b,c]=s.find.odds[n];
    return [a-extra,b,c,extra];
  }
  function geo(n,mega,polish=false) {
    const p=s.geode.up[rank(n)], out=Array(5).fill(0);
    let left=1;
    [p,p,...s.geode.top].forEach((q,i)=>{
      if(i===3&&!mega)q=0;
      out[i+Number(polish&&i<2)]+=left*(1-q);
      left*=q;
    });
    out[4]=left;
    return out;
  }
  function wishes(level,forest=true,mega=true) {
    if(rank(level)>5)throw new RangeError('许愿等级无效');
    const {gifts,rare}=data.wish;
    const rows=Object.entries(gifts).filter(([k,v])=>v.w[level] && (forest||k!=='geode')).map(([key,v])=>({
      key,n:key==='geode'?Math.min(mega?4:3,v.n[level]):v.n[level],w:v.w[level],rare:rare.includes(key)
    }));
    const sum=rare=>rows.reduce((n,r)=>n+(r.rare===rare?r.w:0),0);
    const scale=(100-sum(true))/sum(false);
    return rows.map(r=>({...r,pct:r.rare?r.w:r.w*scale}));
  }
  function juice(berry,level,remaining,manual=true) {
    const base=data.minutes[berry];
    if(!base||!Number.isFinite(remaining)||remaining<=0||remaining>e.lay)return null;
    const used=manual && remaining>base && level>=0;
    return {used,save:Math.min(remaining,base*(1+(used?s.juice.v[rank(level)]:0))),points:base*data.points.berry};
  }
  function slots(points) {
    const open={slots:1,support:1,eggs:1,level:1};
    for(const [min,key] of data.levels)if(points>=min){open.level++;open[key]++;}
    return open;
  }
  function init($,typeByKey,doc) {
    const str=(id,fallback)=>$(id).value||fallback;
    const num=(id,fallback=0)=>Number(str(id,fallback));
    const fixed=(x,n=2)=>x.toFixed(n);
    const pct=x=>Number((x*100).toFixed(5))+'%';
    const fmt=n=>n.toLocaleString('zh-CN');
    const time=m=>m<60 ? m+' 分' : Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分':'');
    const card=(title,headline,body)=>`<div class="goal-card"><div class="goal-want">${title}</div><h3 class="goal-pick">${headline}</h3><p class="goal-desc">${body}</p></div>`;
    // 仅渲染内置静态文案和数值，搜索词只用于筛选。
    const table=(id,head,body)=>{
      $(id).innerHTML=`<thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${
        body.map(cells=>`<tr>${cells.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>`;
    };
    const listen=(ids,fn)=>{
      for(const id of ids)$(id).oninput=fn;
      fn();
    };
    const ranks=(id,extra='',max=5)=>{
      $(id).innerHTML=extra+rankNames.slice(0,max+1).map((n,i)=>`<option value="${i}">${n}</option>`).join('');
      $(id).value='5';
    };
    table('berry-friends',['每种树果','数量','0 级','1 级','2 级','3 级','4 级'],data.friends.map(r=>[
      r.of.map(name).join(' / '),r.qty[0]===r.qty[1]?r.qty[0]:r.qty.join('–'),...r.w.map(n=>n/r.of.length+'%')
    ]));
    const changeTab=btn=>{
      for(const b of doc.querySelectorAll('[data-care]')){
        b.classList.toggle('active',btn===b);
        b.setAttribute('aria-pressed',String(btn===b));
        $('care-'+b.dataset.care).hidden=btn!==b;
      }
    };
    for(const b of doc.querySelectorAll('[data-care]'))b.onclick=()=>changeTab(b);
    $('berry-ver').textContent='v'+data.version;
    $('berry-sub').textContent=window.PC_GUIDES.berryGuide.subtitle;
    $('berry-target').innerHTML=keys.map((k,i)=>`<option value="${i}">${name(k)}</option>`).join('');
    $('berry-target').value='3';
    let sort='target';
    const rerank=()=>{
      const index=num('berry-target'), key=keys[index], off=str('berry-mode')==='offline';
      const rows=routes(off);
      const metric=(r,k)=>k==='target'?r.rates[index]:r[k];
      const order=k=>[...rows].sort((a,b)=>metric(b,k)-metric(a,k)||a.ch-b.ch);
      const [top,next]=order('target');
      const offer=data.tower.find(x=>x.id===key);
      const value=s.seek.v[key][5];
      const lead=order('total')[0], bestEgg=order('oran')[0];
      $('berry-goals').innerHTML=card((off?'离线':'在线')+' · '+name(key),top.label,
        `每小时期望 ${fixed(top.rates[index])} 颗，样本 ${fixed(top.actual[index])} 颗。备选 ${next.label}，期望 ${fixed(next.rates[index])} 颗。`)+
        card('定点采集 · '+effects[index],seekers(key),`Ⅴ 阶每 ${time(value)} 1 颗。${offer?`对战塔 ${offer.price} BP${offer.minFloor?'，需 75 层':''}。`:'塔商店不出售。'}${key==='rowap-berry'?'需开启游走。':key==='pomeg-berry'?'需解锁卡洛斯。':''}`)+
        card('综合刷取 · 每小时期望',lead.label,`好果合计 ${fixed(lead.total)} 颗。只刷培育屋三果选 ${bestEgg.label}，合计 ${fixed(bestEgg.oran)} 颗。`);
      $('berry-footnote').textContent=`${off?'离线':'在线'} · ${name(key)}。好果为除橙橙、桃桃、文柚以外的 11 种树果。按未舍入的期望排序，接近时名次可能随队伍和圈速改变。`;
      for(const b of doc.querySelectorAll('[data-berry-sort]')){
        const active=b.dataset.berrySort===sort;
        b.classList.toggle('active',active);
        b.setAttribute('aria-pressed',String(active));
      }
      const max=metric(order(sort)[0],sort);
      table('berry-loops-table',['循环',name(key)+'期望','样本实得','好果合计','星桃果','培育屋三果','道路抽取','城镇事件'],
        order(sort).map((r,i)=>{
          const cells=[r.rates[index],r.actual[index],r.total,r.starf,r.oran,r.road,r.town].map(x=>fixed(x));
          const at={target:0,total:2,starf:3,oran:4}[sort];
          cells[at]=`<strong>${cells[at]}</strong><div class="bar-bg"><div class="bar-seg" style="width:${100*metric(r,sort)/max}%"></div></div>`;
          return [i+1+'. '+r.label,...cells];
        }));
    };
    for(const b of doc.querySelectorAll('[data-berry-sort]'))b.onclick=()=>{sort=b.dataset.berrySort;rerank();};
    $('berry-target').oninput=()=>{sort='target';rerank();};
    listen(['berry-mode'],rerank);
    listen(['berry-badges','berry-roam','berry-horde'],()=>{
      const {road,town}=sourceOdds(num('berry-badges',8),$('berry-roam').checked,$('berry-horde').checked);
      const chance=n=>n?fixed(n*100,3)+'%':'—';
      table('berry-sources',['树果','用途','道路','城镇','对战塔 BP','柏青哥','定点采集','Ⅴ 阶间隔','其他渠道'],
        keys.map((key,i)=>{
          const bp=data.tower.find(x=>x.id===key);
          const other=[data.friends.some(o=>o.of.includes(key))?'好友':'',data.wish.gifts[key]?'许愿':'',i<4?'随机采果':''].filter(Boolean);
          return [name(key),effects[i],chance(road[key]),chance(town[key]),bp?bp.price+(bp.minFloor?' · 75 层':'')+(bp.roam?' · 游走':bp.region?' · 卡洛斯':''):'—',
            data.pachinko[key]?data.pachinko[key]+'%':'—',seekers(key),time(s.seek.v[key][5]),other.join('、')||'—'];
        }));
    });
    ranks('egg-ditto','<option value="-1">仅专位（含异色）</option>');
    ranks('egg-hatch');
    ranks('egg-juice','<option value="-1">无强化</option>',6);
    ranks('care-rank','',6);
    ranks('wish-rank');
    listen(['egg-parent','egg-ditto','egg-hatch','egg-partner','egg-queue','egg-single','egg-lift'],()=>{
      const second=str('egg-partner','hatch'), ditto=num('egg-ditto');
      $('egg-hatch-label').hidden=second!=='hatch';
      const canLift=second==='hatch'&&ditto===-1;
      $('egg-lift-label').hidden=!canLift;
      const f=forecast({parent:num('egg-parent'),ditto,second,level:num('egg-hatch'),queue:num('egg-queue'),
        single:$('egg-single').checked,hatchLift:canLift&&$('egg-lift').checked});
      $('egg-result').innerHTML=card('首颗蛋闪率',pct(f.first),`百变怪倍率 ×${f.boost}。单蛋后剩 ${f.left} 颗靛莓果。`)+
        card('双蛋触发率',pct(f.twin),f.twin?`若出双蛋，第二颗闪率 ${pct(f.next)}，用完后剩 ${f.leftTwin} 颗靛莓果。`:'本次配置仅产一颗。')+
        card('每次产蛋的异色期望',fixed(f.expected,6)+' 只',`每次平均 ${1+f.twin} 颗蛋。孵化时长 ${time(f.minutes)}。`);
      $('egg-summary').textContent=(second==='lift'&&ditto===-1?'仅专位时比克提尼没有可提升的百变怪。':'')+
        '按本次排队量试算。异色期望包含可能出现的第二颗，不等于至少一闪的概率。比克提尼与吉利蛋系不能同时搭配辅助位百变怪。';
    });
    listen(['egg-fruit','egg-juice','egg-left'],()=>{
      const left=num('egg-left'), result=Number.isInteger(left)&&juice(num('egg-fruit'),num('egg-juice'),left);
      $('juice-result').textContent=result?`节省 ${result.save} 分钟，剩余 ${left-result.save} 分钟，培育屋 +${result.points} 分。${result.used?'消耗 1 次强化。':'不消耗强化。'}`:'请输入 1–240 的整数分钟数。';
    });
    table('care-levels',['等级','累计积分','寄养位','蛋槽','辅助位'],[0,...data.levels.map(r=>r[0])].map(n=>{
      const row=slots(n);return [row.level,fmt(n),row.slots,row.eggs,row.support];
    }));

    $('care-picks').innerHTML=[
      ['追蛋闪 · 只放目标亲代','异色百变怪 + 吉利蛋系','双方 Ⅴ 阶时，普通可双蛋物种有 20% 机会出双蛋。重视单颗闪率时换比克提尼，百变怪倍率从 ×1.25 提至 ×1.30。'],
      ['定点囤果 · 双份采集','走路草或海星星 + 梦幻','Ⅴ 阶走路草每 8 小时 1 颗靛莓果，海星星每 12 小时 1 颗星桃果。梦幻复制同一间隔，各自计时。短缺时配合路线和 BP。'],
      ['手动催蛋 · 先蓄强化','帕奇利兹 + 热带龙','Ⅴ 阶帕奇利兹每 15 分钟带回桃桃果。满阶强化一次最多推进 45 分钟。手动投喂前确认有空槽。'],
      ['寄养练级 · 按属性选择','差不多娃娃 + 对应属性辅助','两个 Ⅴ 阶命中时合计 +130%。寄养对象异色再乘 5，合计为无辅助普通对象的 11.5 倍。属性不统一时可用梦幻复制差不多娃娃。'],
      ['神奇糖果 · 持续产出','大舌头或溶食兽 + 梦幻','Ⅴ 阶配梦幻每小时 2 颗。配比克提尼则每 45 分钟 1 颗。仅比较持续产出，换人时考虑已有搜索进度。'],
      ['晶洞 · 看目标档位','晶洞辅助 + 梦幻或蒂安希','追高档数量优先复制采集。蒂安希提升低档品质，不提高传说或至尊概率。可在下方切换等阶核对。']
    ].map(args=>card(...args)).join('');
    const all=[];
    const add=(group,k,title,format,ids=s[k].mons)=>{
      const mons=ids.map(id=>dex.get(id)).filter(Boolean).join('、');
      const values=rankNames.map((_,i)=>format(i,s[k].v[i]));
      all.push({group,mons,title,values,hold:s[k].hold});
    };
    add('egg','eggs','仅异色辅助位 · 蛋闪',(_,v)=>'×'+v);
    add('egg','hatch','孵化时间 / 双蛋率',(i,v)=>time(v)+' / '+s.hatch.two[i]+'%');
    add('egg','level','出生等级',(_,v)=>'Lv.'+v);
    add('berry','juice','手喂加速果',(_,v)=>'+'+pct(v));
    add('berry','find','随机采果 / 靛莓果率',(i,v)=>time(v)+' / '+s.find.shiny[i]+'%');
    for(const k of keys)add('berry','seek',name(k),i=>time(s.seek.v[k][i]),s.seek.mons.filter(id=>s.seek.of[id]===k));
    add('xp','xp','全体寄养经验',(_,v)=>'+'+pct(v));
    for(const [id,list] of Object.entries(s.typexp.of))add('xp','typexp',list.map(t=>typeByKey.get(t).name).join('、'),(_,v)=>'+'+pct(v),[+id]);
    add('items','money','每小时金钱 · 每 15 分结算',(_,v)=>fmt(v));
    add('items','sweet','神奇糖果',(_,v)=>time(v*60));
    add('items','candy','经验糖果',(i,v)=>(s.candy.size[i]==='xl'?'XL':'大糖')+' / '+time(v));
    add('items','geode','晶洞 / 前两次各升档率',(i,v)=>time(v*60)+' / '+pct(s.geode.up[i]));
    add('myth','spare','谢米自动喂果 / 种类数',(i,v)=>time(v)+' / '+s.spare.gives[i]+' 种');
    for(const [k,title] of [['copy','复制独立采集或经验'],['away','蓄满 +8 小时离线额度'],['lift','搭档有效等阶 +1'],['polish','低两档晶洞升一级']])
      add('myth',k,title,i=>i===6?'—':'固定');
    listen(['care-kind','care-search'],()=>{
      const group=str('care-kind',''), search=$('care-search').value.trim().toLowerCase();
      const matches=all.filter(r=>(!group||group===r.group)&&(r.mons+r.title).toLowerCase().includes(search));
      $('care-count').textContent=`${matches.length} 条效果。采集类显示每件间隔，随机采果和晶洞另列概率。横向滚动可看完整等阶。`;
      table('care-table',['辅助宝可梦','效果','锁定',...rankNames],matches.map(r=>[r.mons,r.title,r.hold?r.hold+' 小时':'可撤',...r.values]));
    });
    const tiers=['普通','少见','稀有','传说','至尊'];
    listen(['care-rank','care-mega','care-polish'],()=>{
      const n=num('care-rank'),polish=$('care-polish').checked;
      const odds=findRates(n).map((v,i)=>labels[i]+' '+v+'%').join('，');
      const calc=geo(n,$('care-mega').checked,polish);
      $('care-chance').textContent=`随机采果每 ${time(s.find.v[n])} 1 颗。${odds}。`+
        (polish&&n===6?'晶洞配置冲突，蒂安希和比克提尼不能同时搭配采集者。':
        `晶洞每 ${time(s.geode.v[n]*60)} 1 颗。${calc.map((p,i)=>tiers[i]+' '+pct(p)).join('，')}。`);
    });
    const gifts={'exp-candy-big':'大号经验糖果','rare-candy':'神奇糖果',money:'金钱',hatch:'现有培育屋蛋立即到孵化时间',levels:'每只可升级寄养对象提升等级',egg:'对战塔蛋池异色宝可梦',geode:'晶洞'};
    listen(['wish-rank','wish-forest','wish-mega'],()=>{
      const rows=wishes(num('wish-rank'),$('wish-forest').checked,$('wish-mega').checked);
      $('wish-note').textContent=`当前可抽 ${rows.length} 项。${rows.some(r=>r.key==='egg')?'异色奖励概率 '+rows.find(r=>r.key==='egg').pct+'%。':'异色奖励从 Ⅳ 阶开放。'}概率按实际权重展示，显示值有舍入。`;
      table('wish-table',['奖励','数量 / 效果','概率'],rows.map(r=>[gifts[r.key]||name(r.key),
        r.key==='geode'?tiers[r.n]+' × 1':r.key==='hatch'?'全部':r.key==='levels'?'最多 '+r.n+' 级':fmt(r.n),fixed(r.pct,3)+'%']));
    });
  }
  return {sourceOdds,routes,shinyRate,forecast,findRates,geo,wishes,juice,slots,init};
})();
