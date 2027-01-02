'use strict';
// 纯计算回归。额外的本体选招对照见 build-story.js --check。
const {PC_STORY_DATA:d,PCStory:api,PC_WEIGHT_DATA:wd}=site;
const before=JSON.stringify([...storage]);
const original=JSON.stringify(d);
const {regions:r}=d;
const types=id=>site.PCApp.pokemonById.get(id).slots.map(s=>typeKeys.get(s));
const attack=(id,lv,foe,elv=lv)=>api.bestAttackVsTypes(id,lv,types(foe),foe,elv);
assert.equal(d.version,'0.6.41');
for (const [key,id,mult] of [
  ['electric',130,4],['ground',587,0],['electric',537,0],['ice',445,4],
  ['grass',697,1],['water',697,1],['electric',697,.5],['flying',346,1],
  ['ice',643,1],['ice',644,2]
]) assert.equal(types(id).reduce((n,t)=>n*(wd.chart[key]?.[t]??1),1),mult);
assert.equal(Object.values(r).flatMap(reg=>reg.pool).length,88);
assert.ok(Object.values(r).every(reg=>reg.pool.every(m=>m.note&&!m.note.includes('必遇'))));
assert.equal(Object.keys(d.learnMoves).length,880);
assert.equal(attack(130,43,230,44).bestMove.mv,'crunch');
assert.equal(attack(130,43,230,44).bestMult,1);
assert.equal(attack(130,44,230).bestMove.mv,'dragon-tail');
assert.equal(attack(130,44,230).bestMult,2);
assert.equal(attack(51,38,103,35).bestMove.mv,'astonish');
assert.equal(attack(129,14,25).bestMult,null);
assert.equal(attack(129,15,92).bestMult,0);
assert.equal(attack(129,15,92).bestMove,null);
assert.equal(attack(129,15,74).bestMult,.5);
assert.equal(api.getCardMoveSummary(999999,30).moves.length,0);
assert.ok(api.getCardMoveSummary(999999,30).missing);
assert.equal(api.getCardMoveSummary(129,25).moves.find(m=>m.mv==='flail').power,20);
assert.equal(r.sinnoh.chapters[1].gauntlet.maxStreak,29);
assert.equal(r.hoenn.chapters[8].gauntlet.maxStreak,18);
assert.equal(r.hoenn.chapters[8].gauntlet.lowTideStreak,22);
assert.equal(r.unova.chapters[17].gauntlet.maxStreak,9);
assert.equal(r.johto.chapters[6].cap,62);
assert.equal(r.johto.chapters[6].boss.team[0].join(),'130,58');
assert.equal(r.kalos.chapters[2].boss.team[0].join(),'73031,27');
assert.equal(r.kalos.chapters[11].extraBoss.team[0].join(),'72481,72');
assert.equal(r.kalos.chapters[9].boss.power,1.15);
assert.equal(r.kalos.chapters[1].boss.power,1.4);
assert.equal(r.kanto.chapters[0].boss.team.map(x=>x.join()).join('/'),'74,14/95,15');
assert.equal(api.resolveStageAtCap(26,20,1,{...r.kanto,freeItemsOnly:true}).currentId,25);
assert.equal(api.resolveStageAtCap(199,18,1,{...r.johto,freeItemsOnly:true}).currentId,79);
assert.equal(api.resolveStageAtCap(199,24,2,{...r.johto,freeItemsOnly:true}).currentId,199);
assert.equal(api.resolveStageAtCap(130,19,2,r.kanto).currentId,129);
assert.equal(api.resolveStageAtCap(130,20,2,r.kanto).currentId,130);
assert.equal(api.resolveStageAtCap(448,47,7,{...r.sinnoh,freeItemsOnly:true}).currentId,447);
assert.equal(api.resolveStageAtCap(448,42,6,{...r.kalos,freeItemsOnly:true}).currentId,448);
let paths=0,chapters=0,slots=0;
const leagues=Object.values(r).flatMap(reg=>reg.chapters.filter(ch=>ch.gauntlet.leagueTeams));
assert.equal(leagues.length,31);
assert.ok(leagues.every(ch=>ch.gauntlet.leagueTeams.length===4));
for(const reg of Object.values(r)) for(const start of reg.starters)
  for(const fossil of reg.fossilChoice?.options || [{}])
  for(const second of reg.secondStarters?.choices || [{}])
  for(const budget of [true,false]) for(const freeItemsOnly of [true,false])
  for(const night of reg.key==='unova'?[true,false]:[false]){
    const route=api.buildProgressionTimeline(reg.key,start.baseId,fossil.key,second.baseId,budget,{night,freeItemsOnly});
    paths++;
    if(reg.key==='unova'){
      const [monkey,foe]=({495:[515,513],498:[511,515],501:[513,511]})[start.baseId];
      assert.equal(route[0].team.find(m=>m.kind==='gift').stage.currentId,monkey);
      assert.equal(route[0].boss.team[1][0],foe);
      assert.equal(route[9].boss.leader,night?'艾莉丝':'夏卡');
      assert.equal(route[15].boss.team.at(-1)[0],night?644:643);
    }
    if(reg.key==='kalos'){
      assert.equal(route[1].boss.team.at(-1)[0],second.baseId+1);
      assert.equal(route[11].boss.team.at(-1)[0],({650:655,653:658,656:652})[start.baseId]);
      assert.equal(route[0].ch.gauntlet.subBosses[0].team[0][0],({650:656,653:650,656:653})[start.baseId]);
    }
    for(const {ch,team,boss} of route){
      chapters++;
      assert.ok(team.length>0&&team.length<=6);
      assert.equal(new Set(team.map(m=>d.evoChains[m.finalId]?.[0].id||m.finalId)).size,team.length);
      assert.ok(team.some(m=>m.finalId===start.finalId));
      if(second.baseId) assert.equal(team.some(m=>m.finalId===second.finalId),ch.ch>=reg.secondStarters.ch);
      if(fossil.key) assert.equal(team.some(m=>m.finalId===fossil.finalId),ch.ch>=reg.fossilChoice.reviveCh);
      for(const m of team){
        assert.ok(m.joinCh<=ch.ch);
        if(!m.locked){
          assert.ok(m.acq.firstCh<=ch.ch);
          if(budget) assert.ok(!m.acq.isRare&&!(m.acq.maxItemPrice>=50));
          if(m.acq.isRare) assert.ok(m.subs.length);
        }
        for(const sub of m.subs){
          assert.ok(sub.acq.firstCh<=ch.ch&&!sub.acq.isRare&&!(sub.acq.maxItemPrice>=50));
          assert.ok(!team.some(x=>x.finalId===sub.finalId));
        }
      }
      for(const foe of [boss,ch.extraBoss].filter(Boolean)){
        const match=api.analyzeBossMatchup(team,foe,ch.cap,ch.gauntlet);
        slots+=match.totalEnemies;
        assert.equal(match.targets.length,foe.team.length);
        assert.equal(match.coveredCount,match.targets.filter(x=>x.pick?.move.mult>=2).length);
        for(const target of match.targets)for(const x of target.options){
          const id=x.member.stage.currentId;
          for(const [move,user,level,enemy] of [[x.move,id,ch.cap,target.eid],[x.back,target.eid,target.level,id]]){
            if(!move)continue;
            assert.ok(move.lv<=level);
            const raw=d.learnMoves[user][move.order];
            assert.equal(raw[4],move.mv);
            assert.equal(move.power,raw[6]);
            assert.equal(move.mult,types(enemy).reduce((n,t)=>n*(wd.chart[move.type]?.[t]??1),1));
          }
        }
      }
    }
  }
assert.equal(paths,204);
assert.equal(JSON.stringify(d),original);
assert.equal(JSON.stringify([...storage]),before);
console.log('P1 story OK:',paths,'routes,',chapters,'chapter snapshots,',slots,'boss slots, moves, branches and storage');
