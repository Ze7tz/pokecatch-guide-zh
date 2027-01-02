'use strict';

// 地区开荒。按 v0.6.41 主线分支、章节上限和已学攻击招式规划队伍。
(function () {
  const app = window.PCApp;
  const scoring = window.PCScoring;
  const storyData = window.PC_STORY_DATA;
  const weightData = window.PC_WEIGHT_DATA;
  if (!app || !scoring || !storyData || !weightData) return;

  const $ = (id) => document.getElementById(id);
  const {
    TYPES, typeById, typeByKey, pokemonById,
    createSprite, openProfile, showToast,
  } = app;

  const STORAGE_KEY = 'pokecatch-zh-story-v1';
  const REGION_ORDER = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos'];
  const CHART = weightData.chart || {};
  const LEARN_MOVES = storyData.learnMoves || {};
  const MOVE_ZH = window.PC_MOVE_ZH || {};

  // ==================== 状态与持久化 ====================
  // 试算开关刷新复位，不改变 v1 存档。
  const preview = { night: false, freeItemsOnly: false };
  const state = {
    region: 'kanto',
    starterByRegion: {
      kanto: 1, johto: 152, hoenn: 252, sinnoh: 387, unova: 495, kalos: 650,
    },
    fossilOverrideByRegion: {},
    kalosSecond: 1,
    chapterByRegion: {
      kanto: 1, johto: 1, hoenn: 1, sinnoh: 1, unova: 1, kalos: 1,
    },
    budgetOnly: false,
    viewMode: 'chapter',
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (REGION_ORDER.includes(p.region)) state.region = p.region;
      if (p.starterByRegion && typeof p.starterByRegion === 'object') {
        for (const rk of REGION_ORDER) {
          const val = Number(p.starterByRegion[rk]);
          if (storyData.regions[rk]?.starters.some((s) => s.baseId === val)) {
            state.starterByRegion[rk] = val;
          }
        }
      }
      if (p.fossilOverrideByRegion && typeof p.fossilOverrideByRegion === 'object') {
        state.fossilOverrideByRegion = { ...p.fossilOverrideByRegion };
      }
      if ([1, 4, 7].includes(Number(p.kalosSecond))) state.kalosSecond = Number(p.kalosSecond);
      if (p.chapterByRegion && typeof p.chapterByRegion === 'object') {
        for (const rk of REGION_ORDER) {
          const maxCh = storyData.regions[rk]?.chapters?.length || 1;
          const v = Number(p.chapterByRegion[rk]);
          if (Number.isInteger(v) && v >= 1 && v <= maxCh) state.chapterByRegion[rk] = v;
        }
      }
      if (typeof p.budgetOnly === 'boolean') state.budgetOnly = p.budgetOnly;
      if (p.viewMode === 'chapter' || p.viewMode === 'roadmap') state.viewMode = p.viewMode;
    } catch {}
  }

  function saveState(patch) {
    const next = { ...state, ...patch };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      showToast('地区开荒设置未保存，请检查浏览器存储空间和权限');
      return false;
    }
    Object.assign(state, next);
    return true;
  }

  function saveChapter(chapter, openChapter = false) {
    return saveState({
      chapterByRegion: { ...state.chapterByRegion, [state.region]: chapter },
      viewMode: openChapter ? 'chapter' : state.viewMode,
    });
  }

  // ==================== 属性克制与真实分等级招式查询 ====================
  function typeMult(atkKey, defTypeKeys) {
    const row = CHART[atkKey] || {};
    let m = 1;
    for (const dk of defTypeKeys) m *= (row[dk] ?? 1);
    return m;
  }

  function getPokeTypeKeys(id) {
    const p = pokemonById.get(id);
    if (!p) return [];
    return p.slots.map((sid) => typeById.get(sid)?.key).filter(Boolean);
  }

  // Game.attacksOf → Adventure.Qn。满血、无异常、常规天气，保留同属性物理与特殊招式。
  const moveCache = new Map(), hitCache = new Map();
  function movesAt(id, cap) {
    const key = id + '/' + cap;
    if (moveCache.has(key)) return moveCache.get(key);
    const list = (LEARN_MOVES[id] || []).filter(r => r[0] <= cap)
      .map(([lv, type, base, cat, mv, acc, power, order]) => ({ lv, type, base, cat, mv, acc, power, order }));
    moveCache.set(key, list);
    return list;
  }

  function getMoveOffenseTypesAtCap(id, cap, minPower = 40) {
    return [...new Set(movesAt(id, cap).filter(m => m.power >= minPower).map(m => m.type))];
  }

  const statAt = (base, level) => Math.floor(2 * base * level / 100) + 5;
  function attacks(id, level, defTypes, target, targetLevel, ownBonus = 1, targetBonus = 1) {
    const own = pokemonById.get(id);
    if (!own) return [];
    const myTypes = getPokeTypeKeys(id);
    return movesAt(id, level).map(m => {
      const physical = m.cat === 'p';
      const offense = Math.floor(statAt(own.stats[physical ? 1 : 3], level) * ownBonus);
      const defense = Math.floor(statAt(target?.stats?.[physical ? 2 : 4] ?? 80, targetLevel) * targetBonus);
      const mult = typeMult(m.type, defTypes);
      const stab = myTypes.includes(m.type) ? 1.5 : 1;
      const factor = (2 * level / 5 + 2) / 50;
      const value = (factor * m.power * offense / defense + 2) * (m.acc / 100) * stab * mult;
      return { ...m, mult, value, score: value / factor };
    }).sort((a,b) => b.value - a.value || a.order - b.order || a.mv.localeCompare(b.mv));
  }

  function bestAttackVsTypes(id, cap, defTypes, targetId, targetLevel = cap, ownBonus = 1, targetBonus = 1) {
    const key = [id, cap, targetId, defTypes.join(','), targetLevel, ownBonus, targetBonus].join('/');
    if (hitCache.has(key)) return hitCache.get(key);
    const move = attacks(id, cap, defTypes, pokemonById.get(targetId), targetLevel, ownBonus, targetBonus)[0];
    // 全免疫与没有可用招式分开处理，不将挣扎计作属性克制。
    const result = { bestScore: move?.score ?? 0, bestMult: move?.mult ?? null,
      bestMove: move?.value > 0 ? move : null, known: !!move };
    if (hitCache.size >= 40000) hitCache.clear();
    hitCache.set(key, result);
    return result;
  }

  function getCardMoveSummary(id, cap) {
    const all = attacks(id, cap, [], null, cap);
    const missingStab = [];
    for (const type of getPokeTypeKeys(id)) {
      if (all.some(m => m.type === type && m.power >= 40)) continue;
      const next = (LEARN_MOVES[id] || []).filter(r => r[0] > cap && r[1] === type && r[6] >= 40)
        .sort((a,b) => a[0] - b[0])[0];
      if (next) missingStab.push({ type, lv: next[0], mvName: MOVE_ZH[next[4]] || next[4] });
    }
    return { moves: all.slice(0,3), missingStab, missing: !LEARN_MOVES[id] };
  }

  function getRecommendedFossil(regionKey, starterBaseId) {
    const reg = storyData.regions[regionKey];
    if (!reg?.fossilChoice) return null;
    const rec = reg.fossilChoice.recommendByStarter?.[starterBaseId];
    return rec || { key: reg.fossilChoice.options[0].key, reason: '' };
  }

  function getActiveFossilKey(regionKey) {
    const reg = storyData.regions[regionKey];
    if (!reg?.fossilChoice) return null;
    const ov = state.fossilOverrideByRegion[regionKey];
    if (ov && reg.fossilChoice.options.some((o) => o.key === ov)) return ov;
    return getRecommendedFossil(regionKey, state.starterByRegion[regionKey])?.key || reg.fossilChoice.options[0].key;
  }

  // 根据章节等级上限推算当前可达到的进化形态
  function resolveStageAtCap(finalId, cap, currentCh, reg) {
    const chain = storyData.evoChains[finalId];
    if (!chain || chain.length <= 1) {
      return { currentId: finalId, finalId, isFinal: true };
    }
    const acq = reg?.acqCatalog?.[finalId];
    const catchId = acq?.source?.catchId || chain[0].id;
    let startIdx = chain.findIndex((s) => s.id === catchId);
    if (startIdx < 0) startIdx = 0;

    let curIdx = startIdx;
    const maxGen = reg?.gen || 6;
    for (let i = startIdx + 1; i < chain.length; i++) {
      const step = chain[i];
      // 严格尊重地区世代进化锁：前几世代无法进化出后续世代才新增的跨世代进化型（如三合一磁怪→自爆磁怪需神奥第4代）
      const stepGen = pokemonById.get(step.id)?.generation || 1;
      if (stepGen > maxGen) break;
      if (step.level && cap < step.level) break;
      if (step.item) {
        const acquired = (reg?.freeItems?.[step.item]?.ch ?? Infinity) <= currentCh;
        if (!acquired && (reg?.freeItemsOnly || (reg?.key === 'unova' && currentCh === 1 && [512,514,516].includes(finalId)))) break;
      }
      if (step.party) break;
      curIdx = i;
    }
    const currentId = chain[curIdx].id;
    return {
      currentId,
      finalId,
      isFinal: currentId === finalId,
    };
  }

  function resolveEncounter(encounter, starter, second, night) {
    if (!encounter) return null;
    const choice = encounter.choice === 'starter-kanto-kalos' ? second : starter;
    return { ...encounter, ...encounter.byStarter?.[choice], ...(night ? encounter.night : null) };
  }

  function chapterFor(ch, resolve) {
    const road = ch.gauntlet;
    const subBosses = road.subBosses.map(resolve);
    const league = (road.leagueTeams || []).map((team,i) => ({ team, name: '联盟训练家 ' + (i+1) }));
    return { ...ch, boss: resolve(ch.boss), gauntlet: { ...road, subBosses: [...subBosses,...league] } };
  }

  // 评估一只宝可梦（在当前形态 & 当前等级 cap 下）对一组具体敌宠的对位分
  function scoreVsEnemyTeamAtCap(stageId, cap, enemyTeam, enemyBonus = 1) {
    if (!enemyTeam?.length) return 0;
    const myTypes = getPokeTypeKeys(stageId);
    const myPoke = pokemonById.get(stageId);
    const bstFactor = ((myPoke?.bst || 450) - 420) / 170;
    let total = 0;
    for (const [eid, elv] of enemyTeam) {
      const eTypes = getPokeTypeKeys(eid);
      const eCap = elv || cap;
      const myHit = bestAttackVsTypes(stageId, cap, eTypes, eid, eCap, 1, enemyBonus);
      const eHit = bestAttackVsTypes(eid, eCap, myTypes, stageId, cap, enemyBonus, 1);
      const worstTaken = eHit.bestMult ?? 1;
      let s = 0;
      if (myHit.bestMult >= 4 && myHit.bestScore >= 140) s += 3.4;
      else if (myHit.bestMult >= 2 && myHit.bestScore >= 90) s += 2.1;
      else if (myHit.bestMult >= 2) s += 1.2;
      else if (myHit.bestScore < 55) s -= 1.3;

      if (worstTaken >= 4) s -= 3.2;
      else if (worstTaken >= 2) s -= 1.5;
      else if (worstTaken <= 0.5 && worstTaken > 0) s += 1.1;
      else if (worstTaken === 0) s += 1.6;
      total += s;
    }
    return total / enemyTeam.length + bstFactor * 0.7;
  }

  // 评估一只宝可梦在章节道中连战（gauntlet）中的推进与抗压能力
  function scoreVsGauntletAtCap(stageId, cap, gauntlet) {
    if (!gauntlet) return 0;
    const myTypes = getPokeTypeKeys(stageId);
    const myPoke = pokemonById.get(stageId);
    const bulk = ((myPoke?.stats?.[0] || 70) + (myPoke?.stats?.[2] || 70) + (myPoke?.stats?.[4] || 70)) / 3;
    const speed = myPoke?.stats?.[5] || 70;

    let score = 0;
    let totalW = 0;
    for (const [etk, pct] of gauntlet.topTypes) {
      const w = pct / 100;
      totalW += w;
      const myHit = bestAttackVsTypes(stageId, cap, [etk]);
      const taken = typeMult(etk, myTypes);
      let s = 0;
      if (myHit.bestMult >= 2 && myHit.bestScore >= 90) s += 2.2;
      else if (myHit.bestMult >= 2) s += 1.2;
      else if (myHit.bestScore < 50) s -= 1.0;

      // 道中连战不回血：抗性与免伤极值钱，4倍弱点极致命！
      if (taken === 0) s += 1.8;
      else if (taken <= 0.25) s += 1.7;
      else if (taken <= 0.5) s += 1.3;
      else if (taken >= 4) s -= 3.6;
      else if (taken >= 2) s -= 1.6;
      score += s * w;
    }
    let res = totalW > 0 ? score / totalW : 0;

    // 综合道中小 Boss（银河队/火箭队/水舰队干部等）
    if (gauntlet.subBosses?.length) {
      let sbSum = 0;
      for (const sb of gauntlet.subBosses) {
        sbSum += scoreVsEnemyTeamAtCap(stageId, cap, sb.team);
      }
      const fixed = sbSum / gauntlet.subBosses.length;
      res = gauntlet.leagueTeams?.length || !totalW ? fixed : res * 0.65 + fixed * 0.35;
    }

    // 长连战（>=12步不回血）奖励坦度或高先手秒杀力，略微惩罚慢速脆皮玻璃炮
    if (gauntlet.maxStreak >= 12) {
      if (bulk >= 85) res += 0.45;
      else if (bulk < 68 && speed < 85) res -= 0.7;
    }
    return res;
  }

  // ==================== 核心：渐进式全地区 6 人开荒配队算法（v2 实机抗压版） ====================
  function buildProgressionTimeline(regionKey, starterBaseId, fossilKey, kalosSecondBaseId, budgetOnly, options = {}) {
    const base = storyData.regions[regionKey];
    if (!base) return [];
    const starterObj = base.starters.find(s => s.baseId === starterBaseId) || base.starters[0];
    starterBaseId = starterObj.baseId;
    if (base.secondStarters && !base.secondStarters.choices.some(x=>x.baseId===kalosSecondBaseId)) kalosSecondBaseId = 1;
    const resolve = encounter => resolveEncounter(encounter, starterBaseId, kalosSecondBaseId, options.night);
    const reg = { ...base, freeItemsOnly: options.freeItemsOnly, chapters: base.chapters.map(ch => chapterFor(ch,resolve)) };
    const fossilOpt = reg.fossilChoice?.options.find((o) => o.key === fossilKey) || null;
    const kalos2ndObj = reg.secondStarters?.choices.find((c) => c.baseId === kalosSecondBaseId) || null;

    const poolByFinal = new Map();
    for (const item of reg.pool) {
      poolByFinal.set(item.finalId, item);
    }

    const extraBudgetEntries = [];
    if (budgetOnly) {
      for (const item of reg.pool) {
        for (const sid of item.subs || []) {
          if (poolByFinal.has(sid)) continue;
          const acq = reg.acqCatalog?.[sid];
          if (!acq || !acq.source || acq.isRare || (acq.maxItemPrice || 0) >= 50) continue;
          const entry = {
            finalId: sid,
            joinCh: acq.firstCh,
            skipIfTypes: item.skipIfTypes || [],
            role: '亲民替补',
            note: `可替代${pokemonById.get(item.finalId)?.name || ''}。换人后按本章实际招式重新核对克制。`,
            subs: [],
            acq,
            isBudgetSub: true,
          };
          extraBudgetEntries.push(entry);
          poolByFinal.set(sid, entry);
        }
      }
    }

    const allCandidates = [...reg.pool, ...extraBudgetEntries];

    const starterAnchor = {
      finalId: starterObj.finalId,
      baseId: starterObj.baseId,
      joinCh: 1,
      locked: true,
      kind: 'starter',
      role: '初始伙伴（全程主力）',
      note: '保留所选初始伙伴。优先用沿途队友补足它当前的弱点与招式缺口。',
      subs: [],
      acq: reg.acqCatalog?.[starterObj.finalId] || null,
    };

    const kalos2ndAnchor = kalos2ndObj ? {
      finalId: kalos2ndObj.finalId,
      baseId: kalos2ndObj.baseId,
      megaId: kalos2ndObj.megaId,
      stoneZh: kalos2ndObj.stoneZh,
      joinCh: reg.secondStarters.ch,
      locked: true,
      kind: 'starter2',
      role: '关都伙伴',
      note: '第 2 章选关都伙伴，打败博士后领取对应超级石。小火龙的 X 石和 Y 石二选一。',
      subs: [],
      acq: reg.acqCatalog?.[kalos2ndObj.finalId] || null,
    } : null;

    const fossilAnchor = fossilOpt ? {
      finalId: fossilOpt.finalId,
      baseId: fossilOpt.baseId,
      joinCh: reg.fossilChoice.reviveCh,
      locked: true,
      kind: 'fossil',
      role: '化石伙伴（互补核心）',
      note: `第 ${reg.fossilChoice.pickupCh} 章${reg.fossilChoice.pickupPlace}选「${fossilOpt.itemZh}」，第 ${reg.fossilChoice.reviveCh} 章${reg.fossilChoice.revivePlace}复活（Lv.${reg.fossilChoice.reviveLevel}）！`,
      subs: [],
      acq: reg.acqCatalog?.[fossilOpt.finalId] || null,
    } : null;

    const gift = reg.chapters[0].gifts.find(g=>g.key==='ogoesse-monkey');
    const monkey = gift?.byStarter?.[starterBaseId]?.choices?.[0] || gift?.choices?.[0];
    const unovaMonkeyId = monkey ? monkey + 1 : null;
    const unovaMonkeyEntry = unovaMonkeyId ? {
      finalId: unovaMonkeyId,
      joinCh: 1,
      earlyOnly: 3,
      locked: false,
      kind: 'gift',
      role: '首馆对策 · 赠送的属性猴',
      note: '先在三曜市领属性猴，再练到接近上限挑战首馆。首章按未进化形态计算。',
      subs: [],
      acq: {
        firstCh: 1,
        source: { kind: 'gift', ch: 1, place: '三曜市餐厅', catchId: unovaMonkeyId - 1, level: 10, label: '第1章 三曜市餐厅 免费赠送(Lv.10)' },
        evoText: '对应属性进化石(10万，前期不进化也够打一馆)',
        isRare: false, isBudget: true, flags: [],
      },
    } : null;

    function teamTypeCounts(team) {
      const counts = new Map();
      const rawCounts = new Map();
      for (const m of team) {
        const ts = getPokeTypeKeys(m.finalId);
        if (ts[0]) {
          counts.set(ts[0], (counts.get(ts[0]) || 0) + 1);
          rawCounts.set(ts[0], (rawCounts.get(ts[0]) || 0) + 1);
        }
        if (ts[1]) {
          counts.set(ts[1], (counts.get(ts[1]) || 0) + 0.65);
          rawCounts.set(ts[1], (rawCounts.get(ts[1]) || 0) + 1);
        }
      }
      return { counts, rawCounts };
    }

    // 计算当前队伍在接下来 1–3 章最缺的「抗压+克制」危急属性（例如神奥第 8 章冰系雪原、第 6 章钢馆等）
    function collectUpcomingThreatTypes(chIndex) {
      const threats = new Map(); // typeKey -> urgency weight
      const horizon = reg.chapters.slice(chIndex, Math.min(reg.chapters.length, chIndex + 4));
      for (let k = 0; k < horizon.length; k++) {
        const hCh = horizon[k];
        if (hCh.postLeague) continue;
        const decay = k === 0 ? 1.45 : (k === 1 ? 1.15 : (k === 2 ? 0.8 : 0.55));
        const b = hCh.boss;
        if (b?.type && !b.isTrainer) {
          threats.set(b.type, (threats.get(b.type) || 0) + 1.0 * decay);
        }
        const g = hCh.gauntlet;
        if (g?.maxStreak >= 12 && g.topTypes?.length) {
          const streakMult = g.maxStreak >= 18 ? 1.6 : 1.0;
          for (const [etk, pct] of g.topTypes.slice(0, 2)) {
            if (pct >= 18) {
              threats.set(etk, (threats.get(etk) || 0) + (pct / 30) * streakMult * decay);
            }
          }
        }
      }
      return threats;
    }

    // 评估候选宝可梦在章节 chIndex 时的综合得分（兼顾当下真实等级招式、道中连战、全队联防互补与后期成长）
    function scoreCandidate(cand, team, chIndex) {
      const p = pokemonById.get(cand.finalId);
      if (!p) return -999;
      const myFinalTypes = getPokeTypeKeys(cand.finalId);
      const { counts: tCounts, rawCounts } = teamTypeCounts(team);
      const curCh = reg.chapters[chIndex];
      const curStage = resolveStageAtCap(cand.finalId, curCh.cap, curCh.ch, reg);
      const curPoke = pokemonById.get(curStage.currentId) || p;

      // 1. 成长与当下战力综合（60% 终态潜力 + 40% 当前形态真实种族值），并扣除本系招式严重滞后惩罚
      let score = ((p.bst || 480) - 440) / 16 * 0.6 + ((curPoke.bst || 400) - 360) / 16 * 0.4;
      const curBestMoves = getMoveOffenseTypesAtCap(curStage.currentId, curCh.cap);
      const curTypes = getPokeTypeKeys(curStage.currentId);
      for (const tk of curTypes) {
        const ready = curBestMoves.includes(tk);
        if (!ready) score -= 1.35; // 本系招式当前等级尚未解锁（如清洗洛托姆Lv.70水炮、土台龟Lv.65地震）
      }

      // 2. 属性互补分（严厉惩罚主属性重复与 3 只同属性扎堆！）
      let dupPenalty = 0;
      let newTypes = 0;
      for (let ti = 0; ti < myFinalTypes.length; ti++) {
        const tk = myFinalTypes[ti];
        const cnt = tCounts.get(tk) || 0;
        const raw = rawCounts.get(tk) || 0;
        const isPrimary = ti === 0;
        if (raw >= 2) dupPenalty += 9.5; // 严禁第 3 只同属性（如三地面）
        else if (cnt >= 1.5) dupPenalty += isPrimary ? 7.5 : 4.5;
        else if (cnt >= 1) dupPenalty += isPrimary ? 5.0 : 2.8;
        else if (cnt > 0) dupPenalty += isPrimary ? 2.4 : 1.1;
        else newTypes += 1;
      }
      score += newTypes * 2.1 - dupPenalty;

      // 3. 面对当前章 + 接下来 3 章的「真实等级招式 Boss 对位 + 道中连战抗压」
      const lookAhead = reg.chapters.slice(chIndex, Math.min(reg.chapters.length, chIndex + 4));
      let combatSum = 0, combatW = 0;
      for (let k = 0; k < lookAhead.length; k++) {
        const hCh = lookAhead[k];
        if (hCh.postLeague) continue;
        const w = k === 0 ? 1.65 : (k === 1 ? 1.25 : (k === 2 ? 0.9 : 0.6));
        const stg = resolveStageAtCap(cand.finalId, hCh.cap, hCh.ch, reg);
        const b = hCh.boss;
        let chScore = 0, parts = 0;
        if (b?.team?.length) {
          chScore += scoreVsEnemyTeamAtCap(stg.currentId, hCh.cap, b.team, b.shiny ? 1.1 : 1);
          parts += 1.0;
        }
        if (hCh.extraBoss) {
          chScore += scoreVsEnemyTeamAtCap(stg.currentId, hCh.cap, hCh.extraBoss.team);
          parts++;
        }
        if (hCh.gauntlet && (hCh.gauntlet.maxStreak >= 8 || hCh.gauntlet.subBosses.length)) {
          const gWeight = hCh.gauntlet.maxStreak >= 18 ? 1.35 : (hCh.gauntlet.maxStreak >= 12 ? 0.95 : 0.55);
          chScore += scoreVsGauntletAtCap(stg.currentId, hCh.cap, hCh.gauntlet) * gWeight;
          parts += gWeight;
        }
        if (parts > 0) {
          combatSum += (chScore / parts) * w;
          combatW += w;
        }
      }
      if (combatW > 0) score += (combatSum / combatW) * 2.6;

      // 4. 全队联防与弱点漏洞补强（专门解决「全队没人抗冰/打冰，还继续堆弱冰」的致命问题！）
      const threats = collectUpcomingThreatTypes(chIndex);
      const nextCh = reg.chapters[Math.min(reg.chapters.length - 1, chIndex + 1)];
      const evalCap = nextCh?.cap || curCh.cap;
      const evalStage = resolveStageAtCap(cand.finalId, evalCap, nextCh?.ch || curCh.ch, reg).currentId;
      const evalTypes = getPokeTypeKeys(evalStage);

      let synergyBonus = 0;
      for (const [tk, urgency] of threats.entries()) {
        // 统计现有队友中：有多少只怕该属性（尤其 4x 弱），又有多少只真正能抗+克该属性
        let teamQuadWeak = 0, teamWeak = 0, teamAnswers = 0;
        for (const m of team) {
          const mStg = resolveStageAtCap(m.finalId, evalCap, nextCh?.ch || curCh.ch, reg).currentId;
          const mTypes = getPokeTypeKeys(mStg);
          const taken = typeMult(tk, mTypes);
          if (taken >= 4) teamQuadWeak++;
          if (taken >= 2) teamWeak++;
          const hit = bestAttackVsTypes(mStg, evalCap, [tk]);
          if (taken <= 0.5 && hit.bestMult >= 2 && hit.bestScore >= 85) teamAnswers++;
          else if (taken <= 1 && hit.bestMult >= 2 && hit.bestScore >= 110) teamAnswers += 0.5;
        }

        const myTaken = typeMult(tk, evalTypes);
        const myHit = bestAttackVsTypes(evalStage, evalCap, [tk]);
        const iCounter = myHit.bestMult >= 2 && myHit.bestScore >= 85;
        const iResist = myTaken <= 0.5;

        // 如果队伍对该高危属性缺真正解答（teamAnswers < 1.2），优先重奖「既抗又克」的破局核心！
        if (teamAnswers < 1.2) {
          if (iResist && iCounter) synergyBonus += 2.6 * urgency;
          else if (iCounter && myTaken <= 1) synergyBonus += 1.3 * urgency;
          else if (iResist) synergyBonus += 0.9 * urgency;
        }
        // 如果队伍已经有多只怕该属性，再塞进一只弱（尤其 4× 弱）该属性的宝可梦，给予重罚！
        if (myTaken >= 4 && (teamQuadWeak >= 1 || teamWeak >= 2)) {
          synergyBonus -= 2.4 * urgency;
        } else if (myTaken >= 2 && teamWeak >= 2) {
          synergyBonus -= 1.0 * urgency;
        }
      }
      score += Math.max(-6, Math.min(7.5, synergyBonus));

      // 5. 联盟终局加权（从第 6 章起逐步重视四天王与冠军对位）
      if (chIndex >= 5) {
        const leagueChs = reg.chapters.filter((c) => c.league);
        let lSum = 0;
        for (const lc of leagueChs) {
          const lb = lc.boss;
          if (lb) {
          const stage = resolveStageAtCap(cand.finalId,lc.cap,lc.ch,reg);
          lSum += scoreVsEnemyTeamAtCap(stage.currentId, lc.cap, lb.team);
        }
        }
        if (leagueChs.length) score += (lSum / leagueChs.length) * (chIndex >= 8 ? 2.0 : 0.9);
      }

      // 6. 免费赠送 / 免费送蛋 / 定点 / 化石翼龙加分
      const srcKind = cand.acq?.source?.kind;
      if (srcKind === 'gift' || srcKind === 'egg') score += 2.6;
      else if (srcKind === 'static') score += 1.8;
      else if (srcKind === 'fossil') score += 2.0;

      if (regionKey === 'kanto' && starterBaseId === 7 && cand.finalId === 142) score += 3.5;

      // 7. 稀有度与过渡权重
      if (cand.earlyOnly && chIndex + 1 > cand.earlyOnly) score -= 9;
      else if (cand.earlyOnly && chIndex + 1 <= 2) score += 1.8;

      if (cand.acq?.isRare) score -= 0.7;
      if (cand.isBudgetSub && !budgetOnly) score -= 2.5;
      const currentRareCnt = team.filter((m) => !m.locked && m.acq?.isRare).length;
      if (cand.acq?.isRare && currentRareCnt >= 2) score -= 4.0;

      return score;
    }

    function isEligible(cand, team, localCh) {
      if (cand.joinCh > localCh) return false;
      if (cand.acq && cand.acq.firstCh > localCh) return false;
      if (team.some((m) => m.finalId === cand.finalId)) return false;
      const myChain = storyData.evoChains[cand.finalId];
      const myRoot = myChain?.[0]?.id || cand.finalId;
      for (const m of team) {
        const mc = storyData.evoChains[m.finalId];
        if ((mc?.[0]?.id || m.finalId) === myRoot) return false;
      }
      if (cand.skipIfTypes?.length) {
        const lockedTypes = new Set(team.filter((m) => m.locked).flatMap((m) => getPokeTypeKeys(m.finalId)));
        if (cand.skipIfTypes.some((t) => lockedTypes.has(t))) return false;
      }
      if (budgetOnly) {
        if (cand.acq?.isRare) return false;
        if ((cand.acq?.maxItemPrice || 0) >= 50) return false;
      }
      return true;
    }

    // 逐章渐进构建
    let currentTeam = [];
    const timeline = [];

    for (let i = 0; i < reg.chapters.length; i++) {
      const ch = reg.chapters[i];
      const localCh = ch.ch;
      const prevIds = new Set(currentTeam.map((m) => m.finalId));
      const joined = [];
      const replaced = [];

      // Step A: 加入本章新解锁的永久锚点
      const newAnchors = [];
      if (localCh === 1) newAnchors.push(starterAnchor);
      if (kalos2ndAnchor && localCh === kalos2ndAnchor.joinCh) newAnchors.push(kalos2ndAnchor);
      if (fossilAnchor && localCh === fossilAnchor.joinCh) newAnchors.push(fossilAnchor);
      if (unovaMonkeyEntry && localCh === 1) newAnchors.push(unovaMonkeyEntry);

      for (const anc of newAnchors) {
        if (currentTeam.some((m) => m.finalId === anc.finalId)) continue;
        if (currentTeam.length < 6) {
          currentTeam.push({ ...anc, joinedAt: localCh });
          joined.push(anc.finalId);
        } else {
          const ancTypes = new Set(getPokeTypeKeys(anc.finalId));
          let worstIdx = -1, worstScore = Infinity;
          currentTeam.forEach((m, idx) => {
            if (m.locked) return;
            let sc = scoreCandidate(m, currentTeam.filter((_, j) => j !== idx), i);
            if (m.earlyOnly) sc -= 8;
            if (getPokeTypeKeys(m.finalId).some((t) => ancTypes.has(t))) sc -= 3;
            if (sc < worstScore) { worstScore = sc; worstIdx = idx; }
          });
          if (worstIdx >= 0) {
            const out = currentTeam[worstIdx];
            currentTeam[worstIdx] = { ...anc, joinedAt: localCh };
            joined.push(anc.finalId);
            replaced.push({ outId: out.finalId, inId: anc.finalId, reason: anc.kind === 'fossil' ? '化石复活入队' : '剧情核心入队' });
          }
        }
      }

      // Step B: 用本章及之前可用的候选填满空位（若第2章存在高压长连战如神奥百代29连战，直接补满6只提高血池！）
      const targetSize = localCh === 1 ? Math.min(4, 6) : (localCh === 2 && (ch.gauntlet?.maxStreak || 0) < 18 ? 5 : 6);
      while (currentTeam.length < targetSize) {
        const eligible = allCandidates.filter((c) => isEligible(c, currentTeam, localCh));
        if (!eligible.length) break;
        eligible.sort((a, b) => scoreCandidate(b, currentTeam, i) - scoreCandidate(a, currentTeam, i));
        const best = eligible[0];
        if (localCh === 1 && currentTeam.length >= 3 && scoreCandidate(best, currentTeam, i) < 1.5) break;
        currentTeam.push({ ...best, joinedAt: localCh });
        joined.push(best.finalId);
      }

      // Step C: 平滑升级
      // 1) 替换过期的 earlyOnly
      for (let slot = 0; slot < currentTeam.length; slot++) {
        const cur = currentTeam[slot];
        if (cur.locked || !cur.earlyOnly || localCh <= cur.earlyOnly) continue;
        const others = currentTeam.filter((_, j) => j !== slot);
        const eligible = allCandidates.filter((c) => !c.earlyOnly && isEligible(c, others, localCh));
        if (!eligible.length) continue;
        eligible.sort((a, b) => scoreCandidate(b, others, i) - scoreCandidate(a, others, i));
        const best = eligible[0];
        if (scoreCandidate(best, others, i) > scoreCandidate(cur, others, i) + 1.5) {
          currentTeam[slot] = { ...best, joinedAt: localCh };
          joined.push(best.finalId);
          replaced.push({ outId: cur.finalId, inId: best.finalId, reason: '前期过渡宠升级换代' });
        }
      }

      // 2) 本章新解锁的大腿级/关键联防新宠（或在面临高压道中/道馆漏洞时启用已解锁的破局核心）触发最多 1 次平滑升级
      const threatsNow = collectUpcomingThreatTypes(i);
      let hasCriticalHole = false;
      for (const [tk, urg] of threatsNow.entries()) {
        if (urg < 1.5) continue;
        const evalCh = reg.chapters[Math.min(reg.chapters.length - 1, i + 1)] || ch;
        let ans = 0, weakCnt = 0;
        for (const m of currentTeam) {
          const stgId = resolveStageAtCap(m.finalId, evalCh.cap, evalCh.ch, reg).currentId;
          const taken = typeMult(tk, getPokeTypeKeys(stgId));
          const hit = bestAttackVsTypes(stgId, evalCh.cap, [tk]);
          if (taken <= 0.5 && hit.bestMult >= 2 && hit.bestScore >= 85) ans += 1;
          if (taken >= 2) weakCnt += 1;
        }
        if (ans < 1 || (budgetOnly && ans < 2 && weakCnt >= 2)) { hasCriticalHole = true; break; }
      }
      const upgradePool = allCandidates.filter((c) => !c.earlyOnly && (c.joinCh === localCh || (hasCriticalHole && c.joinCh < localCh)) && isEligible(c, currentTeam, localCh));
      if (upgradePool.length && currentTeam.length === 6 && !ch.league && !ch.postLeague) {
        let bestUpgrade = null;
        for (const cand of upgradePool) {
          const srcKind = cand.acq?.source?.kind;
          const isFreeCore = srcKind === 'gift' || srcKind === 'egg' || srcKind === 'static';
          const isNewThisCh = cand.joinCh === localCh;
          for (let slot = 0; slot < currentTeam.length; slot++) {
            const cur = currentTeam[slot];
            if (cur.locked) continue;
            if (!cur.earlyOnly && localCh - (cur.joinedAt || 1) < 2) continue;
            const others = currentTeam.filter((_, j) => j !== slot);
            if (!isEligible(cand, others, localCh)) continue;
            const gain = scoreCandidate(cand, others, i) - scoreCandidate(cur, others, i);
            const threshold = isFreeCore && isNewThisCh ? 1.8 : (isNewThisCh ? 2.8 : (budgetOnly ? 2.5 : 3.2));
            if (gain >= threshold && (!bestUpgrade || gain > bestUpgrade.gain)) {
              bestUpgrade = { slot, cur, cand, gain, isFreeCore: isFreeCore && isNewThisCh, isHolePlug: !isNewThisCh };
            }
          }
        }
        if (bestUpgrade) {
          currentTeam[bestUpgrade.slot] = { ...bestUpgrade.cand, joinedAt: localCh };
          joined.push(bestUpgrade.cand.finalId);
          const reason = bestUpgrade.isFreeCore
            ? '免费剧情核心入队补强'
            : (bestUpgrade.isHolePlug ? '针对前路高压属性漏洞补强' : '关键属性联防与战力升级');
          replaced.push({ outId: bestUpgrade.cur.finalId, inId: bestUpgrade.cand.finalId, reason });
        }
      }

      const boss = ch.boss;
      const snapshot = currentTeam.map((m) => {
        const stage = resolveStageAtCap(m.finalId, ch.cap, localCh, reg);
        const isNew = !prevIds.has(m.finalId);
        const subs = (m.subs || [])
          .filter((sid) => !currentTeam.some((x) => x.finalId === sid))
          .map((sid) => ({
            finalId: sid,
            stage: resolveStageAtCap(sid, ch.cap, localCh, reg),
            acq: reg.acqCatalog?.[sid] || null,
          }))
          .filter(s => s.acq?.source && s.acq.firstCh <= localCh && !s.acq.isRare && (s.acq.maxItemPrice||0)<50
          && !currentTeam.some(x => (storyData.evoChains[x.finalId]?.[0].id || x.finalId) === (storyData.evoChains[s.finalId]?.[0].id || s.finalId)));
        // 原替代尚未开放或已在队时，从当前地区已开放的平价野生候选补一个。
        if (!subs.length && (m.acq?.isRare || m.acq?.maxItemPrice >= 50)) {
          const choices = Object.entries(reg.acqCatalog).filter(([id,a]) =>
            a.source?.kind === 'wild' && a.source.place !== '朋友狩猎区' && a.firstCh <= localCh && !a.isRare && (a.maxItemPrice || 0)<50 &&
            pokemonById.get(+id)?.generation <= reg.gen && storyData.evoChains[id] &&
            !currentTeam.some(x => (storyData.evoChains[x.finalId]?.[0].id || x.finalId) === storyData.evoChains[id][0].id)
          ).map(([id,acq]) => ({finalId:+id, acq, stage:resolveStageAtCap(+id,ch.cap,localCh,reg)}));
          const value = x => scoreVsEnemyTeamAtCap(x.stage.currentId,ch.cap,boss?.team);
          choices.sort((a,b)=>value(b)-value(a) || b.acq.source.pct-a.acq.source.pct);
          if (choices.length) subs.push(choices[0]);
        }
        const canMega = Boolean(
          (m.kind === 'starter2' && m.megaId && stage.isFinal) ||
          (regionKey === 'kalos' && m.finalId === 448 && localCh >= 6)
        );
        return {
          ...m,
          stage,
          isNew,
          canMega,
          subs,
        };
      });

      timeline.push({
        ch,
        boss,
        team: snapshot,
        joined,
        replaced,
        hasChanges: joined.length > 0 || replaced.length > 0,
      });
    }

    return timeline;
  }

  // ==================== Boss + 道中连战克制分析（100% 真实分等级招式） ====================
  function analyzeBossMatchup(teamSnapshot, boss, cap = 100, gauntlet = null) {
    if (!boss?.team?.length) return null;
    // 1. 统计敌方整体最怕哪些属性
    const atkScores = [];
    for (const t of TYPES) {
      let superCnt = 0, quadCnt = 0, resistCnt = 0;
      for (const [eid] of boss.team) {
        const m = typeMult(t.key, getPokeTypeKeys(eid));
        if (m >= 4) { superCnt++; quadCnt++; }
        else if (m >= 2) superCnt++;
        else if (m <= 0.5) resistCnt++;
      }
      if (superCnt > 0) {
        atkScores.push({ type: t, superCnt, quadCnt, resistCnt, score: superCnt * 2 + quadCnt * 1.5 - resistCnt * 0.5 });
      }
    }
    atkScores.sort((a, b) => b.score - a.score);
    const weakTypes = atkScores.slice(0, 4);

    const counters = [], quadWarnings = new Map();
    const enemyBonus = boss.shiny ? 1.1 : 1;
    const targets = boss.team.map(([eid,level]) => ({ eid, level, options: [] }));
    for (const member of teamSnapshot) {
      const id = member.stage.currentId;
      const types = getPokeTypeKeys(id);
      const beats = [], dangers = new Set();
      for (const target of targets) {
        const {eid,level} = target;
        const hit = bestAttackVsTypes(id,cap,getPokeTypeKeys(eid),eid,level,1,enemyBonus);
        const back = bestAttackVsTypes(eid,level,types,id,cap,enemyBonus);
        if (back.bestMult >= 4) dangers.add(back.bestMove.type);
        if (!hit.bestMove) continue;
        const safe = back.known && back.bestMult < 2;
        const choice = { member, eid, move: hit.bestMove, bestHit: hit.bestMult, back: back.bestMove, safe };
        target.options.push(choice);
        if (hit.bestMult >= 2) beats.push(choice);
      }
      if (beats.length) counters.push({ member, beats });
      if (gauntlet?.maxStreak >= 12) for (const [tk,pct] of gauntlet.topTypes || []) {
        if (pct >= 20 && typeMult(tk,types) >= 4) dangers.add(tk);
      }
      if (dangers.size) quadWarnings.set(member.finalId,[...dangers].map(t=>typeByKey.get(t)?.name || t));
    }
    for (const target of targets) {
      target.options.sort((a,b) => Number(b.bestHit >= 2)-Number(a.bestHit >= 2) ||
        Number(b.safe)-Number(a.safe) || b.move.value-a.move.value);
      target.pick = target.options[0];
    }
    const coveredCount = targets.filter(t => t.pick?.bestHit >= 2).length;
    const covRatio = coveredCount / targets.length;
    const verdict = { level: covRatio < .4 ? 'warn' : covRatio >= .75 ? 'great' : 'good',
      text: '可克制 ' + coveredCount + ' / ' + targets.length + ' 个位置' };
    return {weakTypes,counters,quadWarnings,targets,covRatio,coveredCount,totalEnemies:targets.length,verdict};
  }

  function renderMatchups(match) {
    const label = move => (MOVE_ZH[move.mv] || move.mv) + ' ×' + move.mult;
    return '<div class="story-pairs">' + match.targets.map(({eid,level,pick}) => {
      const foe = pokemonById.get(eid).name;
      const id = pick?.member.stage.currentId;
      const own = pick ? pokemonById.get(id).name + ' · ' + label(pick.move) : '没有可命中的已知攻击招式';
      const risk = pick?.back ? '对方预计使用 ' + label(pick.back) : '无可用回击资料或招式被免疫';
      return '<div><strong>' + foe + ' Lv.' + level + '</strong><span>' + own + '</span><small class="' +
        (pick?.back?.mult >= 2 ? 'story-risk' : '') + '">' + risk + '</small></div>';
    }).join('') + '</div>';
  }

  // ==================== UI 渲染 ====================
  function renderTypeBadge(typeKey) {
    const t = typeByKey.get(typeKey);
    if (!t) return '';
    return `<span class="type-badge" style="background:${t.color};color:#111;">${t.name}</span>`;
  }

  function renderMiniPokeChip(id, extraText) {
    const p = pokemonById.get(id);
    if (!p) return null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'story-mini-chip';
    btn.title = `点击查看 ${p.name} 详细招式与种族值`;
    const sp = createSprite(p.id, 'xs');
    btn.appendChild(sp);
    const span = document.createElement('span');
    span.innerHTML = `<strong>${p.name}</strong>${extraText ? ` <small>${extraText}</small>` : ''}`;
    btn.appendChild(span);
    btn.addEventListener('click', () => openProfile(p.id));
    return btn;
  }

  function renderAll() {
    const reg = storyData.regions[state.region];
    if (!reg) return;

    if ($('story-night-wrap')) $('story-night-wrap').hidden = reg.key !== 'unova';
    const regBar = $('story-region-pills');
    if (regBar) {
      regBar.replaceChildren();
      REGION_ORDER.forEach((rk, idx) => {
        const r = storyData.regions[rk];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn compact story-region-btn' + (rk === state.region ? ' active' : '');
        btn.style.setProperty('--reg-accent', r.color);
        btn.innerHTML = `<span class="story-reg-num">${idx + 1}</span>${r.zh} <small style="opacity:.75;">${r.chapters.length}章</small>`;
        btn.addEventListener('click', () => {
          if (!saveState({ region: rk })) return;
          renderAll();
        });
        regBar.appendChild(btn);
      });
    }

    const introBox = $('story-region-intro');
    if (introBox) {
      introBox.innerHTML = `
        <div class="story-intro-row">
          <div>
            <strong>🗺️ ${reg.zh}地区（第 ${reg.gen} 世代 · 共 ${reg.chapters.length} 章）</strong>
            ${reg.aside ? '<span class="story-aside-pill">🎒 独立开荒区（旧地区队伍暂存，通关联盟后恢复互通）</span>' : '<span class="story-aside-pill start">🌟 冒险起点</span>'}
          </div>
        </div>
        <p style="margin:6px 0 0;font-size:0.86rem;line-height:1.55;">${reg.intro}</p>
      `;
    }

    const starterGrid = $('story-starter-grid');
    const curStarterId = state.starterByRegion[state.region];
    if (starterGrid) {
      starterGrid.replaceChildren();
      for (const st of reg.starters) {
        const basePoke = pokemonById.get(st.baseId);
        const finalPoke = pokemonById.get(st.finalId);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'story-choice-card' + (st.baseId === curStarterId ? ' active' : '');
        const spWrap = document.createElement('div');
        spWrap.className = 'story-choice-sprites';
        if (basePoke) spWrap.appendChild(createSprite(basePoke.id, 'sm'));
        const arrow = document.createElement('span');
        arrow.className = 'story-evo-arrow';
        arrow.textContent = '→';
        spWrap.appendChild(arrow);
        if (finalPoke) spWrap.appendChild(createSprite(finalPoke.id, 'sm'));
        card.appendChild(spWrap);
        const info = document.createElement('div');
        info.className = 'story-choice-info';
        info.innerHTML = `
          <div class="story-choice-name">${basePoke?.name || st.baseId} <small>→ ${finalPoke?.name || st.finalId}</small></div>
          <div class="story-choice-types">${getPokeTypeKeys(st.finalId).map(renderTypeBadge).join('')}</div>
          <div class="story-choice-sub">${st.tag}</div>
        `;
        card.appendChild(info);
        card.addEventListener('click', () => {
          if (!saveState({
            starterByRegion: { ...state.starterByRegion, [state.region]: st.baseId },
            fossilOverrideByRegion: { ...state.fossilOverrideByRegion, [state.region]: null },
          })) return;
          renderAll();
        });
        starterGrid.appendChild(card);
      }
    }

    const kalos2Wrap = $('story-kalos2-wrap');
    if (kalos2Wrap) {
      if (reg.secondStarters) {
        kalos2Wrap.hidden = false;
        const k2Grid = $('story-kalos2-grid');
        k2Grid.replaceChildren();
        for (const ch2 of reg.secondStarters.choices) {
          const baseP = pokemonById.get(ch2.baseId);
          const megaP = pokemonById.get(ch2.megaId) || pokemonById.get(ch2.finalId);
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'story-choice-card compact' + (ch2.baseId === state.kalosSecond ? ' active' : '');
          const spWrap = document.createElement('div');
          spWrap.className = 'story-choice-sprites';
          if (baseP) spWrap.appendChild(createSprite(baseP.id, 'sm'));
          const arrow = document.createElement('span');
          arrow.className = 'story-evo-arrow';
          arrow.textContent = '⚡';
          spWrap.appendChild(arrow);
          if (megaP) spWrap.appendChild(createSprite(megaP.id, 'sm'));
          card.appendChild(spWrap);
          const info = document.createElement('div');
          info.className = 'story-choice-info';
          info.innerHTML = `
            <div class="story-choice-name">${baseP?.name} <small>→ ${megaP?.name}</small></div>
            <div class="story-choice-sub">赠：${ch2.stoneZh}</div>
          `;
          card.appendChild(info);
          card.addEventListener('click', () => {
            if (!saveState({ kalosSecond: ch2.baseId })) return;
            renderAll();
          });
          k2Grid.appendChild(card);
        }
      } else {
        kalos2Wrap.hidden = true;
      }
    }

    const fossilPanel = $('story-fossil-panel');
    const activeFossilKey = getActiveFossilKey(state.region);
    if (fossilPanel) {
      if (reg.fossilChoice) {
        const fc = reg.fossilChoice;
        const rec = getRecommendedFossil(state.region, curStarterId);
        fossilPanel.innerHTML = `
          <div class="story-fossil-head">
            <div>
              <strong>🦴 2. 化石宝可梦（按你的御三家推荐，也可自由切换）</strong>
              <div class="section-sub" style="margin:2px 0 0;">获取：第 ${fc.pickupCh} 章${fc.pickupPlace} · 复活：第 ${fc.reviveCh} 章${fc.revivePlace}（Lv.${fc.reviveLevel}）</div>
            </div>
          </div>
          <div class="story-fossil-grid" data-role="fossil-grid"></div>
          <div class="story-fossil-reason">💡 <strong>搭配理由：</strong>${rec.reason}</div>
          ${fc.bonusNote ? `<div class="story-fossil-bonus">${fc.bonusNote}</div>` : ''}
        `;
        const fg = fossilPanel.querySelector('[data-role="fossil-grid"]');
        for (const opt of fc.options) {
          const baseP = pokemonById.get(opt.baseId);
          const finalP = pokemonById.get(opt.finalId);
          const isRec = opt.key === rec.key;
          const isSel = opt.key === activeFossilKey;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'story-choice-card' + (isSel ? ' active' : '');
          const spWrap = document.createElement('div');
          spWrap.className = 'story-choice-sprites';
          if (baseP) spWrap.appendChild(createSprite(baseP.id, 'sm'));
          const arr = document.createElement('span');
          arr.className = 'story-evo-arrow';
          arr.textContent = '→';
          spWrap.appendChild(arr);
          if (finalP) spWrap.appendChild(createSprite(finalP.id, 'sm'));
          card.appendChild(spWrap);
          const info = document.createElement('div');
          info.className = 'story-choice-info';
          info.innerHTML = `
            <div class="story-choice-name">
              ${opt.itemZh} · ${finalP?.name || opt.finalId}
              ${isRec ? '<span class="story-rec-badge">💡 搭配推荐</span>' : ''}
            </div>
            <div class="story-choice-types">${getPokeTypeKeys(opt.finalId).map(renderTypeBadge).join('')}</div>
            <div class="story-choice-sub">${opt.summary}</div>
          `;
          card.appendChild(info);
          card.addEventListener('click', () => {
            if (!saveState({
              fossilOverrideByRegion: { ...state.fossilOverrideByRegion, [state.region]: opt.key },
            })) return;
            renderAll();
          });
          fg.appendChild(card);
        }
      } else {
        fossilPanel.innerHTML = `
          <div class="story-fossil-head">
            <strong>🦴 2. 化石宝可梦</strong>
          </div>
          <div class="callout info" style="margin:8px 0 0;">${reg.noFossilNote}</div>
        `;
      }
    }

    const budgetCb = $('story-budget-only');
    if (budgetCb) budgetCb.checked = state.budgetOnly;
    document.querySelectorAll('[data-story-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.storyView === state.viewMode);
    });

    const timeline = buildProgressionTimeline(
      state.region,
      curStarterId,
      activeFossilKey,
      state.kalosSecond,
      state.budgetOnly,
      preview
    );

    const chapterPanel = $('story-chapter-view');
    const roadmapPanel = $('story-roadmap-view');
    if (chapterPanel) chapterPanel.hidden = state.viewMode !== 'chapter';
    if (roadmapPanel) roadmapPanel.hidden = state.viewMode !== 'roadmap';

    if (state.viewMode === 'chapter') {
      renderChapterView(reg, timeline);
    } else {
      renderRoadmapView(reg, timeline);
    }
  }

  function renderChapterView(reg, timeline) {
    const curChNum = Math.min(Math.max(1, state.chapterByRegion[state.region] || 1), timeline.length);
    state.chapterByRegion[state.region] = curChNum;
    const item = timeline[curChNum - 1];
    const nextItem = timeline[curChNum] || null;
    const ch = item.ch;

    const chBar = $('story-chapter-bar');
    if (chBar) {
      chBar.replaceChildren();
      timeline.forEach((tItem) => {
        const c = tItem.ch;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'story-ch-pill' + (c.ch === curChNum ? ' active' : '') + (c.league ? ' league' : '') + (c.postLeague ? ' post' : '');
        const bossType = tItem.boss?.type ? typeByKey.get(tItem.boss.type) : null;
        const dotStyle = bossType ? `background:${bossType.color};` : '';
        btn.innerHTML = `
          <span class="story-ch-num">第${c.ch}章</span>
          <span class="story-ch-title">${c.name.split(' · ')[1] || c.name}</span>
          <span class="story-ch-meta">
            ${bossType ? `<span class="story-type-dot" style="${dotStyle}"></span>` : ''}
            上限Lv.${c.cap}${tItem.hasChanges && c.ch > 1 ? ' <span class="story-change-dot" title="本章有队伍更新">●</span>' : ''}
          </span>
        `;
        btn.addEventListener('click', () => {
          if (!saveChapter(c.ch)) return;
          renderAll();
        });
        chBar.appendChild(btn);
      });
    }

    const prevBtn = $('story-prev-ch');
    const nextBtn = $('story-next-ch');
    if (prevBtn) prevBtn.disabled = curChNum <= 1;
    if (nextBtn) nextBtn.disabled = curChNum >= timeline.length;

    const intelEl = $('story-chapter-intel');
    const matchup = analyzeBossMatchup(item.team, item.boss, ch.cap, ch.gauntlet);

    if (intelEl) {
      const boss = item.boss;
      const eventsHtml = [];

      if (reg.fossilChoice) {
        if (ch.ch === reg.fossilChoice.pickupCh) {
          const fOpt = reg.fossilChoice.options.find((o) => o.key === getActiveFossilKey(state.region));
          eventsHtml.push(`<div class="story-event-chip fossil">🦴 <strong>本章选化石</strong>：在${reg.fossilChoice.pickupPlace}选择「${fOpt?.itemZh || '化石'}」${reg.fossilChoice.reviveCh === ch.ch ? `，同章即可去${reg.fossilChoice.revivePlace}复活！` : `（将在第 ${reg.fossilChoice.reviveCh} 章${reg.fossilChoice.revivePlace}复活）`}</div>`);
        } else if (ch.ch === reg.fossilChoice.reviveCh && reg.fossilChoice.reviveCh !== reg.fossilChoice.pickupCh) {
          eventsHtml.push(`<div class="story-event-chip fossil">🦴 <strong>本章可复活化石！</strong>去${reg.fossilChoice.revivePlace}把化石复活加入队伍！</div>`);
        }
      }
      for (const g of ch.gifts || []) {
        if (g.key.startsWith('gem-')) {
          const items = g.byStarter?.[state.kalosSecond]?.items || g.items || [];
          eventsHtml.push('<div class="story-event-chip gift">获胜后获得 ' + items.map(x=>x.zh).join(' 或 ') + '</div>');
          continue;
        }
        if (/^starter/.test(g.key) || /^fossil/.test(g.key)) continue;
        const choices = (g.byStarter?.[state.starterByRegion[state.region]]?.choices) || g.choices || [];
        if (choices.length) {
          const names = choices.map((id) => pokemonById.get(id)?.name || `#${id}`).join(' / ');
          if (g.postLeague) {
            eventsHtml.push(`<div class="story-event-chip fossil">🏆 <strong>通关后回访赠宠</strong>：${g.place}可领「${names}」${g.level ? `(Lv.${g.level})` : ''}（${g.requireText || '需先通关联盟后回访触发'}）</div>`);
          } else {
            eventsHtml.push(`<div class="story-event-chip gift">🎁 <strong>免费赠送</strong>：${g.place}可领「${names}」${g.level ? `(Lv.${g.level})` : ''}</div>`);
          }
        }
      }
      for (const eg of ch.eggs || []) {
        const names = (eg.ids || []).map((id) => pokemonById.get(id)?.name || `#${id}`).join(' / ');
        if (names) {
          eventsHtml.push(`<div class="story-event-chip gift">🥚 <strong>免费送蛋</strong>：${eg.place}可领「${names}」蛋！</div>`);
        }
      }
      for (const s of ch.statics || []) {
        const sp = pokemonById.get(s.id);
        const sName = sp?.name || ('#' + s.id);
        if (s.nocatch) {
          eventsHtml.push(`<div class="story-event-chip fossil">⚡ <strong>剧情 Boss</strong>：${s.place} 迎战「${sName}」(Lv.${s.level}) — ${s.rewardText || '剧情挑战（不可捕获）'}</div>`);
        } else if (s.quest) {
          eventsHtml.push(`<div class="story-event-chip fossil">📜 <strong>任务解锁定点</strong>：${s.place}「${sName}」(Lv.${s.level}) — ${s.quest}</div>`);
        } else if (s.cond) {
          eventsHtml.push(`<div class="story-event-chip static">⭐ <strong>条件定点</strong>：${s.place} 可遇「${sName}」(Lv.${s.level})（${s.cond}）</div>`);
        } else {
          eventsHtml.push(`<div class="story-event-chip static">⭐ <strong>定点遇到</strong>：${s.place} 可直接遇「${sName}」(Lv.${s.level})</div>`);
        }
      }
      for (const f of ch.finds || []) {
        eventsHtml.push(`<div class="story-event-chip item">🔍 <strong>必拿免费道具</strong>：${f.place} 拾取「${f.itemZh}」</div>`);
      }

      // ⚠️ 道中无回血连战预警（仅当最长无回血段 >= 12 或存在道中小 Boss 时展示）
      const gInfo = ch.gauntlet;
      let gauntletHtml = '';
      if (gInfo && (gInfo.maxStreak >= 12 || gInfo.subBosses?.length)) {
        const isExtreme = gInfo.maxStreak >= 18;
        const typeBadges = (gInfo.topTypes || []).map(([tk, pct]) => {
          const t = typeByKey.get(tk);
          return t ? `<span class="type-badge" style="background:${t.color};color:#111;">${t.name} ${pct}%</span>` : '';
        }).join(' ');
        const subText = (gInfo.subBosses || []).map((sb) => `${sb.name}(${sb.team.map(([id, lv]) => `${pokemonById.get(id)?.name || ''}Lv.${lv}`).join('/')})`).join('；');
        gauntletHtml = `
          <div class="story-gauntlet-box ${isExtreme ? 'extreme' : ''}">
            <div class="story-gauntlet-head">
              <strong>${isExtreme ? '🔥 高压道中连战预警' : '⚔️ 道中推进与连战提示'}</strong>
              ${gInfo.maxStreak >= 12 ? `<span class="story-gauntlet-badge">基础最长连战 ${gInfo.maxStreak} 场${gInfo.stretchZh?'（'+gInfo.stretchZh+'）':''}${gInfo.lowTideStreak?' · 低潮 '+gInfo.lowTideStreak+' 场':''}</span>` : ''}
            </div>
            ${typeBadges ? `<div class="story-gauntlet-types">道中属性参考占比 · ${typeBadges}</div>` : ''}
            ${subText ? `<div class="story-gauntlet-sub">🚧 <strong>道中固定对手 · </strong>${subText}</div>` : ''}
            ${isExtreme ? '<div class="story-gauntlet-tip">💡 本章回血点间隔极长，切记练至接近上限 Lv.' + ch.cap + ' 并开启「自动替换」，避免单只宝可梦硬吃连战被耗光血量！</div>' : ''}
          </div>
        `;
      }

      const bossTypeObj = boss?.type ? typeByKey.get(boss.type) : null;
      intelEl.innerHTML = `
        <div class="story-intel-top">
          <div>
            <div class="story-ch-kicker">${reg.zh}地区 · 第 ${ch.ch} / ${timeline.length} 章 ${ch.league ? '· 🏆 联盟决战' : ch.postLeague ? '· ✨ 通关后挑战' : ''}</div>
            <h2 style="margin:2px 0 4px;">${ch.name}</h2>
          </div>
          <div class="story-cap-badge" title="打赢本章馆主前，我方宝可梦最高只能升到这个等级，建议先练到接近上限再挑战！">
            <span>本章等级上限</span>
            <strong>Lv.${ch.cap}</strong>
          </div>
        </div>
        ${eventsHtml.length ? `<div class="story-events-row">${eventsHtml.join('')}</div>` : ''}
        ${gauntletHtml}
        <div class="story-boss-box" data-role="boss-box"></div>
      `;

      const bossBox = intelEl.querySelector('[data-role="boss-box"]');
      if (boss && boss.team?.length) {
        bossBox.innerHTML = `
          <div class="story-boss-head">
            <div>
              <strong>🏟️ 本章对手 · ${boss.leader}${boss.power !== 1 ? " · 战斗配置 ×" + boss.power : ""}</strong>
              ${bossTypeObj && !boss.isTrainer ? `<span class="type-badge" style="background:${bossTypeObj.color};color:#111;margin-left:6px;">${bossTypeObj.name}系</span>` : ''}
            </div>
            ${matchup ? `<div class="story-verdict ${matchup.verdict.level}">${matchup.verdict.text}</div>` : ''}
          </div>
          <div class="story-boss-team" data-role="boss-chips"></div>
          <p class="section-sub">逐个对手选队员。优先克制，再避开反克，最后比较预计单击输出。倍率仅表示属性关系。</p>
          ${renderMatchups(matchup)}
          ${ch.extraBoss ? '<strong>接下来还要打 ' + ch.extraBoss.leader + '</strong>' +
            renderMatchups(analyzeBossMatchup(item.team,ch.extraBoss,ch.cap)) : ''}
          ${matchup?.weakTypes?.length ? `
            <div class="story-weak-bar">
              <span>🎯 <strong>对手属性弱点（未必已学会）</strong></span>
              ${matchup.weakTypes.map((w) => `<span class="type-badge" style="background:${w.type.color};color:#111;">${w.type.name}（克${w.superCnt}/${boss.team.length}只）</span>`).join('')}
            </div>
          ` : ''}
          ${nextItem?.boss ? `
            <div class="story-next-preview">
              ⏭️ <strong>下章预告（第 ${nextItem.ch.ch} 章 ${nextItem.ch.name} · 上限 Lv.${nextItem.ch.cap}）：</strong>
              对手为 <strong>${nextItem.boss.leader}</strong>${typeByKey.get(nextItem.boss.type) && !nextItem.boss.isTrainer ? `（${typeByKey.get(nextItem.boss.type).name}系）` : ''}，可提前留好克制属性！
            </div>
          ` : ''}
        `;
        const chipsWrap = bossBox.querySelector('[data-role="boss-chips"]');
        for (const [eid, elv] of boss.team) {
          const chip = renderMiniPokeChip(eid, `Lv.${elv}`);
          if (chip) chipsWrap.appendChild(chip);
        }
      } else {
        bossBox.innerHTML = `<div class="section-sub" style="margin:0;">本章为剧情过渡与自由抓宠章节，无道馆馆主战，趁机把主力练到 Lv.${ch.cap} 并收服沿途好宠吧！</div>`;
      }
    }

    const changeBar = $('story-change-summary');
    if (changeBar) {
      if (item.replaced.length || (item.joined.length && ch.ch > 1)) {
        const parts = [];
        for (const rep of item.replaced) {
          parts.push(`🔄 <strong>${pokemonById.get(rep.inId)?.name}</strong> 替换 ${pokemonById.get(rep.outId)?.name}（${rep.reason}）`);
        }
        const pureJoins = item.joined.filter((id) => !item.replaced.some((r) => r.inId === id));
        if (pureJoins.length) {
          parts.push(`🆕 新入队：<strong>${pureJoins.map((id) => pokemonById.get(id)?.name).join('、')}</strong>`);
        }
        changeBar.hidden = false;
        changeBar.innerHTML = `<strong>✨ 本章队伍调整：</strong>${parts.join('　|　')}`;
      } else if (ch.ch === 1) {
        changeBar.hidden = false;
        changeBar.innerHTML = `<strong>🌱 开荒起步：</strong>围绕你的初始伙伴组建前 4 只队伍，打道馆前先把它们练到接近 <strong>Lv.${ch.cap}</strong>，记得打开游戏里的「自动替换」！`;
      } else {
        changeBar.hidden = false;
        changeBar.innerHTML = `<strong>✅ 本章无需大换血：</strong>直接沿用上一章的核心阵容升级推进即可！`;
      }
    }

    const teamGrid = $('story-team-grid');
    if (teamGrid) {
      teamGrid.replaceChildren();
      const counterByFinal = new Map((matchup?.counters || []).map((c) => [c.member.finalId, c.beats]));

      item.team.forEach((m, idx) => {
        const curPoke = pokemonById.get(m.stage.currentId);
        const finalPoke = pokemonById.get(m.finalId);
        if (!curPoke || !finalPoke) return;

        const isRare = Boolean(!m.locked && (m.acq?.isRare || m.acq?.maxItemPrice >= 50));
        const hasFlags = Boolean(!m.locked && m.acq?.flags?.length);
        const beats = counterByFinal.get(m.finalId) || [];
        const quadWarn = matchup?.quadWarnings?.get(m.finalId) || [];
        const moveInfo = getCardMoveSummary(curPoke.id, ch.cap);

        const card = document.createElement('div');
        card.className = 'story-mon-card' + (m.locked ? ' locked' : '') + (isRare ? ' is-rare' : '') + (m.isNew && ch.ch > 1 ? ' is-new' : '');

        const tagRow = document.createElement('div');
        tagRow.className = 'story-mon-tags';
        const statusTag = m.kind === 'starter'
          ? '<span class="story-tag starter">🔥 初始伙伴</span>'
          : m.kind === 'starter2'
            ? '<span class="story-tag starter2">⚡ 关都伙伴</span>'
            : m.kind === 'fossil'
              ? '<span class="story-tag fossil">🦴 化石伙伴</span>'
              : m.isNew && ch.ch > 1
                ? '<span class="story-tag new">🆕 本章入队</span>'
                : '<span class="story-tag core">✅ 留队主力</span>';
        const rareTag = isRare
          ? '<span class="story-tag rare">⚠️ 稀有 / 难获取</span>'
          : (!m.locked && hasFlags)
            ? '<span class="story-tag note">💡 需道具/时段</span>'
            : (!m.locked ? '<span class="story-tag easy">🌿 亲民好抓</span>' : '');
        const megaTag = m.canMega ? '<span class="story-tag mega" title="卡洛斯主线赠送对应超级石；注意每队同时只能有 1 只宝可梦超级进化">⚡ 可超级进化(限1只)</span>' : '';
        tagRow.innerHTML = `<span class="story-slot-idx">#${idx + 1}</span>${statusTag}${rareTag}${megaTag}`;
        card.appendChild(tagRow);

        const head = document.createElement('div');
        head.className = 'story-mon-head';
        const spBtn = document.createElement('button');
        spBtn.type = 'button';
        spBtn.className = 'story-mon-sprite-btn';
        spBtn.title = `点击查看 ${curPoke.name} 深度档案`;
        spBtn.appendChild(createSprite(curPoke.id, ''));
        spBtn.addEventListener('click', () => openProfile(curPoke.id));
        head.appendChild(spBtn);

        const titleCol = document.createElement('div');
        titleCol.className = 'story-mon-title-col';
        titleCol.innerHTML = `
          <div class="story-mon-name">
            <button type="button" class="story-name-link">${curPoke.name}</button>
            ${!m.stage.isFinal ? `<span class="story-final-hint">→ 终态：${finalPoke.name}</span>` : `<span class="story-final-hint">已成型 · BST ${finalPoke.bst}</span>`}
          </div>
          <div class="story-mon-types">${getPokeTypeKeys(curPoke.id).map(renderTypeBadge).join('')}</div>
          <div class="story-mon-role">${m.role}</div>
        `;
        titleCol.querySelector('.story-name-link').addEventListener('click', () => openProfile(curPoke.id));
        head.appendChild(titleCol);
        card.appendChild(head);

        const metaDiv = document.createElement('div');
        metaDiv.className = 'story-mon-meta';
        const srcText = m.acq?.source?.label || (m.kind === 'starter' ? '第1章开局自由选择' : m.kind === 'fossil' ? `第${reg.fossilChoice?.reviveCh}章化石复活` : '');
        const evoText = m.acq?.evoText || '';
        const mvStr = moveInfo.moves.map((mv) => `${MOVE_ZH[mv.mv] || mv.mv}(${typeByKey.get(mv.type)?.name || mv.type}${mv.power} · ${mv.cat==="p"?"物理":"特殊"} · Lv.${mv.lv})`).join('、');
        const missStr = moveInfo.missingStab.map((ms) => `${typeByKey.get(ms.type)?.name || ms.type}招需Lv.${ms.lv}${ms.mvName}`).join('；');
        metaDiv.innerHTML = `
          ${srcText ? `<div><strong>📍 获取：</strong>${srcText}</div>` : ''}
          ${evoText ? `<div><strong>⬆️ 进化：</strong>${evoText}</div>` : ''}
          ${mvStr ? `<div class="story-mon-moves"><strong>⚡ Lv.${ch.cap}主力招：</strong>${mvStr}${missStr ? ` <span class="story-miss-stab">（注：${missStr}）</span>` : ''}</div>` : `<div>${moveInfo.missing?'学习资料不足':'当前等级没有可用的攻击招式'}</div>`}
          <div class="story-mon-note">${m.note}</div>
        `;
        card.appendChild(metaDiv);

        if (beats.length) {
          const beatDiv = document.createElement('div');
          beatDiv.className = 'story-mon-beats';
          beatDiv.textContent = '可克制 ' + beats.map(b => pokemonById.get(b.eid).name + '（' +
            (MOVE_ZH[b.move.mv] || b.move.mv) + ' ×' + b.bestHit + (b.back?.mult>=2?'，也会被反克':'') + '）').join('、');
          card.appendChild(beatDiv);
        }

        if (quadWarn.length) {
          const qDiv = document.createElement('div');
          qDiv.className = 'story-mon-quadwarn';
          qDiv.innerHTML = `🛡️ <strong>联防提醒：</strong>本章遇「${quadWarn.join('/')}」系有 ×4 弱点，靠自动替换交给抗性队友兜底！`;
          card.appendChild(qDiv);
        }

        if (!m.locked && (isRare || hasFlags || m.subs.length)) {
          if (isRare || hasFlags) {
            const warnBox = document.createElement('div');
            warnBox.className = 'story-rare-box' + (isRare ? '' : ' mild');
            const flagText = (m.acq?.flags || []).join(' · ');
            warnBox.innerHTML = `
              <div class="story-rare-title">${isRare ? '⚠️ 较稀有 / 获取门槛提示' : '💡 养成留意'}：${flagText}</div>
            `;
            if (m.subs.length) {
              const subTitle = document.createElement('div');
              subTitle.className = 'story-sub-label';
              subTitle.innerHTML = '🔄 <strong>刷不到/不想花大钱？亲民下位替代：</strong>';
              warnBox.appendChild(subTitle);
              const subList = document.createElement('div');
              subList.className = 'story-sub-list';
              for (const sub of m.subs) {
                const subP = pokemonById.get(sub.stage.currentId);
                if (!subP) continue;
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'story-sub-item';
                row.appendChild(createSprite(subP.id, 'xs'));
                const sInfo = document.createElement('span');
                sInfo.innerHTML = `<strong>${subP.name}</strong> ${getPokeTypeKeys(subP.id).map(renderTypeBadge).join('')} <small>${sub.acq.source?.label || ''} · ${sub.acq.evoText}</small>`;
                row.appendChild(sInfo);
                row.addEventListener('click', () => openProfile(subP.id));
                subList.appendChild(row);
              }
              warnBox.appendChild(subList);
            }
            card.appendChild(warnBox);
          }
        }

        teamGrid.appendChild(card);
      });
    }

    const wildSec = $('story-wild-card');
    const wildGrid = $('story-wild-grid');
    if (wildSec && wildGrid) {
      if (!ch.wildHighlights?.length) {
        wildSec.hidden = true;
      } else {
        wildSec.hidden = false;
        wildGrid.replaceChildren();
        for (const w of ch.wildHighlights) {
          const catchP = pokemonById.get(w.catchId);
          const finalP = pokemonById.get(w.finalId);
          if (!catchP || !finalP) continue;
          const isRareWild = w.pct < 6 || w.rarity === 'rare';
          const whenStr = w.when?.length ? w.when.map((k) => storyData.condZh[k] || k).join('/') : '全时段';
          const acq = reg.acqCatalog?.[w.finalId];
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'story-wild-item' + (isRareWild ? ' rare' : '');
          card.appendChild(createSprite(catchP.id, 'sm'));
          const info = document.createElement('div');
          info.className = 'story-wild-info';
          info.innerHTML = `
            <div class="story-wild-name">
              <strong>${catchP.name}</strong>${catchP.id !== finalP.id ? ` <small>→ ${finalP.name}</small>` : ''}
              <span class="story-wild-pct ${isRareWild ? 'rare' : 'easy'}">${w.pct}%</span>
            </div>
            <div class="story-wild-types">${getPokeTypeKeys(finalP.id).map(renderTypeBadge).join('')} <small>终态 BST ${finalP.bst}</small></div>
            <div class="story-wild-loc">📍 ${w.place} · ${whenStr}${acq?.evoText && acq.evoText !== '无需进化' ? ` · 进化：${acq.evoText}` : ''}</div>
          `;
          card.appendChild(info);
          card.addEventListener('click', () => openProfile(finalP.id));
          wildGrid.appendChild(card);
        }
      }
    }
  }

  function renderRoadmapView(reg, timeline) {
    const container = $('story-roadmap-list');
    if (!container) return;
    container.replaceChildren();

    for (const item of timeline) {
      const ch = item.ch;
      const row = document.createElement('div');
      row.className = 'story-roadmap-row' + (item.hasChanges ? ' has-change' : '') + (ch.league ? ' league' : '');
      const bossType = item.boss?.type ? typeByKey.get(item.boss.type) : null;

      const left = document.createElement('div');
      left.className = 'story-roadmap-left';
      left.innerHTML = `
        <div class="story-roadmap-ch">第 ${ch.ch} 章 · 上限 Lv.${ch.cap}</div>
        <div class="story-roadmap-name">${ch.name}</div>
        ${item.boss ? `<div class="story-roadmap-boss">对手：${item.boss.leader} ${bossType && !item.boss.isTrainer ? `<span class="type-badge" style="background:${bossType.color};color:#111;">${bossType.name}</span>` : ''}</div>` : ''}
      `;
      left.addEventListener('click', () => {
        if (!saveChapter(ch.ch, true)) return;
        renderAll();
      });
      row.appendChild(left);

      const right = document.createElement('div');
      right.className = 'story-roadmap-team';
      for (const m of item.team) {
        const p = pokemonById.get(m.stage.currentId);
        if (!p) continue;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'story-rm-chip' + (m.isNew && ch.ch > 1 ? ' new' : '') + (!m.locked && m.acq?.isRare ? ' rare' : '');
        chip.title = `${p.name}（${m.role}）· 点击查看详情`;
        chip.appendChild(createSprite(p.id, 'xs'));
        const lbl = document.createElement('span');
        lbl.innerHTML = `${p.name}${m.isNew && ch.ch > 1 ? '<em>新</em>' : ''}${!m.locked && m.acq?.isRare ? '<em class="r">稀</em>' : ''}`;
        chip.appendChild(lbl);
        chip.addEventListener('click', () => openProfile(p.id));
        right.appendChild(chip);
      }
      row.appendChild(right);

      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'btn compact story-rm-go';
      goBtn.textContent = '看本章 ›';
      goBtn.addEventListener('click', () => {
        if (!saveChapter(ch.ch, true)) return;
        renderAll();
      });
      row.appendChild(goBtn);

      container.appendChild(row);
    }
  }

  function bindEvents() {
    for (const [id,key] of [['story-night','night'],['story-free-items','freeItemsOnly']]) {
      $(id)?.addEventListener('change', e => {
        preview[key] = e.target.checked;
        renderAll();
      });
    }
    $('story-budget-only')?.addEventListener('change', (e) => {
      if (!saveState({ budgetOnly: e.target.checked })) {
        e.target.checked = state.budgetOnly;
        return;
      }
      renderAll();
      showToast(state.budgetOnly ? '🌿 已切换为亲民易抓阵容（避开稀有与高价进化）' : '⚔️ 已切回均衡推荐阵容（稀有宠标有预警与下位替代）');
    });

    document.querySelectorAll('[data-story-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!saveState({ viewMode: btn.dataset.storyView })) return;
        renderAll();
      });
    });

    $('story-prev-ch')?.addEventListener('click', () => {
      const cur = state.chapterByRegion[state.region] || 1;
      if (cur > 1) {
        if (!saveChapter(cur - 1)) return;
        renderAll();
      }
    });

    $('story-next-ch')?.addEventListener('click', () => {
      const maxCh = storyData.regions[state.region]?.chapters?.length || 1;
      const cur = state.chapterByRegion[state.region] || 1;
      if (cur < maxCh) {
        if (!saveChapter(cur + 1)) return;
        renderAll();
      }
    });
  }

  function init() {
    loadState();
    bindEvents();
    renderAll();
  }

  window.PCStory = {
    init,
    renderAll,
    buildProgressionTimeline,
    getRecommendedFossil,
    analyzeBossMatchup,
    getMoveOffenseTypesAtCap,
    bestAttackVsTypes,
    resolveStageAtCap,
    getCardMoveSummary,
  };

  if (!app.deferTab?.('tab-story', init)) init();
})();
