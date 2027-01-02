'use strict';

// v0.6.401 Game、Adventure、Underground、TASTES。只做计算，不接触浏览器存档。
window.PCTraining = (() => {
  const regions = [1, 1.25, 1.35];
  const bigPrice = 96000;
  const growth = (400 / 10) ** (1 / 13);
  const baseXp = level => Math.floor(0.8 * Math.pow(level, 2.4) + 10);
  const bigXp = region => Math.round(600000 * region);
  function nextXp(level, rank, region) {
    const scale = (growth ** (1 / 8)) ** Math.max(0, level - 10);
    return Math.floor(baseXp(level) * scale * 3 * region * 1.5 ** rank);
  }

  // 升阶清零，每阶独立向上取整。同阶需求单调递增，固定神奇糖果数时留给末段最省经验。
  const plans = new Map();
  function rankPlans(region) {
    if (!regions.includes(region)) throw new RangeError('地区倍率无效');
    if (plans.has(region)) return plans.get(region);
    const xp = bigXp(region);
    const stages = Array.from({length:5}, (_,i) => {
      const rank = i + 1;
      const levels = [];
      let sum = 0;
      for (let level = 5; level <= 100; level++) {
        const cost = level < 100 ? nextXp(level,rank,region) : Infinity;
        levels.push({ level, cost, big: Math.ceil(sum / xp), rare: 100 - level });
        sum += cost;
      }
      // 一颗大糖可能连升数级，仅保留实际到达的最高等级。
      return levels.filter((p,j) => levels[j+1]?.big !== p.big);
    });
    let frontier = [{big:0, rare:0, stages:[]}];
    for (const stage of stages) {
      const best = new Map();
      for (const prev of frontier) for (const part of stage) {
        const rare = prev.rare + part.rare;
        const big = prev.big + part.big;
        if ((best.get(rare)?.big ?? Infinity) > big) best.set(rare, {big, rare, stages:[...prev.stages, part]});
      }
      frontier = [...best.values()];
    }
    const thresholds = [30,20,15,10,8,6,5,4,3,2].map(thr => {
      const picks = stages.map(stage => stage.find(p => p.cost >= thr * xp));
      return { thr, stages:picks, big:picks.reduce((n,p) => n+p.big,0), rare:picks.reduce((n,p) => n+p.rare,0) };
    });
    const result = { stages, thresholds, frontier, allBig:stages.reduce((n,s) => n+s.at(-1).big,0) };
    plans.set(region,result);
    return result;
  }

  function schedule(region, bigRate, rareRate, bigStock, rareStock) {
    if (![bigRate,rareRate,bigStock,rareStock].every(n => Number.isFinite(n) && n >= 0) ||
        ![bigStock,rareStock].every(Number.isSafeInteger)) return null;
    const wait = (need, stock, rate) => need <= stock ? 0 : rate ? Math.ceil((need-stock)/rate) : Infinity;
    const time = p => Math.max(wait(p.big,bigStock,bigRate),wait(p.rare,rareStock,rareRate));
    const {frontier,thresholds} = rankPlans(region);
    let best = null;
    for (const p of frontier) {
      const periods = time(p);
      if (Number.isFinite(periods) && (!best || periods < best.periods || (periods === best.periods && p.rare < best.rare)))
        best = {...p,periods};
    }
    return { best, rows:thresholds.map(p => ({...p,periods:time(p)})) };
  }

  function purchase(money,region) {
    const count = Math.floor(money / bigPrice);
    return { count, left:money - count * bigPrice, xp:count * bigXp(region), longRun:money / bigPrice * bigXp(region) };
  }

  // 通关后重刷，普通训练家取对方最高等级。联盟首领额外乘 1.25。
  function payout(kind, basis, behind, buff = 1) {
    const scale = [1,0.75,0.6,0.5][Math.min(3,behind)];
    const value = kind === 'gym' || kind === 'elite' ? basis * (kind === 'elite' ? 1.25 : 1) * 0.1
      : kind === 'wild' ? 0 : 30 * basis * (kind === 'league' ? 0.5 : 1);
    return Math.round(value * scale * 0.9 * buff);
  }

  function battleXp(level, base, kind, active, buddy, buff = 1) {
    const low = level < 10 ? 1 + 2 * Math.min(1,(10-level)/8) : 1;
    const xp = low * baseXp(level) / 15 * Math.sqrt((base || 60)/60) * (kind === 'wild' ? 1 : 1.5);
    return Math.round(xp * (active ? 1.1 : 1) * (buddy ? 1.3 : 1) * buff);
  }

  // 八徽章、全部城镇掉落已开放、固定时长自动重放。章内不同城镇共享本圈触发资格。
  function townYield(seconds,towns,region) {
    if (!(seconds > 0) || !Number.isInteger(towns) || towns < 0) return null;
    const interval = seconds * Math.ceil(120/seconds);
    const events = towns * 3600 / interval;
    const rolls = events * 0.7 * (35/91) * 2;
    const xp = rolls * (0.6*bigXp(region) + 0.3*Math.round(150000*region) + 0.1*Math.round(9000*region));
    return {interval, events, big:rolls*0.6, xp};
  }

  // 原始计数的一行 = 同一队伍、同一模式的一次 8 小时基准。
  // 先合并实耗再折算每小时。战斗经验与掉落经验相加，保留未舍入值用于排序。
  const rates = new WeakMap();
  function loopRate(row,offline,team=0) {
    const index = team * 2 + Number(offline);
    if (!rates.has(row)) rates.set(row,[]);
    const cached = rates.get(row);
    if (cached[index]) return cached[index];
    const data = window.PC_FARM_DATA;
    const samples = row.runs.slice(index*data.periods,(index+1)*data.periods);
    const counts = Object.fromEntries(data.fields.map((key,i) => [key,samples.reduce((n,r) => n+r[i],0)]));
    const hours = counts.elapsed / 3600000;
    const candy = k => 810*k.s + 12150*k.m + 202500*k.xl + 810000*k.big;
    const perRun = samples.map(sample=>{
      const k = Object.fromEntries(data.fields.map((key,i)=>[key,sample[i]]));
      return (k.battle + candy(k))*3600000/k.elapsed;
    });
    const drops = candy(counts)/hours;
    return cached[index] = Object.freeze({
      money: counts.coins/hours, battle: counts.battle/hours, drops,
      total: (counts.battle+candy(counts))/hours, hours,
      low:Math.min(...perRun), high:Math.max(...perRun),
      big:counts.big/hours, attempts:counts.loops/hours, defeats:counts.defeats/hours,
      captures:counts.cap/hours, ko:counts.ko/hours,
      counts:Object.freeze(counts)
    });
  }

  function farmRows(offline,team,region) {
    const loops = window.PC_FARM_DATA.loops;
    const byId = new Map();
    for (const r of Object.values(window.PC_STORY_DATA.regions)) {
      for (const c of r.chapters) byId.set(c.ci,{r,c});
    }
    return loops.map(row=>{
      const {r,c}=byId.get(row.ch);
      const name = c.league ? r.zh+'联盟' : c.name.split(' · ')[0];
      const selected = loopRate(row,offline,team);
      const extra = purchase(selected.money,region).longRun;
      return {ch:row.ch, area:r.zh, key:r.key, name, label:c.league ? name : r.zh+' · '+name,
        ...selected, extra, bought:selected.total+extra,
        full:loopRate(row,offline,2), dialga:loopRate(row,offline,0), kyurem:loopRate(row,offline,1)};
    });
  }

  const keys = ['atk','def','spa','spd','spe'];
  const cfg = window.PC_ENGINE_DATA.tastes;
  function bonus(points) {
    const u = Math.min(cfg.max,Math.max(0,Number(points) || 0))/cfg.max;
    return cfg.cap * ((1-cfg.lin)*(1-(1-u)**2)+cfg.lin*u);
  }
  function pointsFor(value) {
    let lo = 0, hi = cfg.max;
    for (let i=0; i<50; i++) {
      const mid = (lo+hi)/2;
      if (bonus(mid) < value) lo=mid;
      else hi=mid;
    }
    return (lo+hi)/2;
  }
  function multiplier(meta,key) {
    if (!meta || !keys.includes(key)) return 1;
    return 1 + bonus(meta.up?.[key]) - (meta.h === key ? cfg.dis0 : 0);
  }
  const roundPoints = n => Math.round(n * 1e6) / 1e6;
  const initialPoints = roundPoints(pointsFor(0.1));
  function likes(meta) {
    return keys.filter(k => meta?.up?.[k]>0).sort((a,b) => meta.up[b]-meta.up[a]);
  }
  function feed(meta,key) {
    if (!keys.includes(meta?.h)) return {no:'none'};
    if (!keys.includes(key)) return {no:'bad'};
    if (key === meta.h) return {no:'hate'};
    const up = {...meta.up}, sw = {...meta.sw};
    const order = likes(meta);
    let reset = null;
    if (!up[key] && order.length >= 2) {
      reset = order.pop();
      delete up[reset];
      delete sw[reset];
    }
    const other = order.find(k => k !== key);
    if (other) {
      const progress = sw[other] || {e0:bonus(up[other]),n:Math.max(1,Math.ceil(up[other]-1e-9)),i:0};
      const i = progress.i+1;
      if (i >= progress.n) {
        delete up[other];
        delete sw[other];
      } else {
        sw[other] = {...progress,i};
        up[other] = pointsFor(progress.e0 * (1-i/progress.n)**2);
      }
      const remaining = cfg.cap - bonus(up[other]);
      up[key] = Math.min((up[key]||0)+1,pointsFor(Math.max(0,remaining)));
    } else {
      if (up[key] >= cfg.max-1e-9) return {no:'max'};
      up[key] = Math.min(cfg.max,(up[key]||0)+1);
    }
    delete sw[key];
    for (const k of keys) {
      if (up[k] > 1e-9) up[k] = roundPoints(up[k]);
      else delete up[k];
    }
    return {t:{h:meta.h,up,sw,n:(meta.n||0)+1},reset};
  }

  return {regions,bigPrice,bigXp,nextXp,rankPlans,schedule,purchase,payout,battleXp,townYield,loopRate,farmRows,
    keys,bonus,multiplier,initialPoints,likes,feed};
})();
