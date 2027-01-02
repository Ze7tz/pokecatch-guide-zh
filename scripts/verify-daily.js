'use strict';
// 由 verify.js 在隔离虚拟机执行。只用合成的 pc-box-1 数据，不读写真实浏览器存档。
const { PCBox: box, PCDaily: daily, PCScoring: scoring, PCApp: app, PC_ENGINE_DATA: engine } = site;
const before = JSON.stringify([...storage]);
const env = scoring.ensureCompiledEnv(site.PC_WEIGHT_DATA, typeKeys);
const mon = (id, level = 100, rank = 0, ban = [], shiny = false) =>
  box.evaluatePokemonForUnderground(app.pokemonById.get(id), rank, shiny, { level, ban });
const day = '2026-12-31';
const types = 'bug dark dragon electric fairy fighting fire flying ghost grass ground ice normal poison psychic rock steel water'.split(' ');
// v0.6.401 CandyRun.ne，按地区限制进化目标，候选不足 6 时放宽。
for (const [limit, counts] of [
  [386, [20,12,10,10,8,11,12,29,6,18,17,9,33,19,21,17,8,39]],
  [493, [24,15,6,13,8,15,13,34,10,24,21,12,39,22,23,19,13,44]],
  [649, [32,22,9,18,9,21,19,42,14,33,26,15,47,25,29,23,19,52]],
  [721, [33,25,13,20,16,24,22,46,17,37,27,17,51,26,32,27,21,55]],
]) {
  types.forEach((type, i) => {
    const pool = daily.getCandyPool(type, limit);
    assert.equal(new Set(pool.map(m => m.id)).size, counts[i], type + limit);
    assert.ok(pool.every((m,j) => m.id <= limit && m.types.includes(type) && (!j || m.id > pool[j-1].id)));
  });
}
const dragon = daily.getCandyPool('dragon', 386);
const normal = daily.getCandyPool('normal', 721);
const ids = arr => Array.from(arr, m => m.id);
assert.deepEqual(ids(dragon), [147,148,149,230,329,330,334,371,372,373]);
assert.deepEqual(ids(daily.candyOpponents(dragon, day, 1)), [334,329,372,371,373,372]);
assert.deepEqual(ids(daily.candyOpponents(normal, day, 81)), [335,132,573,351,521,18]);
assert.equal(daily.candyOpponents(normal, day, 60).length, 0);
const floor = daily.candyFloor;
assert.deepEqual([1,55,56,81].map(f => floor(f).level), [80,99,100,100]);
assert.deepEqual([59,60,64,65,79,80,81].map(f => floor(f).rank), [0,1,1,2,4,5,5]);
assert.equal(floor(81).mult, 1.15 ** 5 * 1.04);
assert.deepEqual([5,10,20,30,40,50,60,70,80,90].map(f => floor(f).rare), [0,5,5,5,0,5,0,5,0,5]);
assert.equal(candyRes.sim.startFloor, 1);
const candyTeam = candyRes.picks.map(p => p.unit);
assert.ok(box.isValidTeam(candyTeam, env));
const sends = candyRes.sim.sends.reduce((a,b) => a+b, 0);
candyRes.picks.forEach((p,i) => assert.equal(p.sharePct, Math.round(candyRes.sim.sends[i]*100/sends)));
const tiny = daily.simulateCandyFloors([mon(129,1)], 'dragon', dragon, env, 1, day);
assert.equal(tiny.avg, 0);
assert.equal(tiny.avgRare, 0);
assert.equal(tiny.sends[0], 1);
assert.throws(() => daily.simulateCandyFloors([...candyTeam,mon(25)], 'normal', normal, env, 1), /6|人数/);
assert.equal(daily.simulateCandyFloors([], 'normal', normal, env, 1), null);
const owned = box.getAllOwnedUnits(true);
const roster = [250,382,383,462,483,643,644,716,717,71811].map(id => owned.find(u => u.id === id));
assert.ok(box.isValidTeam(roster, env, true));
const fixed = daily.simulateCandyFloors(roster.slice(0,6), 'dragon', dragon, env, 4, day);
// 仅锁定站内战斗回放。线上战斗的随机数不随敌人排列一起导出。
assert.deepEqual([fixed.day,fixed.avg,fixed.med,fixed.avgRare], [day,82.75,83,25]);
assert.deepEqual(Array.from(fixed.sends), [9,137,535,350,592,12]);
const actions = daily.candyActions(env, () => 0);
const actor = { face: mon(25), hp: 100, status: 0 };
const target = { face: roster[0], hp: 1, status: 0 };
assert.equal(actions.choose(actor,target,null,true).slug, 'thunder-shock');
target.hp = target.face.realStats.hp;
assert.equal(actions.choose({ ...actor, face: mon(1) },target,null,true).code, 5);
assert.equal(actions.choose({ ...actor, face: mon(1,5) },target,null,true), null);
// 禁催眠粉后仍可使用毒粉。低等级和两个禁招一起检查。
assert.equal(actions.choose({ ...actor, face: mon(1,100,0,['sleep-powder']) },target,null,true).slug,'poison-powder');
assert.equal(actions.choose({ ...actor, face: mon(1,100,0,['sleep-powder','poison-powder']) },target,null,true),null);
assert.deepEqual(Array.from(actions.hits({slug:'triple-axel'})),[20,40,60]);
for (const [roll,count] of [[0,2],[0.35,3],[0.7,4],[0.85,5]]) {
  const hits = daily.candyActions(env, () => roll).hits({slug:'bullet-seed', basePower:77.5});
  assert.equal(hits.length, count);
  assert.ok(hits.every(v => v === 25));
}
assert.equal(box.isValidTeam([mon(25),mon(25,100,0,[],true)], env), true);
assert.equal(box.isValidTeam([mon(25),mon(25,100,0,[],true)], env, true), false);
assert.equal(box.isValidTeam([mon(74451),mon(74481)], env), false);
assert.equal(box.isValidTeam([mon(643),mon(64602)], env), false);
assert.equal(box.isValidTeam([mon(493),mon(49301)], env), false);

