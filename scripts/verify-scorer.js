'use strict';

// verify.js 提供隔离的站点 VM 与一份已导入的模拟电脑。
const { PCScoring: score, PCBox: box, PCDaily: daily, PCApp: app, PC_WEIGHT_DATA: data } = site;
const env = score.ensureCompiledEnv(data, typeKeys);
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' != ' + expected);

// v0.6.41 ELITE_ADJ，世界首领 493 系列另有规则。校验 ID 集合，防止等数量替换。
const ids = [144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386,
  480,481,482,483,484,485,486,487,488,491,492,494,638,639,640,641,642,643,644,645,646,647,648,
  649,716,717,718,719,720,721,38601,38602,38603,48701,49201,64101,64201,64501,64601,64602,
  64801,72001,71501,71502,73801,73811,73821,73831,73841,77191].sort((a,b) => a - b);
for (const pool of [env.bosses, env.chromaBosses]) {
  assert.deepEqual(Array.from(pool, b => b.id).sort((a,b) => a - b), ids);
  assert.equal(pool.find(b => b.id === 38603).burstMove.power, 140);
}
const normal = env.bosses.find(b => b.id === 481);
const shiny = env.chromaBosses.find(b => b.id === 481);
near(normal.hpMult, 2.7 * 0.745);
near(normal.powerMult, 4.402);
near(shiny.powerMult, 4.402 * 0.795);
near(shiny.hpMult, 2.7 * .745 * .843);
near(normal.stats.hp, 270 * 1.15 ** 5 * 2.5 * normal.hpMult);
near(shiny.stats.atk / normal.stats.atk, 1.15);
near(shiny.stats.hp / normal.stats.hp, 1.15 * shiny.hpMult / normal.hpMult);
assert.equal(new Set(env.towerFoes.map(f => f.id)).size, 332);
assert.deepEqual(env.towerFoes.map(f => f.id), env.shinyTowerFoes.map(f => f.id));
const run = (activity, id) => score.scorePokemon(activity, score.defaultWeights[activity],
  app.pokemonById.get(id), data, typeKeys).engineMeta;
const before = run('boss', 382);
assert.equal(before.bossMode, 'elite');
assert.equal(run('tower', 382).shinySlots, 3);
const bands = [0,1,2,3].map(tower => {
  score.setScenario({ boss: 'chroma', tower });
  const m = run('tower', 382);
  assert.equal(m.shinySlots, tower);
  assert.equal(m.foeCount, 332);
  return m;
});
assert.notEqual(bands[0].allWear, bands[3].allWear);
for (const k of [1,2]) {
  for (const stat of ['allWear', 'ohkoPct']) {
    near(bands[k][stat], ((3-k)*bands[0][stat] + k*bands[3][stat]) / 3);
  }
}
assert.notEqual(run('boss', 382).score, before.score);
assert.throws(() => score.setScenario({ boss: 'elite', tower: 4 }));
score.setScenario(score.defaultScenario);
assert.equal(run('boss', 382).score, before.score);

const power = score.movePower;
assert.equal(power('water-spout', 150, 0.5, 1), 75);
assert.equal(power('eruption', 150, 0, 1), 1);
assert.equal(power('crush-grip', 120, 1, 0.25), 30);
for (const [bucket, p] of [[1,200],[2,150],[4,150],[5,100],[9,100],[10,80],[16,80],[17,40],[32,40],[33,20],[48,20]]) {
  for (const slug of ['flail','reversal']) assert.equal(power(slug, 40, bucket/48, 1), p);
}
assert.equal(power('brine', 65, 1, 0.5), 130);
assert.equal(power('brine', 65, 1, 0.501), 65);
for (const code of [1,2,3,4,5]) {
  assert.equal(power('hex', 65, 1, 1, 0, code), 130);
  assert.equal(power('venoshock', 65, 1, 1, 0, code), code === 2 ? 130 : 65);
  assert.equal(power('facade', 70, 1, 1, code), code === 3 || code === 5 ? 70 : 140);
}
for (const [slug, code] of [['wake-up-slap',5],['smelling-salts',4]]) {
  const moves = score.getCompactMoves([['fighting',1,80,100,'','other'],['fighting',1,70,100,'',slug]],6,-1);
  const stats = {atk:100,def:100};
  const pick = st => score.pickTurnMove(stats,moves,stats,0,-1,env.flatChart,1,1,0,st);
  assert.equal(pick(0).slug,'other');
  assert.equal(pick(code).slug,slug);
  assert.equal(score.turnPower(pick(code),1,1,0,code),140);
  assert.ok(score.clearsStatus(pick(code),code));
  assert.ok(!score.clearsStatus(pick(code),1));
}

const pika = app.pokemonById.get(25);
const lv5 = box.getUnitMoves(pika, {level:5,ban:['thunder-shock']});
assert.equal(lv5.length,1);
assert.equal(lv5[0].slug,'thunder-shock');
assert.equal(score.usableMoves([['normal',1,80,100,'','test',10]],5,[]).length,0);
const evaluate = ban => box.evaluatePokemonForUnderground(pika,0,false,{level:20,ban});
// 低等级对位可能全部达到战损上限，应直接检查送入评分器的候选池。
const original = score.weightedScore;
let passedMoves;
score.weightedScore = (...args) => {
  passedMoves = args[3][4].map(m => m[5]).join(',');
  return original(...args);
};
const restricted = evaluate(['quick-attack','double-kick']);
assert.equal(passedMoves,'thunder-shock');
evaluate([]);
assert.equal(passedMoves,'thunder-shock,quick-attack,double-kick');
score.weightedScore = original;
assert.equal(restricted.moves.length,1);
const strong = app.pokemonById.get(382);
const unbanned = box.evaluatePokemonForUnderground(strong,5,false,{level:100,ban:[]});
const onlyFirst = data.profiles[382][4].slice(1).map(m => m[5]);
assert.notEqual(unbanned.avgPower,box.evaluatePokemonForUnderground(strong,5,false,{level:100,ban:onlyFirst}).avgPower);
const snapshot = () => JSON.stringify(box.getAllOwnedUnits(true).map(u=>[u.unitKey,u.realStats]));
const unitsBefore = snapshot();
const oldGetter = app.getUndergroundWeights;
const cached = box.evaluatePokemonForUnderground(pika,3,false);
app.getUndergroundWeights = () => [3,4,0.25,2,1,2];
assert.notEqual(box.evaluatePokemonForUnderground(pika,3,false).avgPower,cached.avgPower);
box.refreshOnWeightChange();
assert.equal(snapshot(),unitsBefore);
const candy = daily.computeCandyTeam('normal',721,false,8);
assert.equal(candy.sim.avg,candyRes.sim.avg);
assert.deepEqual(candy.picks.map(p=>p.unit.unitKey),candyRes.picks.map(p=>p.unit.unitKey));
const bloc = daily.computeBlocBossTeam(143,'atk',false,6);
assert.equal(bloc.sim.avgDmg,blocRes.sim.avgDmg);
app.getUndergroundWeights = oldGetter;
box.refreshOnWeightChange();
near(box.evaluatePokemonForUnderground(pika,3,false).avgPower,cached.avgPower);
console.log('P1 scorer OK: elite/chroma, tower bands, conditional moves, level/bans, cache reset and daily isolation');
