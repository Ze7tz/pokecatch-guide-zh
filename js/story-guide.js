'use strict';

// 🧭 地区开荒渐进式配队引擎与交互界面（支持 1–6 世代全 6 地区 · 102 章节）
// v2 重构升级（基于 PokéCatch v0.6.354 本体源码实机引擎验证）：
// 1. 绝不推荐任何初始御三家——由玩家完全按个人喜好自由选择，所有配队围绕玩家所选御三家展开；
// 2. 根据所选御三家智能推荐最互补的化石宝可梦（玩家也可自由切换为另一只化石）；
// 3. 严格按章节等级上限 `ch.cap` 与当前进化形态读取真实已解锁招式表（零 Lv.100 空气技能幻觉）；
// 4. 综合评估「馆主/冠军」+「道中无回血连战（野怪/NPC/道中小Boss）」+「全队共同弱点防扎堆」，并纳入免费送蛋核心；
// 5. 明确标注所有稀有/低遇敌率/限定天气时段/高价进化道具的宝可梦，并提供亲民下位替代，支持一键切换「纯亲民阵容」。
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
          if (v >= 1 && v <= maxCh) state.chapterByRegion[rk] = v;
        }
      }
      if (typeof p.budgetOnly === 'boolean') state.budgetOnly = p.budgetOnly;
      if (p.viewMode === 'chapter' || p.viewMode === 'roadmap') state.viewMode = p.viewMode;
    } catch {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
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

  // 读取物种 id 在等级 cap 下真实已解锁的最佳进攻招式（按属性去重取最高威力）
  // 返回 Map<typeKey, { lv, type, power, cat, mv }>
  function getBestMovesAtCap(id, cap) {
    const list = LEARN_MOVES[id];
    const map = new Map();
    if (Array.isArray(list) && list.length) {
      for (const [lv, tKey, pw, cat, mv] of list) {
        if (lv > cap) break;
        const prev = map.get(tKey);
        if (!prev || pw > prev.power) {
          map.set(tKey, { lv, type: tKey, power: pw, cat, mv });
        }
      }
      return map;
    }
    // 兜底：若不在 learnMoves 中，退回 Lv.100 配置
    const prof = weightData.profiles?.[id];
    if (prof && Array.isArray(prof[3])) {
      for (const [tKey, pPow, sPow] of prof[3]) {
        const pw = Math.round(Math.max(pPow || 0, sPow || 0));
        if (pw >= 40) map.set(tKey, { lv: 1, type: tKey, power: pw, cat: (sPow || 0) > (pPow || 0) ? 's' : 'p', mv: '' });
      }
    }
    return map;
  }

  // 返回物种 id 在等级 cap 下真实可用的进攻属性列表（要求威力 >= minPower）
  function getMoveOffenseTypesAtCap(id, cap, minPower = 40) {
    const best = getBestMovesAtCap(id, cap);
    const out = [];
    for (const [tKey, info] of best.entries()) {
      if (info.power >= minPower) out.push(tKey);
    }
    return out;
  }

  // 计算物种 id 在 cap 级时，对防御属性 defTypes 的最佳实战招式（考虑本系 STAB × 威力 × 攻防端适配 × 克制倍率）
  function bestAttackVsTypes(id, cap, defTypes) {
    const p = pokemonById.get(id);
    const myTypes = getPokeTypeKeys(id);
    const best = getBestMovesAtCap(id, cap);
    const atk = p?.stats?.[1] || 70;
    const spa = p?.stats?.[3] || 70;
    const topOff = Math.max(atk, spa, 40);

    let bestMult = 1;
    let bestScore = 0;
    let bestMove = null;

    for (const info of best.values()) {
      if (info.power < 35) continue;
      const mult = typeMult(info.type, defTypes);
      const stab = myTypes.includes(info.type) ? 1.5 : 1.0;
      const statRatio = (info.cat === 's' ? spa : atk) / topOff;
      // 有效打击分（用于比较能否打出真正有效的克制伤害）
      const effPow = info.power * stab * mult * (0.45 + 0.55 * statRatio);
      if (effPow > bestScore) {
        bestScore = effPow;
        bestMove = info;
      }
      if (mult > bestMult && info.power >= 40) {
        bestMult = mult;
      }
    }
    return { bestMult, bestScore, bestMove };
  }

  // 提取展示用「当前等级可用主力招式」与「尚未解锁的本系招式提示」
  function getCardMoveSummary(id, cap) {
    const p = pokemonById.get(id);
    const myTypes = getPokeTypeKeys(id);
    const best = getBestMovesAtCap(id, cap);
    const atk = p?.stats?.[1] || 70;
    const spa = p?.stats?.[3] || 70;
    const topOff = Math.max(atk, spa, 40);

    const ranked = [...best.values()]
      .filter((m) => m.power >= 40)
      .map((m) => {
        const stab = myTypes.includes(m.type) ? 1.45 : 1.0;
        const statRatio = (m.cat === 's' ? spa : atk) / topOff;
        return { ...m, rankScore: m.power * stab * (0.4 + 0.6 * statRatio) };
      })
      .sort((a, b) => b.rankScore - a.rankScore)
      .slice(0, 3);

    // 检查是否有本系属性在当前等级上限仍未解锁任何 >=40 威力的进攻招式
    const missingStab = [];
    const rawLearn = LEARN_MOVES[id] || [];
    for (const tk of myTypes) {
      const cur = best.get(tk);
      if (!cur || cur.power < 40) {
        const nextUnlock = rawLearn.find(([lv, t, pw]) => lv > cap && t === tk && pw >= 40);
        if (nextUnlock) {
          missingStab.push({
            type: tk,
            lv: nextUnlock[0],
            mvName: MOVE_ZH[nextUnlock[4]] || nextUnlock[4],
          });
        }
      }
    }

    return { moves: ranked, missingStab };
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
        const free = reg?.freeItems?.[step.item];
        if (free && currentCh < free.ch && cap < 30) break;
        if (!free && cap < 24 && step.item !== 'moon-stone') break;
      }
      curIdx = i;
    }
    const currentId = chain[curIdx].id;
    return {
      currentId,
      finalId,
      isFinal: currentId === finalId,
    };
  }

  // 解析章节 Boss（处理合众第1章、卡洛斯劲敌等随御三家变化的对手）
  function resolveChapterBoss(ch, regionKey, starterBaseId) {
    if (!ch.boss) return null;
    if (ch.boss.byStarter && ch.boss.byStarter[starterBaseId]) {
      return { ...ch.boss, ...ch.boss.byStarter[starterBaseId] };
    }
    return ch.boss;
  }

  // 评估一只宝可梦（在当前形态 & 当前等级 cap 下）对一组具体敌宠的对位分
  function scoreVsEnemyTeamAtCap(stageId, cap, enemyTeam) {
    if (!enemyTeam?.length) return 0;
    const myTypes = getPokeTypeKeys(stageId);
    const myPoke = pokemonById.get(stageId);
    const bstFactor = ((myPoke?.bst || 450) - 420) / 170;
    let total = 0;
    for (const [eid, elv] of enemyTeam) {
      const eTypes = getPokeTypeKeys(eid);
      const eCap = elv || cap;
      const myHit = bestAttackVsTypes(stageId, cap, eTypes);
      const eHit = bestAttackVsTypes(eid, eCap, myTypes);
      // 同时考虑敌方本系属性威胁（防止敌宠用本系招式打穿）
      let worstTaken = eHit.bestMult;
      for (const etk of eTypes) {
        const m = typeMult(etk, myTypes);
        // 仅当敌方在该等级确实有该属性招式时计满，否则按半权兜底
        const eHas = getBestMovesAtCap(eid, eCap).get(etk);
        if (eHas && eHas.power >= 40 && m > worstTaken) worstTaken = m;
      }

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
    if (!gauntlet || !gauntlet.topTypes?.length) return 0;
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
      res = res * 0.65 + (sbSum / gauntlet.subBosses.length) * 0.35;
    }

    // 长连战（>=12步不回血）奖励坦度或高先手秒杀力，略微惩罚慢速脆皮玻璃炮
    if (gauntlet.maxStreak >= 12) {
      if (bulk >= 85) res += 0.45;
      else if (bulk < 68 && speed < 85) res -= 0.7;
    }
    return res;
  }

  // ==================== 核心：渐进式全地区 6 人开荒配队算法（v2 实机抗压版） ====================
  function buildProgressionTimeline(regionKey, starterBaseId, fossilKey, kalosSecondBaseId, budgetOnly) {
    const reg = storyData.regions[regionKey];
    if (!reg) return [];
    const starterObj = reg.starters.find((s) => s.baseId === starterBaseId) || reg.starters[0];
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
            role: item.role.replace(/稀有|准神|极速/, '亲民'),
            note: `作为${pokemonById.get(item.finalId)?.name || ''}的亲民下位替代：${acq.source.label}，获取门槛低且成型顺滑！`,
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
      note: '你自由选择的最初伙伴！围绕它来搭配化石与沿途队友，一路陪伴你拿下地区冠军！',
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
      role: '关都伙伴（自带超级石）',
      note: `第 ${reg.secondStarters.ch} 章${reg.secondStarters.place}免费自选！附赠「${kalos2ndObj.stoneZh}」，进化最终形态后可直接超级进化！`,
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

    const unovaMonkeyId = regionKey === 'unova' ? ({ 495: 516, 498: 512, 501: 514 }[starterBaseId] || 514) : null;
    const unovaMonkeyEntry = unovaMonkeyId ? {
      finalId: unovaMonkeyId,
      joinCh: 1,
      earlyOnly: 3,
      locked: false,
      kind: 'gift',
      role: '免费克制猴（破一馆神器）',
      note: '三曜市餐厅根据你的御三家免费赠送！专门用来克制第一道馆馆主，帮你丝滑度过前期！',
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
        const b = resolveChapterBoss(hCh, regionKey, starterBaseId);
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
      const curBestMoves = getBestMovesAtCap(curStage.currentId, curCh.cap);
      const curTypes = getPokeTypeKeys(curStage.currentId);
      for (const tk of curTypes) {
        const bm = curBestMoves.get(tk);
        if (!bm || bm.power < 40) score -= 1.35; // 本系招式当前等级尚未解锁（如清洗洛托姆Lv.70水炮、土台龟Lv.65地震）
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
        const b = resolveChapterBoss(hCh, regionKey, starterBaseId);
        let chScore = 0, parts = 0;
        if (b?.team?.length) {
          chScore += scoreVsEnemyTeamAtCap(stg.currentId, hCh.cap, b.team) * 1.0;
          parts += 1.0;
        }
        if (hCh.gauntlet && hCh.gauntlet.maxStreak >= 8) {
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
          const lb = resolveChapterBoss(lc, regionKey, starterBaseId);
          if (lb) lSum += scoreVsEnemyTeamAtCap(cand.finalId, lc.cap, lb.team);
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

      // Step B: 用本章及之前可用的候选填满空位（若第2章存在高压长连战如神奥百代31连战，直接补满6只提高血池！）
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

      const boss = resolveChapterBoss(ch, regionKey, starterBaseId);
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
          .filter((s) => s.acq);
        const canMega = Boolean(
          (m.kind === 'starter2' && m.megaId && stage.isFinal && ch.cap >= 36) ||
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

    // 2. 匹配我方每个队员在当前等级上限 cap 下真实已解锁招式能克制敌方哪几只
    const coveredEnemyIdxs = new Set();
    const counters = [];
    const quadWarnings = new Map(); // finalId -> string[] (4x 弱点预警)

    const dangerTypes = new Set();
    if (boss.type && !boss.isTrainer) dangerTypes.add(boss.type);
    if (gauntlet?.maxStreak >= 12) {
      for (const [tk, pct] of gauntlet.topTypes || []) {
        if (pct >= 20) dangerTypes.add(tk);
      }
    }

    for (const m of teamSnapshot) {
      const useId = m.stage.currentId;
      const myTypes = getPokeTypeKeys(useId);
      const beats = [];
      boss.team.forEach(([eid, elv], idx) => {
        const eTypes = getPokeTypeKeys(eid);
        const myHit = bestAttackVsTypes(useId, cap, eTypes);
        const eHit = bestAttackVsTypes(eid, elv || cap, myTypes);
        if (myHit.bestMult >= 2 && myHit.bestScore >= 75 && eHit.bestMult <= 2) {
          beats.push({ eid, bestHit: myHit.bestMult, safe: eHit.bestMult < 2 });
          coveredEnemyIdxs.add(idx);
        }
      });
      if (beats.length) counters.push({ member: m, beats });

      // 检测该队员是否对本章道中/馆主主打属性存在 4× 致命弱点
      const qList = [];
      for (const dtk of dangerTypes) {
        if (typeMult(dtk, myTypes) >= 4) {
          const tObj = typeByKey.get(dtk);
          if (tObj) qList.push(tObj.name);
        }
      }
      if (qList.length) quadWarnings.set(m.finalId, qList);
    }

    const covRatio = coveredEnemyIdxs.size / boss.team.length;
    let verdict = { level: 'good', icon: '🟢', text: '属性覆盖优秀 · 练至接近等级上限即可稳过！' };
    if (covRatio < 0.4) {
      verdict = { level: 'warn', icon: '🟡', text: '克制面偏少 · 建议先练满等级上限，并开启游戏内「自动替换」稳健推进！' };
    } else if (covRatio >= 0.75) {
      verdict = { level: 'great', icon: '🟢', text: '实机技能高度克制本章对手 · 练至上限附近稳健推进！' };
    }

    return {
      weakTypes, counters, quadWarnings,
      covRatio, coveredCount: coveredEnemyIdxs.size, totalEnemies: boss.team.length, verdict,
    };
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
          state.region = rk;
          saveState();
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
          state.starterByRegion[state.region] = st.baseId;
          state.fossilOverrideByRegion[state.region] = null;
          saveState();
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
            state.kalosSecond = ch2.baseId;
            saveState();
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
            state.fossilOverrideByRegion[state.region] = opt.key;
            saveState();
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
      state.budgetOnly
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
          state.chapterByRegion[state.region] = c.ch;
          saveState();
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
        if (/^starter/.test(g.key) || /^fossil/.test(g.key) || /^gem-/.test(g.key)) continue;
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
              ${gInfo.maxStreak >= 12 ? `<span class="story-gauntlet-badge">最长连续 ${gInfo.maxStreak} 战无回血（${gInfo.stretchZh}）</span>` : ''}
            </div>
            ${typeBadges ? `<div class="story-gauntlet-types">道中常见敌方属性：${typeBadges}</div>` : ''}
            ${subText ? `<div class="story-gauntlet-sub">🚧 <strong>道中必打干部/劲敌：</strong>${subText}</div>` : ''}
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
              <strong>🏟️ 本章守关对手：${boss.leader}</strong>
              ${bossTypeObj && !boss.isTrainer ? `<span class="type-badge" style="background:${bossTypeObj.color};color:#111;margin-left:6px;">${bossTypeObj.name}系</span>` : ''}
            </div>
            ${matchup ? `<div class="story-verdict ${matchup.verdict.level}">${matchup.verdict.icon} ${matchup.verdict.text}</div>` : ''}
          </div>
          <div class="story-boss-team" data-role="boss-chips"></div>
          ${matchup?.weakTypes?.length ? `
            <div class="story-weak-bar">
              <span>🎯 <strong>新手属性速查（最克制本章对手）：</strong></span>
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

        const isRare = Boolean(!m.locked && m.acq?.isRare);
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
        spBtn.title = `点击查看 ${finalPoke.name} 深度档案`;
        spBtn.appendChild(createSprite(curPoke.id, ''));
        spBtn.addEventListener('click', () => openProfile(finalPoke.id));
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
        titleCol.querySelector('.story-name-link').addEventListener('click', () => openProfile(finalPoke.id));
        head.appendChild(titleCol);
        card.appendChild(head);

        const metaDiv = document.createElement('div');
        metaDiv.className = 'story-mon-meta';
        const srcText = m.acq?.source?.label || (m.kind === 'starter' ? '第1章开局自由选择' : m.kind === 'fossil' ? `第${reg.fossilChoice?.reviveCh}章化石复活` : '');
        const evoText = m.acq?.evoText || '';
        const mvStr = moveInfo.moves.map((mv) => `${MOVE_ZH[mv.mv] || mv.mv}(${typeByKey.get(mv.type)?.name || mv.type}${mv.power})`).join('、');
        const missStr = moveInfo.missingStab.map((ms) => `${typeByKey.get(ms.type)?.name || ms.type}招需Lv.${ms.lv}${ms.mvName}`).join('；');
        metaDiv.innerHTML = `
          ${srcText ? `<div><strong>📍 获取：</strong>${srcText}</div>` : ''}
          ${evoText ? `<div><strong>⬆️ 进化：</strong>${evoText}</div>` : ''}
          ${mvStr ? `<div class="story-mon-moves"><strong>⚡ Lv.${ch.cap}主力招：</strong>${mvStr}${missStr ? ` <span class="story-miss-stab">（注：${missStr}）</span>` : ''}</div>` : ''}
          <div class="story-mon-note">${m.note}</div>
        `;
        card.appendChild(metaDiv);

        if (beats.length) {
          const beatDiv = document.createElement('div');
          beatDiv.className = 'story-mon-beats';
          beatDiv.innerHTML = `⚔️ <strong>本章实机克制：</strong>${beats.map((b) => `${pokemonById.get(b.eid)?.name || ''}${b.bestHit >= 4 ? '(×4)' : '(×2)'}`).join('、')}`;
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
                const subP = pokemonById.get(sub.finalId);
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
        state.chapterByRegion[state.region] = ch.ch;
        state.viewMode = 'chapter';
        saveState();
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
        chip.addEventListener('click', () => openProfile(m.finalId));
        right.appendChild(chip);
      }
      row.appendChild(right);

      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'btn compact story-rm-go';
      goBtn.textContent = '看本章 ›';
      goBtn.addEventListener('click', () => {
        state.chapterByRegion[state.region] = ch.ch;
        state.viewMode = 'chapter';
        saveState();
        renderAll();
      });
      row.appendChild(goBtn);

      container.appendChild(row);
    }
  }

  function bindEvents() {
    $('story-budget-only')?.addEventListener('change', (e) => {
      state.budgetOnly = e.target.checked;
      saveState();
      renderAll();
      showToast(state.budgetOnly ? '🌿 已切换为亲民易抓阵容（避开稀有与高价进化）' : '⚔️ 已切回均衡推荐阵容（稀有宠标有预警与下位替代）');
    });

    document.querySelectorAll('[data-story-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.viewMode = btn.dataset.storyView;
        saveState();
        renderAll();
      });
    });

    $('story-prev-ch')?.addEventListener('click', () => {
      const cur = state.chapterByRegion[state.region] || 1;
      if (cur > 1) {
        state.chapterByRegion[state.region] = cur - 1;
        saveState();
        renderAll();
      }
    });

    $('story-next-ch')?.addEventListener('click', () => {
      const maxCh = storyData.regions[state.region]?.chapters?.length || 1;
      const cur = state.chapterByRegion[state.region] || 1;
      if (cur < maxCh) {
        state.chapterByRegion[state.region] = cur + 1;
        saveState();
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
    getCardMoveSummary,
  };

  init();
})();