// BlocBoss.plan 固定同一能力值、学招表和种子，比较总伤、阶段下标、剩余百分比和两类奖励。
const cfg = engine.blocBoss;
const snorlax = cfg.bosses.find(b => b.id === 143);
function checkPlan(team, taste, seed, expected) {
  const s = daily.simulateBlocBoss(team, snorlax, taste, env, 1, seed);
  assert.deepEqual([s.avgDmg,s.medStep,s.medRemPct,s.avgBlocks,s.avgRb,s.avgAliveEnd], expected);
  assert.equal(s.members.reduce((n,m) => n + m.avgDmg, 0), s.avgDmg);
  assert.ok(s.members.every((m,i) => m.unit === team[i] && m.slot === i+1));
  return s;
}
const a = checkPlan(roster,'atk',12345,[766741,7,7,20,0,10]);
assert.equal(a.medStepLabel,'Rank IV');
assert.equal(a.medCleared,false);
checkPlan(roster,'spe',12345,[763225,7,9,20,0,10]);
checkPlan(roster,'all',12345,[806221,11,56,26,4,10]);
const mixed = [6,25,94,149,145,151,1,43,202,384].map((id,i) => mon(id,[100,35,99,50,70,80,7,12,85,75][i],i%5));
checkPlan(mixed,'atk',4242,[187156,3,95,5,0,6]);
checkPlan(mixed,'spe',4242,[181478,2,2,3,0,5]);
checkPlan(mixed,'all',4242,[190315,3,18,5,1,6]);
checkPlan([mon(63,7),mon(132),mon(129,12),mon(6)],'atk',4242,[48897,1,94,1,0,1]);
const half = daily.buildBlocBossAtStep(143,cfg.multiSteps[7],'all');
assert.deepEqual([half.rank,half.hp,half.def,half.spd], [1.5,32580,171,287]);
const pick = (u,t='normal') => daily.pickBlocBestMove(u,scoring.TYPE_IDX[t],-1,env.flatChart);
assert.equal(pick(mon(69)).slug, 'power-whip'); // 命中率改变排序
const pika = mon(25);
assert.equal(pick({...pika,realStats:{...pika.realStats,atk:9999}}).slug,'zap-cannon');
assert.equal(pick(mon(25,10,0,['thunder-shock'])).slug, 'quick-attack');
assert.equal(pick(mon(25,10),'ground').slug, 'quick-attack');
assert.equal(pick(mon(25,1),'ground').eff, 0.25);
assert.equal(pick(mon(132)).power,0);
const lineup = blocRes.sim.members.map(m=>m.unit);
assert.ok(box.isValidTeam(lineup,env));
const replay = daily.simulateBlocBoss(lineup,snorlax,'atk',env,6);
assert.equal(replay.avgDmg,blocRes.sim.avgDmg);
assert.equal(replay.medRemPct,blocRes.sim.medRemPct);
assert.throws(() => daily.simulateBlocBoss([...roster,mon(25)],snorlax,'atk',env,1), /人数/);
assert.equal(daily.simulateBlocBoss([],snorlax,'atk',env,1),null);
assert.equal(JSON.stringify([...storage]), before, 'Daily calculations must leave every storage value unchanged');
console.log('P1 daily OK: 72 pools, seeded floors, camps, legal teams, moves, event order, KO, rewards and storage');
