'use strict';

// 🧭 地区开荒渐进式配队引擎与交互界面（支持 1–6 世代全 6 地区 · 102 章节）
// 原则：
// 1. 绝不推荐任何初始御三家——由玩家完全按个人喜好自由选择，所有配队围绕玩家所选御三家展开；
// 2. 根据所选御三家智能推荐最互补的化石宝可梦（玩家也可自由切换为另一只化石）；
// 3. 结合各章节等级上限、道馆/四天王阵容与实际可捕获/赠送/定点宝可梦，输出连贯不频繁换血的 6 人渐进队伍；
// 4. 明确标注所有稀有/低遇敌率/限定天气时段/高价进化道具的宝可梦，并提供亲民易获取的下位替代，支持一键切换「纯亲民阵容」。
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

  // ==================== 状态与持久化 ====================
  const state = {
    region: 'kanto',
    starterByRegion: {
      kanto: 1, johto: 152, hoenn: 252, sinnoh: 387, unova: 495, kalos: 650,
    },
    fossilOverrideByRegion: {}, // { kanto: 'dome' | 'helix' | null } (null = follow starter recommendation)
    kalosSecond: 1, // Kalos Ch2 Kanto starter (1 / 4 / 7)
    chapterByRegion: {
      kanto: 1, johto: 1, hoenn: 1, sinnoh: 1, unova: 1, kalos: 1,
    },
    budgetOnly: false,
    viewMode: 'chapter', // 'chapter' | 'roadmap'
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

  // ==================== 属性克制与进化辅助 ====================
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

  function getMoveOffenseTypes(id) {
    const prof = weightData.profiles?.[id];
    const baseTypes = getPokeTypeKeys(id);
    if (!prof || !Array.isArray(prof[3])) return baseTypes;
    const set = new Set(baseTypes);
    for (const [tKey, pPow, sPow] of prof[3]) {
      if (Math.max(pPow || 0, sPow || 0) >= 60) set.add(tKey);
    }
    return [...set];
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
    for (let i = startIdx + 1; i < chain.length; i++) {
      const step = chain[i];
      if (step.level && cap < step.level) break;
      if (step.item) {
        const free = reg?.freeItems?.[step.item];
        // 如果该道具在后续章节才免费拿到且未到该章、或早期等级太低尚未攒够石钱，先保守显示前形态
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

  // 计算一只宝可梦对目标 Boss 队伍的综合对位分
  function scoreVsBoss(finalId, boss) {
    if (!boss?.team?.length) return 0;
    const myTypes = getPokeTypeKeys(finalId);
    const myAtk = getMoveOffenseTypes(finalId);
    const myPoke = pokemonById.get(finalId);
    const bstFactor = ((myPoke?.bst || 480) - 420) / 180;
    let total = 0;
    for (const [eid] of boss.team) {
      const eTypes = getPokeTypeKeys(eid);
      const eAtk = getMoveOffenseTypes(eid);
      let bestHit = 1;
      for (const ak of myAtk) {
        const m = typeMult(ak, eTypes);
        if (m > bestHit) bestHit = m;
      }
      let worstTaken = 1;
      for (const eak of eAtk) {
        const m = typeMult(eak, myTypes);
        if (m > worstTaken) worstTaken = m;
      }
      let s = 0;
      if (bestHit >= 4) s += 3.2;
      else if (bestHit >= 2) s += 2.0;
      else if (bestHit <= 0.5) s -= 1.2;
      if (worstTaken >= 4) s -= 2.8;
      else if (worstTaken >= 2) s -= 1.4;
      else if (worstTaken <= 0.5) s += 1.0;
      else if (worstTaken === 0) s += 1.6;
      total += s;
    }
    return total / boss.team.length + bstFactor * 0.8;
  }

  // ==================== 核心：渐进式全地区 6 人开荒配队算法 ====================
  function buildProgressionTimeline(regionKey, starterBaseId, fossilKey, kalosSecondBaseId, budgetOnly) {
    const reg = storyData.regions[regionKey];
    if (!reg) return [];
    const starterObj = reg.starters.find((s) => s.baseId === starterBaseId) || reg.starters[0];
    const fossilOpt = reg.fossilChoice?.options.find((o) => o.key === fossilKey) || null;
    const kalos2ndObj = reg.secondStarters?.choices.find((c) => c.baseId === kalosSecondBaseId) || null;

    // 预构建每个最终形态的统一池（将亲民替代也纳入 budgetOnly 候选）
    const poolByFinal = new Map();
    for (const item of reg.pool) {
      poolByFinal.set(item.finalId, item);
    }

    // 在亲民模式下，将所有 rare 候选的真正亲民替代也纳入候选池（均衡模式不混入未配置替代链的次级替代）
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

    // 永久锚点定义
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

    // 合众第 1 章免费赠送的克制猴（前期过渡）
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

    // 辅助：计算当前团队已覆盖属性
    function teamPrimaryTypes(team) {
      const counts = new Map();
      for (const m of team) {
        const ts = getPokeTypeKeys(m.finalId);
        if (ts[0]) counts.set(ts[0], (counts.get(ts[0]) || 0) + 1);
        if (ts[1]) counts.set(ts[1], (counts.get(ts[1]) || 0) + 0.55);
      }
      return counts;
    }

    // 计算候选宝可梦在章节 chIdx 时的长期+近期综合得分
    function scoreCandidate(cand, team, chIndex) {
      const p = pokemonById.get(cand.finalId);
      if (!p) return -999;
      const myTypes = getPokeTypeKeys(cand.finalId);
      const tCounts = teamPrimaryTypes(team);

      // 1. 基础种族值分（兼顾成长性）
      let score = ((p.bst || 480) - 440) / 14;

      // 2. 属性互补分（强烈鼓励补全盲点、严厉惩罚主属性重复扎堆）
      let dupPenalty = 0;
      let newTypes = 0;
      for (let ti = 0; ti < myTypes.length; ti++) {
        const tk = myTypes[ti];
        const cnt = tCounts.get(tk) || 0;
        const isPrimary = ti === 0;
        if (cnt >= 1.5) dupPenalty += isPrimary ? 7.5 : 4.5;
        else if (cnt >= 1) dupPenalty += isPrimary ? 5.0 : 2.6;
        else if (cnt > 0) dupPenalty += isPrimary ? 2.4 : 1.0;
        else newTypes += 1;
      }
      score += newTypes * 2.2 - dupPenalty;

      // 3. 面对当前章 + 接下来 3 章 + 联盟冠军的实战对位分
      const lookAhead = reg.chapters.slice(chIndex, Math.min(reg.chapters.length, chIndex + 4));
      let bossSum = 0, bossCnt = 0;
      for (let k = 0; k < lookAhead.length; k++) {
        const b = resolveChapterBoss(lookAhead[k], regionKey, starterBaseId);
        if (!b) continue;
        const w = k === 0 ? 1.5 : 1.0;
        bossSum += scoreVsBoss(cand.finalId, b) * w;
        bossCnt += w;
      }
      if (bossCnt > 0) score += (bossSum / bossCnt) * 2.2;

      // 联盟终局加权（从第 5 章起逐步重视四天王与冠军对位）
      if (chIndex >= 4) {
        const leagueChs = reg.chapters.filter((c) => c.league);
        let lSum = 0;
        for (const lc of leagueChs) {
          const lb = resolveChapterBoss(lc, regionKey, starterBaseId);
          if (lb) lSum += scoreVsBoss(cand.finalId, lb);
        }
        if (leagueChs.length) score += (lSum / leagueChs.length) * (chIndex >= 7 ? 2.4 : 1.2);
      }

      // 4. 免费赠送 / 定点 / 化石翼龙（关都杰尼龟特别加分）加分
      const srcKind = cand.acq?.source?.kind;
      if (srcKind === 'gift') score += 2.6;
      else if (srcKind === 'static') score += 1.8;
      else if (srcKind === 'fossil') score += 2.0;

      // 关都选杰尼龟且第7章复活免费秘密琥珀化石翼龙时加分
      if (regionKey === 'kanto' && starterBaseId === 7 && cand.finalId === 142) score += 3.5;

      // 5. 稀有度与过渡权重
      if (cand.earlyOnly && chIndex + 1 > cand.earlyOnly) score -= 9;
      else if (cand.earlyOnly && chIndex + 1 <= 2) score += 1.8;

      if (cand.acq?.isRare) {
        // 均衡模式下略微扣一点门槛分，确保只有真正强力/高人气的稀有宠入选，不会无脑塞满6只极稀有
        score -= 0.7;
      }
      if (cand.isBudgetSub && !budgetOnly) score -= 2.5;
      // 尽量每队最多 2 只稀有宠，让普通玩家不会抓到崩溃
      const currentRareCnt = team.filter((m) => !m.locked && m.acq?.isRare).length;
      if (cand.acq?.isRare && currentRareCnt >= 2) score -= 4.0;

      return score;
    }

    function isEligible(cand, team, localCh) {
      if (cand.joinCh > localCh) return false;
      if (cand.acq && cand.acq.firstCh > localCh) return false;
      if (team.some((m) => m.finalId === cand.finalId)) return false;
      // 避免同家族重复
      const myChain = storyData.evoChains[cand.finalId];
      const myRoot = myChain?.[0]?.id || cand.finalId;
      for (const m of team) {
        const mc = storyData.evoChains[m.finalId];
        if ((mc?.[0]?.id || m.finalId) === myRoot) return false;
      }
      // 跳过与永久锚点(御三家/关都二选一)冲突的 skipIfTypes
      if (cand.skipIfTypes?.length) {
        const lockedTypes = new Set(team.filter((m) => m.locked).flatMap((m) => getPokeTypeKeys(m.finalId)));
        if (cand.skipIfTypes.some((t) => lockedTypes.has(t))) return false;
      }
      if (budgetOnly) {
        if (cand.acq?.isRare) return false;
        // 亲民模式跳过 50 万道具与遇敌率 < 8% 的宝可梦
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
          // 替换最弱的非锁定队员（优先替换 earlyOnly 或同属性）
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

      // Step B: 用本章及之前可用的候选填满空位（前两章按实际可抓好宠自然补齐，最多 6 只）
      const targetSize = localCh === 1 ? Math.min(4, 6) : (localCh === 2 ? Math.min(5, 6) : 6);
      while (currentTeam.length < targetSize) {
        const eligible = allCandidates.filter((c) => isEligible(c, currentTeam, localCh));
        if (!eligible.length) break;
        eligible.sort((a, b) => scoreCandidate(b, currentTeam, i) - scoreCandidate(a, currentTeam, i));
        const best = eligible[0];
        // 第一章不强行塞太弱的
        if (localCh === 1 && currentTeam.length >= 3 && scoreCandidate(best, currentTeam, i) < 1.5) break;
        currentTeam.push({ ...best, joinedAt: localCh });
        joined.push(best.finalId);
      }

      // Step C: 平滑升级（仅替换到期的 earlyOnly 过渡宠，或本章新解锁的超高价值王牌！）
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

      // 2) 本章新解锁的大腿级新宠（免费准神 / 定点神宠 / 屠龙冰系等）触发最多 1 次平滑升级
      const newlyUnlocked = allCandidates.filter((c) => c.joinCh === localCh && !c.earlyOnly && isEligible(c, currentTeam, localCh));
      if (newlyUnlocked.length && currentTeam.length === 6 && !ch.league && !ch.postLeague) {
        let bestUpgrade = null;
        for (const cand of newlyUnlocked) {
          for (let slot = 0; slot < currentTeam.length; slot++) {
            const cur = currentTeam[slot];
            if (cur.locked) continue;
            // 不刚入队就马上踢走（至少留队 2 章以上，除非是 earlyOnly）
            if (!cur.earlyOnly && localCh - (cur.joinedAt || 1) < 2) continue;
            const others = currentTeam.filter((_, j) => j !== slot);
            if (!isEligible(cand, others, localCh)) continue;
            const gain = scoreCandidate(cand, others, i) - scoreCandidate(cur, others, i);
            const isIceCounter = getPokeTypeKeys(cand.finalId).includes('ice') && !others.some((o) => getPokeTypeKeys(o.finalId).includes('ice'));
            const threshold = (cand.acq?.source?.kind === 'gift' || cand.acq?.source?.kind === 'static') ? 2.2 : (isIceCounter ? 2.6 : 3.8);
            if (gain >= threshold && (!bestUpgrade || gain > bestUpgrade.gain)) {
              bestUpgrade = { slot, cur, cand, gain };
            }
          }
        }
        if (bestUpgrade) {
          currentTeam[bestUpgrade.slot] = { ...bestUpgrade.cand, joinedAt: localCh };
          joined.push(bestUpgrade.cand.finalId);
          replaced.push({ outId: bestUpgrade.cur.finalId, inId: bestUpgrade.cand.finalId, reason: '本章强力新伙伴升级补强' });
        }
      }

      // 计算本章每个队员的当前进化形态 & 替代信息
      const boss = resolveChapterBoss(ch, regionKey, starterBaseId);
      const snapshot = currentTeam.map((m) => {
        const stage = resolveStageAtCap(m.finalId, ch.cap, localCh, reg);
        const isNew = !prevIds.has(m.finalId);
        // 整理下位替代列表（过滤掉已在队里的，优先显示亲民替代）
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

  // ==================== Boss 克制分析 ====================
  function analyzeBossMatchup(teamSnapshot, boss) {
    if (!boss?.team?.length) return null;
    // 1. 统计敌方整体最怕哪些属性（新手最实用的速查！）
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

    // 2. 匹配我方每个队员能克制敌方哪几只
    const coveredEnemyIdxs = new Set();
    const counters = [];
    for (const m of teamSnapshot) {
      const useId = m.stage.currentId;
      const myAtk = getMoveOffenseTypes(useId);
      const myTypes = getPokeTypeKeys(useId);
      const beats = [];
      boss.team.forEach(([eid], idx) => {
        const eTypes = getPokeTypeKeys(eid);
        let bestHit = 1;
        for (const ak of myAtk) bestHit = Math.max(bestHit, typeMult(ak, eTypes));
        let worstTaken = 1;
        for (const eak of getMoveOffenseTypes(eid)) worstTaken = Math.max(worstTaken, typeMult(eak, myTypes));
        if (bestHit >= 2 && worstTaken <= 2) {
          beats.push({ eid, bestHit, safe: worstTaken < 2 });
          coveredEnemyIdxs.add(idx);
        }
      });
      if (beats.length) counters.push({ member: m, beats });
    }

    const covRatio = coveredEnemyIdxs.size / boss.team.length;
    let verdict = { level: 'good', icon: '🟢', text: '属性覆盖优秀 · 练至接近等级上限即可稳过！' };
    if (covRatio < 0.4) {
      verdict = { level: 'warn', icon: '🟡', text: '克制面偏少 · 建议先练满等级上限，并开启游戏内「自动替换」稳健推进！' };
    } else if (covRatio >= 0.75) {
      verdict = { level: 'great', icon: '🟢', text: '高度克制本章对手 · 练至上限附近轻松碾压！' };
    }

    return { weakTypes, counters, covRatio, coveredCount: coveredEnemyIdxs.size, totalEnemies: boss.team.length, verdict };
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

    // 1. 地区切换按钮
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

    // 地区简介 & 寄存提示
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

    // 2. 御三家选择区（零偏置！不推荐任何御三家！）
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
          // 切换御三家时自动切回“跟随御三家推荐的化石”
          state.fossilOverrideByRegion[state.region] = null;
          saveState();
          renderAll();
        });
        starterGrid.appendChild(card);
      }
    }

    // 2B. 卡洛斯专属：第 2 章关都二周目御三家（同样自由选择，零偏置！）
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

    // 3. 化石宝可梦推荐与自由切换区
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

    // 同步控件状态
    const budgetCb = $('story-budget-only');
    if (budgetCb) budgetCb.checked = state.budgetOnly;
    document.querySelectorAll('[data-story-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.storyView === state.viewMode);
    });

    // 构建全地区渐进时间线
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

    // 1. 章节进度条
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

    // 上一章 / 下一章按钮
    const prevBtn = $('story-prev-ch');
    const nextBtn = $('story-next-ch');
    if (prevBtn) prevBtn.disabled = curChNum <= 1;
    if (nextBtn) nextBtn.disabled = curChNum >= timeline.length;

    // 2. 本章情报卡（等级上限 + 免费福利/静态/化石 + Boss阵容与弱点速查）
    const intelEl = $('story-chapter-intel');
    if (intelEl) {
      const boss = item.boss;
      const matchup = analyzeBossMatchup(item.team, boss);
      const eventsHtml = [];

      // 化石提示
      if (reg.fossilChoice) {
        if (ch.ch === reg.fossilChoice.pickupCh) {
          const fOpt = reg.fossilChoice.options.find((o) => o.key === getActiveFossilKey(state.region));
          eventsHtml.push(`<div class="story-event-chip fossil">🦴 <strong>本章选化石</strong>：在${reg.fossilChoice.pickupPlace}选择「${fOpt?.itemZh || '化石'}」${reg.fossilChoice.reviveCh === ch.ch ? `，同章即可去${reg.fossilChoice.revivePlace}复活！` : `（将在第 ${reg.fossilChoice.reviveCh} 章${reg.fossilChoice.revivePlace}复活）`}</div>`);
        } else if (ch.ch === reg.fossilChoice.reviveCh && reg.fossilChoice.reviveCh !== reg.fossilChoice.pickupCh) {
          eventsHtml.push(`<div class="story-event-chip fossil">🦴 <strong>本章可复活化石！</strong>去${reg.fossilChoice.revivePlace}把化石复活加入队伍！</div>`);
        }
      }
      // 免费赠宠（排除御三家本身已展示的）
      for (const g of ch.gifts || []) {
        if (/^starter/.test(g.key) || /^fossil/.test(g.key) || /^gem-/.test(g.key)) continue;
        const choices = (g.byStarter?.[state.starterByRegion[state.region]]?.choices) || g.choices || [];
        if (choices.length) {
          const names = choices.map((id) => pokemonById.get(id)?.name || `#${id}`).join(' / ');
          eventsHtml.push(`<div class="story-event-chip gift">🎁 <strong>免费赠送</strong>：${g.place}可领「${names}」${g.level ? `(Lv.${g.level})` : ''}</div>`);
        }
      }
      // 定点静态宝可梦
      for (const s of ch.statics || []) {
        const sp = pokemonById.get(s.id);
        eventsHtml.push(`<div class="story-event-chip static">⭐ <strong>定点遇到</strong>：${s.place} 可直接抓「${sp?.name || '#' + s.id}」(Lv.${s.level})</div>`);
      }
      // 免费道具
      for (const f of ch.finds || []) {
        eventsHtml.push(`<div class="story-event-chip item">🔍 <strong>必拿免费道具</strong>：${f.place} 拾取「${f.itemZh}」</div>`);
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

    // 3. 本章队伍变动摘要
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

    // 4. 渲染 6 人推荐队伍卡片（含清晰稀有度预警 + 内嵌亲民下位替代！）
    const teamGrid = $('story-team-grid');
    if (teamGrid) {
      teamGrid.replaceChildren();
      const matchup = analyzeBossMatchup(item.team, item.boss);
      const counterByFinal = new Map((matchup?.counters || []).map((c) => [c.member.finalId, c.beats]));

      item.team.forEach((m, idx) => {
        const curPoke = pokemonById.get(m.stage.currentId);
        const finalPoke = pokemonById.get(m.finalId);
        if (!curPoke || !finalPoke) return;

        const isRare = Boolean(!m.locked && m.acq?.isRare);
        const hasFlags = Boolean(!m.locked && m.acq?.flags?.length);
        const beats = counterByFinal.get(m.finalId) || [];

        const card = document.createElement('div');
        card.className = 'story-mon-card' + (m.locked ? ' locked' : '') + (isRare ? ' is-rare' : '') + (m.isNew && ch.ch > 1 ? ' is-new' : '');

        // 顶部状态标签行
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

        // 主体：精灵图 + 名称 + 进化状态 + 属性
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

        // 获取与进化说明
        const metaDiv = document.createElement('div');
        metaDiv.className = 'story-mon-meta';
        const srcText = m.acq?.source?.label || (m.kind === 'starter' ? '第1章开局自由选择' : m.kind === 'fossil' ? `第${reg.fossilChoice?.reviveCh}章化石复活` : '');
        const evoText = m.acq?.evoText || '';
        metaDiv.innerHTML = `
          ${srcText ? `<div><strong>📍 获取：</strong>${srcText}</div>` : ''}
          ${evoText ? `<div><strong>⬆️ 进化：</strong>${evoText}</div>` : ''}
          <div class="story-mon-note">${m.note}</div>
        `;
        card.appendChild(metaDiv);

        // 本章克制高亮
        if (beats.length) {
          const beatDiv = document.createElement('div');
          beatDiv.className = 'story-mon-beats';
          beatDiv.innerHTML = `⚔️ <strong>本章克制：</strong>${beats.map((b) => `${pokemonById.get(b.eid)?.name || ''}${b.bestHit >= 4 ? '(×4)' : '(×2)'}`).join('、')}`;
          card.appendChild(beatDiv);
        }

        // 🚨 稀有 / 高难度预警 + 内嵌亲民下位替代（核心需求！）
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

    // 5. 本章沿途值得顺路抓的新宝可梦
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

  // 完整开荒路线总览（换队节点一目了然）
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
  };

  init();
})();
