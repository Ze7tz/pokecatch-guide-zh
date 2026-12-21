'use strict';

// 全部高清攻略长图的完整结构化简体中文数据（v0.6.249 全同步）
window.PC_GUIDES = {
  // 1. 传说宝可梦宝石梯队榜 (legendary-rank-tiers.png · v0.6.01)
  legendaryTiers: {
    version: 'v0.6.01 (build bd2af65dff)',
    date: '2026-12-08',
    author: '@destryyy',
    image: 'assets/legendary-rank-tiers.png',
    summary: '凤王与焰白酋雷姆并列榜首：凤王领跑精英传说战（EL），焰白酋雷姆称霸地下探险（UG），卡洛斯新晋传说伊裴尔塔尔则领跑精英联盟（LG）；紧随其后的是暗黑酋雷姆、莱希拉姆、帝牙卢卡、洛奇亚与席多蓝恩。本期重大变化：精英玩法仅全额计入不超过当前难度的等阶且每队限带 1 只传说，因此本次评测使用全员 ★5 盒子，每只传说固定占据队伍的传说位。宝石按属性锁定：传说只能使用下方标注属性的宝石升阶（双属性可用任一或混合支付）。',
    changes: [
      { title: '卡洛斯地区（v0.6.0）', text: '新增 7 个传说区域（哲尔尼亚斯、伊裴尔塔尔、基格尔德、蒂安希、胡帕、解放胡帕、波尔凯尼恩）与卡洛斯精英联盟，已全部纳入本榜。' },
      { title: '精英机制重做（v0.6.0）', text: '超出当前精英难度的等阶每级仅按 1/10 计算，因此 ★5 仅在难度 V 全额生效。本榜改为在全员 ★5 盒子下评测（此前为 ★0 队配单只 ★5）。' },
      { title: '每支精英队限 1 只传说（v0.6.0）', text: '每只传说均放入队伍唯一的传说位测试；传说 Boss 的反击与愤怒现已必中。' },
      { title: '地下通道 1,000 层（v0.6.0）', text: '最深延至 1,000 层，100 层起对手带金色等阶（350 层满 ★5），250 层起野生战增多；地下通道不限制传说数量。' },
      { title: '混合属性宝石与蛋白石（v0.5.21 / v0.6.0）', text: '双属性宝可梦可用其两种属性的宝石混合支付升阶费用；超级进化则改用蛋白石升阶（详见「⚡ 超级 Top 20」）。' }
    ],
    footnote: '使用游戏内置战斗引擎（build bd2af65dff · v0.6.01）模拟：全图鉴 86 只可升阶传说宝可梦/形态 + 138 只强力非传说，全部 100 级、★5、非闪光。精英：取 ★5 队伍胜率首次低于 50% 的难度档位（若全过则取难度 V），共 38 场精英传说战 + 3 场精英联盟战（关都 III/IV、卡洛斯 V，其余联盟 ★5 盒子在难度 V 胜率超 90%），每只传说置入唯一传说位同种子重放（单场 48 次、联盟 24 次；得分 = 胜率 + 0.2 × 伤害）。地下探险：每个主题最佳 ★5 三人组，6 主题 × 10 次探险统计到达层数。进度条按各领域最佳传说缩放，梯队取三项均值。',
    tiers: [
      {
        tier: 'S', label: '优先满阶', color: '#f87171',
        items: [
          { id: 250,   lg: 74, el: 100, ug: 85 },
          { id: 64602, lg: 71, el: 88,  ug: 100 },
          { id: 717,   lg: 100, el: 50, ug: 85 }
        ]
      },
      {
        tier: 'A', label: '非常强力', color: '#fb923c',
        items: [
          { id: 64601, lg: 74, el: 59, ug: 92 },
          { id: 643,   lg: 72, el: 58, ug: 91 },
          { id: 483,   lg: 74, el: 62, ug: 83 },
          { id: 249,   lg: 73, el: 38, ug: 73 },
          { id: 485,   lg: 60, el: 63, ug: 66 }
        ]
      },
      {
        tier: 'B', label: '表现良好', color: '#facc15',
        items: [
          { id: 716,   lg: 65, el: 48, ug: 68 },
          { id: 64904, lg: 65, el: 38, ug: 72 },
          { id: 49316, lg: 51, el: 47, ug: 76 },
          { id: 382,   lg: 16, el: 59, ug: 90 },
          { id: 244,   lg: 34, el: 67, ug: 64 },
          { id: 494,   lg: 50, el: 42, ug: 66 },
          { id: 487,   lg: 33, el: 46, ug: 78 },
          { id: 644,   lg: 38, el: 48, ug: 72 },
          { id: 385,   lg: 25, el: 51, ug: 76 },
          { id: 64903, lg: 61, el: 28, ug: 65 },
          { id: 49305, lg: 28, el: 50, ug: 75 },
          { id: 64901, lg: 61, el: 31, ug: 60 },
          { id: 48701, lg: 25, el: 50, ug: 74 },
          { id: 383,   lg: 18, el: 51, ug: 77 },
          { id: 49311, lg: 44, el: 33, ug: 68 },
          { id: 64902, lg: 50, el: 27, ug: 66 }
        ]
      },
      {
        tier: 'C', label: '特定场合', color: '#86efac',
        items: [
          { id: 649,   lg: 63, el: 25, ug: 53 },
          { id: 49301, lg: 45, el: 34, ug: 63 },
          { id: 486,   lg: 24, el: 39, ug: 77 },
          { id: 144,   lg: 52, el: 28, ug: 56 },
          { id: 484,   lg: 20, el: 40, ug: 76 },
          { id: 384,   lg: 45, el: 30, ug: 61 },
          { id: 49313, lg: 35, el: 30, ug: 69 },
          { id: 49309, lg: 44, el: 25, ug: 63 },
          { id: 150,   lg: 40, el: 27, ug: 65 },
          { id: 49307, lg: 35, el: 34, ug: 63 },
          { id: 49306, lg: 32, el: 30, ug: 66 },
          { id: 49308, lg: 28, el: 31, ug: 66 },
          { id: 49302, lg: 22, el: 30, ug: 72 },
          { id: 646,   lg: 24, el: 34, ug: 66 },
          { id: 49314, lg: 30, el: 27, ug: 67 },
          { id: 146,   lg: 38, el: 28, ug: 56 },
          { id: 49315, lg: 23, el: 33, ug: 66 },
          { id: 49310, lg: 26, el: 25, ug: 69 },
          { id: 647,   lg: 22, el: 26, ug: 68 },
          { id: 49312, lg: 27, el: 28, ug: 61 },
          { id: 721,   lg: 22, el: 26, ug: 67 },
          { id: 49304, lg: 21, el: 28, ug: 67 },
          { id: 64501, lg: 28, el: 24, ug: 63 },
          { id: 145,   lg: 24, el: 24, ug: 64 },
          { id: 645,   lg: 15, el: 27, ug: 67 },
          { id: 245,   lg: 15, el: 20, ug: 72 },
          { id: 493,   lg: 18, el: 22, ug: 67 }
        ]
      },
      {
        tier: 'D', label: '性价比较低', color: '#7dd3fc',
        items: [
          { id: 72001, lg: 21, el: 33, ug: 55 },
          { id: 638,   lg: 23, el: 25, ug: 59 },
          { id: 720,   lg: 24, el: 30, ug: 53 },
          { id: 641,   lg: 26, el: 24, ug: 54 },
          { id: 378,   lg: 25, el: 24, ug: 55 },
          { id: 642,   lg: 20, el: 22, ug: 60 },
          { id: 49303, lg: 19, el: 23, ug: 60 },
          { id: 64101, lg: 21, el: 22, ug: 57 },
          { id: 64801, lg: 17, el: 29, ug: 53 },
          { id: 381,   lg: 14, el: 25, ug: 55 },
          { id: 639,   lg: 19, el: 24, ug: 52 },
          { id: 379,   lg: 15, el: 25, ug: 52 },
          { id: 648,   lg: 15, el: 27, ug: 49 },
          { id: 719,   lg: 13, el: 25, ug: 52 },
          { id: 64201, lg: 14, el: 19, ug: 57 },
          { id: 243,   lg: 14, el: 16, ug: 61 },
          { id: 251,   lg: 16, el: 21, ug: 53 },
          { id: 491,   lg: 14, el: 20, ug: 54 },
          { id: 377,   lg: 14, el: 21, ug: 52 },
          { id: 718,   lg: 12, el: 24, ug: 50 },
          { id: 49201, lg: 14, el: 23, ug: 48 }
        ]
      },
      {
        tier: 'F', label: '建议跳过', color: '#c4b5fd',
        items: [
          { id: 380,   lg: 11, el: 18, ug: 54 },
          { id: 488,   lg: 12, el: 18, ug: 49 },
          { id: 151,   lg: 11, el: 17, ug: 47 },
          { id: 490,   lg: 10, el: 16, ug: 48 },
          { id: 640,   lg: 11, el: 17, ug: 45 },
          { id: 38602, lg: 9,  el: 16, ug: 46 },
          { id: 492,   lg: 10, el: 18, ug: 42 },
          { id: 482,   lg: 9,  el: 13, ug: 42 },
          { id: 480,   lg: 9,  el: 11, ug: 39 },
          { id: 481,   lg: 6,  el: 14, ug: 36 },
          { id: 38603, lg: 6,  el: 13, ug: 36 },
          { id: 386,   lg: 4,  el: 15, ug: 34 },
          { id: 38601, lg: 3,  el: 12, ug: 28 },
          { id: 489,   lg: 3,  el: 11, ug: 27 }
        ]
      }
    ]
  },

  // 1B. 超级进化 Top 20 (mega-top20-v062.png · Dec 13 EL+UG 双项重算版)
  megaTop20: {
    version: 'v0.6.01–v0.6.2 (Dec 13 重算版)',
    date: '2026-12-13',
    author: '@destryyy',
    image: 'assets/mega-top20-v062.png',
    summary: '超级暴鲤龙与超级赫拉克罗斯并列榜首：两者在精英传说战（EL）与地下探险（UG）均表现顶尖；紧随其后的是超级暴雪王（#3，仅耗罕见宝石性价比极高）与超级妙蛙花（#4，精英传说战第一）；超级班基拉斯降至 #8（此前优势主要来自精英联盟）。原始盖欧卡（#19）与原始固拉多（#26）仍是地下探险最强超级，但在精英战中需占用唯一传说位（单论传说位表现可达 S 档）。12 月 13 日重要调整：已剔除精英联盟，仅按精英传说战（EL）与地下探险（UG）双项均值排名（3 场精英联盟打通一次即毕业，参考价值有限）。',
    rules: [
      { title: '每队限 1 只超级 · 支持已升阶进化（v0.6.24 移除取回）', text: '已升阶宝可梦可直接超级进化并保留等阶；v0.6.24 已移除「取回超级石」，超级进化现为永久不可逆（放生超级宝可梦依然会返还超级石）。' },
      { title: '宝石升阶体系（v0.6.2 至尊宝石）', text: '非传说超级按物种稀有度消耗稀有或罕见宝石升阶（600 种族值以上保底稀有）；8 只传说超级归为「至尊（Supreme）」稀有度，仅消耗至尊宝石（原蛋白石）升阶。' },
      { title: '精英每队限 1 只传说', text: '传说超级（超梦 X/Y、拉帝亚斯/欧斯、烈空坐、原始盖欧卡/固拉多、蒂安希）会占用队伍唯一的传说位；非传说超级则可与你的传说主力并肩上阵。' },
      { title: '超阶衰减 1/10', text: '超出当前精英难度的等阶每级仅按 1/10 计算，因此 ★5 仅在精英难度 V 全额生效。' }
    ],
    items: [
      { rank: 1,  id: 71301, el: 90,  ug: 88, note: '可与传说主力并肩上阵' },
      { rank: 2,  id: 72141, el: 88,  ug: 88, note: '可与传说主力并肩上阵' },
      { rank: 3,  id: 74601, el: 79,  ug: 86, note: '可与传说主力并肩上阵' },
      { rank: 4,  id: 70031, el: 100, ug: 63, note: '可与传说主力并肩上阵' },
      { rank: 5,  id: 73761, el: 88,  ug: 72, note: '可与传说主力并肩上阵' },
      { rank: 6,  id: 74451, el: 85,  ug: 75, note: '可与传说主力并肩上阵' },
      { rank: 7,  id: 72601, el: 84,  ug: 75, note: '可与传说主力并肩上阵' },
      { rank: 8,  id: 72481, el: 88,  ug: 69, note: '可与传说主力并肩上阵' },
      { rank: 9,  id: 73341, el: 82,  ug: 73, note: '可与传说主力并肩上阵' },
      { rank: 10, id: 74751, el: 82,  ug: 73, note: '可与传说主力并肩上阵' },
      { rank: 11, id: 70801, el: 79,  ug: 71, note: '可与传说主力并肩上阵' },
      { rank: 12, id: 73731, el: 73,  ug: 77, note: '可与传说主力并肩上阵' },
      { rank: 13, id: 71811, el: 81,  ug: 69, note: '可与传说主力并肩上阵' },
      { rank: 14, id: 73061, el: 75,  ug: 74, note: '可与传说主力并肩上阵' },
      { rank: 15, id: 72121, el: 79,  ug: 68, note: '可与传说主力并肩上阵' },
      { rank: 16, id: 72081, el: 71,  ug: 76, note: '可与传说主力并肩上阵' },
      { rank: 17, id: 70062, el: 74,  ug: 72, note: '可与传说主力并肩上阵' },
      { rank: 18, id: 74481, el: 73,  ug: 73, note: '可与传说主力并肩上阵' },
      { rank: 19, id: 73821, el: 41,  ug: 100, note: '占用传说位：S 档', takesLeg: true },
      { rank: 20, id: 74281, el: 74,  ug: 66, note: '可与传说主力并肩上阵' }
    ],
    nextUp: [
      { rank: 21, id: 72821 }, { rank: 22, id: 70091 }, { rank: 23, id: 70061 },
      { rank: 24, id: 72571 }, { rank: 25, id: 70941 }, { rank: 26, id: 73831 }
    ],
    footnote: '使用游戏内置战斗引擎（build bd2af65dff），在与传说宝石榜完全相同的盒子与种子下模拟（86 只传说 + 138 只强力非传说，全员 100 级、★5、非闪光）。精英：38 场精英传说战（单场 48 次，传说超级占传说位，非传说超级占最佳非传说位，每队限 1 超级）。地下探险：6 主题最佳 ★5 三人组 × 10 次探险。12 月 13 日更新为仅取精英传说战（EL）与地下探险（UG）两项均值排名（已剔除精英联盟）。'
  },

  // 1C. 阿尔宙斯世界 Boss 新手攻略 (arceus-guide.png)
  arceusGuide: {
    version: 'v0.5.19 (93f960a5ee)',
    author: '@destryyy',
    image: 'assets/arceus-guide.png',
    steps: [
      { num: '1', title: '每周五 18:00（巴黎时间）开启', desc: '新一期阿尔宙斯护盾持续 3 天；通关神奥联盟后即可在活动/团体战界面参加。' },
      { num: '2', title: '全服合力击破护盾', desc: '每人每天 3 次进攻机会，每次最多派 6 只；出战过的宝可梦当天休息，因此每日共需 18 只不同宝可梦。' },
      { num: '3', title: '破盾后进入 24 小时捕获期', desc: '可无限次挑战阿尔宙斯：每赢 1 场获得 1 球（1% 捕获率，禁用树果与大师球，每期最多捕获 1 只）。' }
    ],
    shieldNote: '护盾战完全不看属性与招式！每只宝可梦仅按自身最高的进攻种族值（物攻或特攻）打伤害，等级、等阶（每阶 +15%）和异色加成会放大输出。每次直接派最强的 6 只组队即可（界面自动组队就是按此逻辑）。',
    shieldBars: [
      { label: 'Lv.50', dmg: '38K', pct: 15 },
      { label: 'Lv.70', dmg: '63K', pct: 25 },
      { label: 'Lv.100', dmg: '106K', pct: 41 },
      { label: 'Lv.100 · ★2', dmg: '160K', pct: 63 },
      { label: 'Lv.100 · ★5', dmg: '256K', pct: 100 }
    ],
    shieldAttackersNonLeg: [
      { id: 409, stat: 165 }, { id: 289, stat: 160 }, { id: 612, stat: 147 }, { id: 609, stat: 145 },
      { id: 464, stat: 140 }, { id: 534, stat: 140 }, { id: 555, stat: 140 }, { id: 567, stat: 140 }
    ],
    shieldAttackersLeg: [
      { id: 486, stat: 160 }, { id: 150, stat: 154 }, { id: 382, stat: 150 },
      { id: 383, stat: 150 }, { id: 384, stat: 150 }, { id: 483, stat: 150 }
    ],
    catchTips: [
      { icon: '💯', title: '必须全员 100 级', text: '阿尔宙斯为 100 级，每低 1 级会导致你少打约 6% 伤害并多吃 6% 伤害；90 级队伍模拟胜率为 0%。' },
      { icon: '⚖️', title: '切勿为打阿尔宙斯升星！', text: '你的队伍升阶反而会让阿尔宙斯按更高比例变强（血量与伤害大增）：同一支队伍在 ★0 胜率 19%，升到 ★5 反而跌到 8%！用 ★0 即可，且异色不会让它变强。' },
      { icon: '👻', title: '多带幽灵，再配格斗', text: '阿尔宙斯全是一般系招式（神速、破坏光线、制裁光砾）：幽灵系完全免疫！格斗系招式则可打出 2 倍克制。' },
      { icon: '🎯', title: '1% 捕获期望', text: '平均 100 胜捕获（69 胜达 50% 概率，230 胜达 90% 概率）。胜率越高、打得越快，越早出货。' }
    ],
    teams: [
      {
        title: '新手起步队（关都–神奥 · 无传说）', accent: '#94a3b8',
        winRate: '34%', winsPerHr: '11 胜/h', h50: '6.4 h', h90: '21 h',
        desc: '通关神奥联盟即可凑齐；能打但偏慢，建议多挂机。',
        members: [477, 68, 475, 286, 143, 442]
      },
      {
        title: '+ 骑拉帝纳（关都–神奥 · 1 传说）', accent: '#c084fc',
        winRate: '48%', winsPerHr: '15 胜/h', h50: '4.7 h', h90: '16 h',
        desc: '骑拉帝纳是单挂提升最大的传说：幽灵属性直接免疫阿尔宙斯全部攻击。',
        members: [487, 477, 475, 286, 143, 68]
      },
      {
        title: '神奥三神队（关都–神奥 · 3 传说）', accent: '#38bdf8',
        winRate: '64%', winsPerHr: '19 胜/h', h50: '3.7 h', h90: '12 h',
        desc: '骑拉帝纳 + 帝牙卢卡 + 盖欧卡，搭配起步队最强的 3 只非传说。',
        members: [487, 483, 382, 477, 475, 286]
      },
      {
        title: '合众幽灵队（合众 · 零传说！）', accent: '#34d399',
        winRate: '81%', winsPerHr: '20 胜/h', h50: '3.4 h', h90: '11 h',
        desc: '解锁合众后极易成型：泥偶巨人、胖嘟嘟与水晶灯火灵胜率反超多数传说队！',
        members: [477, 623, 593, 609, 475, 442]
      },
      {
        title: '前四地区最强队（关都–神奥）', accent: '#fbbf24',
        winRate: '94%', winsPerHr: '35 胜/h', h50: '2 h', h90: '6.6 h',
        desc: '前四个地区所能组出的最强捕获阵容（不含阿尔宙斯）。',
        members: [48701, 250, 382, 483, 486, 475]
      },
      {
        title: '全地区综合最强队', accent: '#f87171',
        winRate: '95%', winsPerHr: '35 胜/h', h50: '2 h', h90: '6.6 h',
        desc: '模拟发现的最强捕获阵容（不含阿尔宙斯），几乎场场必胜！',
        members: [475, 623, 593, 639, 250, 609]
      }
    ],
    footnote: '基于游戏内置战斗引擎（v0.5.19 · 93f960a5ee）各模拟 300 场阿尔宙斯捕获战：全员 100 级、★0、非闪光、无宝石；耗时按正常战斗速度连刷估算。护盾伤害按 6 只最高攻 130 种族值（如烈咬陆鲨）的队伍公式计算。'
  },

  // 2. 稀有 & 罕见非传说投资榜 (rare-uncommon-tiers-v060.png · v0.6.01)
  investmentTiers: {
    version: 'v0.6.01 (build bd2af65dff)',
    date: '2026-12-08',
    author: '@destryyy',
    image: 'assets/rare-uncommon-tiers-v060.png',
    summary: '为什么非传说投资极其重要：精英队伍最多只能上阵 1 只传说宝可梦，因此 6 个位置中有 5 个属于非传说！稀有宝可梦消耗对应属性的稀有宝石，罕见宝可梦则消耗更廉价的罕见宝石；每升 1 星全属性 ×1.15。v0.6.0 新变动：稀有度改按获取难度与实战强度重新划分，风速狗、胡地、耿鬼、暴鲤龙、大钢蛇、七夕青鸟、阿勃梭鲁等大批宝可梦降为罕见（升星大幅降价）；御三家、化石与准传说保持稀有，请假王现为稀有；卡洛斯新增黏美龙成为第 7 只准传说。',
    footnote: '评测方法：全游戏全部 396 只最终进化稀有/罕见宝可梦在 100 级、★5 条件下用游戏内置战斗引擎（v0.6.01 · bd2af65dff）模拟。无升星盒子包含全部候选与强力补位：针对 52 场精英传说战与 12 场精英联盟战（取胜率首次低于 50% 的难度档位，联盟另加下一档），将每只候选宝可梦 ★5 放入最佳位置重放（传说战 32 次、联盟战 16 次，全员同随机种子）。地下探险：放入 6 大主题各自的最佳 ★5 三人组统计层数。总分 = 三大领域得分的平均值（各领域 396 只中第 1 名计 100 分）。',
    sections: [
      {
        key: 'pseudo',
        title: '准传说宝可梦（准神 · 7 只）',
        subtitle: '全部 7 只均为稀有，消耗稀有宝石升星 · 卡洛斯新增黏美龙',
        accent: '#fb923c',
        items: [
          { rank: 1, id: 376, pts: 62, note: '地下 #3 / 396', el: 22, lg: 71, ug: 93 },
          { rank: 2, id: 635, pts: 57, note: '地下 #6 / 396', el: 13, lg: 70, ug: 88 },
          { rank: 3, id: 445, pts: 56, note: '联盟 #14 / 396', el: 24, lg: 65, ug: 79 },
          { rank: 4, id: 248, pts: 50, note: '精英 #14 / 396', el: 48, lg: 28, ug: 74 },
          { rank: 5, id: 149, pts: 48, note: '联盟 #46 / 396', el: 22, lg: 49, ug: 73 },
          { rank: 6, id: 373, pts: 48, note: '联盟 #31 / 396', el: 23, lg: 52, ug: 69 },
          { rank: 7, id: 706, pts: 37, note: '地下 #59 / 396', el: 15, lg: 26, ug: 70 }
        ]
      },
      {
        key: 'rare',
        title: 'Top 10 稀有宝可梦',
        subtitle: '不含准神 · 消耗稀有宝石升星',
        accent: '#c084fc',
        items: [
          { rank: 1,  id: 131, pts: 72, note: '联盟 #3 / 396', el: 46, lg: 87, ug: 83 },
          { rank: 2,  id: 471, pts: 71, note: '联盟 #1 / 396', el: 33, lg: 100, ug: 80 },
          { rank: 3,  id: 3,   pts: 67, note: '精英 #1 / 396', el: 100, lg: 37, ug: 64 },
          { rank: 4,  id: 282, pts: 67, note: '精英 #3 / 396', el: 81, lg: 48, ug: 72 },
          { rank: 5,  id: 448, pts: 59, note: '联盟 #2 / 396', el: 12, lg: 87, ug: 78 },
          { rank: 6,  id: 475, pts: 56, note: '精英 #11 / 396', el: 50, lg: 42, ug: 76 },
          { rank: 7,  id: 637, pts: 55, note: '联盟 #11 / 396', el: 27, lg: 68, ug: 70 },
          { rank: 8,  id: 289, pts: 55, note: '地下 #1 / 396', el: 23, lg: 42, ug: 100 },
          { rank: 9,  id: 409, pts: 54, note: '精英 #25 / 396', el: 37, lg: 53, ug: 72 },
          { rank: 10, id: 468, pts: 54, note: '地下 #2 / 396', el: 11, lg: 57, ug: 94 }
        ]
      },
      {
        key: 'uncommon',
        title: 'Top 10 罕见宝可梦',
        subtitle: '消耗更廉价的罕见宝石，性价比极高',
        accent: '#38bdf8',
        items: [
          { rank: 1,  id: 589, pts: 64, note: '精英 #2 / 396', el: 89, lg: 22, ug: 81 },
          { rank: 2,  id: 62,  pts: 64, note: '精英 #6 / 396', el: 63, lg: 59, ug: 70 },
          { rank: 3,  id: 465, pts: 63, note: '地下 #7 / 396', el: 52, lg: 49, ug: 88 },
          { rank: 4,  id: 365, pts: 62, note: '联盟 #6 / 396', el: 29, lg: 75, ug: 82 },
          { rank: 5,  id: 584, pts: 61, note: '联盟 #5 / 396', el: 40, lg: 80, ug: 63 },
          { rank: 6,  id: 461, pts: 58, note: '联盟 #4 / 396', el: 16, lg: 80, ug: 78 },
          { rank: 7,  id: 435, pts: 57, note: '精英 #16 / 396', el: 44, lg: 48, ug: 79 },
          { rank: 8,  id: 103, pts: 56, note: '精英 #4 / 396', el: 75, lg: 25, ug: 68 },
          { rank: 9,  id: 462, pts: 55, note: '联盟 #12 / 396', el: 18, lg: 67, ug: 80 },
          { rank: 10, id: 454, pts: 52, note: '联盟 #21 / 396', el: 27, lg: 59, ug: 70 }
        ]
      }
    ]
  },

  // 3A. 地下探险六区模拟榜 · Rank 5 满阶 (underground-guide-rank5-v06251.png · v0.6.251 · 含妖精阿尔宙斯与远古区妖精敌池)
  undergroundGuideRank5: {
    version: 'v0.6.251 (build c76e4027d8 · 2026-12-15)',
    author: '@destryyy',
    image: 'assets/underground-guide-rank5-v06251.png',
    rankBanner: '为什么新版只出 Rank 5 满阶榜？在 1,000 层机制下，Rank 0 队伍无论选谁基本都会卡在 100 层左右（金色等阶敌人起点），选人差距微乎其微；真正能拉开深度的关键是给三人组升阶！v0.6.251 新版已同步远古区新增「妖精」野生敌池与妖精石板阿尔宙斯（#49317）——妖精阿尔宙斯一举登顶远古区综合第 1（249 层）并空降火山区第 4（247 层）！',
    whatsNew: [
      {
        title: '1,000 层新上限（原 500 层）与金色等阶敌人',
        text: '最深拓展至 1,000 层。自第 100 层起敌人开始拥有金色等阶：150 层升至 Rank 1，一路递增至 350 层满 Rank 5；超过 350 层后，敌人每层全属性再增强 +1%。'
      },
      {
        title: '250 层起野生战增多（400 层起每层 3 场）',
        text: '从第 250 层开始，楼层会出现额外野生宝可梦战斗；达到 400 层后固定每层 3 场野生战，持续作战与续航压力显著加大。'
      },
      {
        title: '每日 8 次探险（购买槽位后最高 10 次 · 战利品 ×1.2）· 至尊晶洞与宝石合成',
        text: '基础每日 8 次探险（解锁额外槽位后最高 10 次），每次战利品 ×1.2。通关卡洛斯联盟后 150 层起掉落「至尊晶洞（Supreme Geodes）」，且同属性 3 颗宝石可合成为高一档稀有度（普通→罕见→稀有；传说宝石不参与合成）。'
      },
      {
        title: '深层直接出发（到达对应记录解锁）',
        text: '战利品加成：50 层 ×1.05 · 75 层 ×1.1 · 100 层 ×1.15 · 150 层 ×1.3；凿岩更快（25 层 40s · 50 层 35s · 75 层 30s · 100 层 25s · 150 层 10s）。出发层以下的楼层不给任何战利品（详细耗时/碎片对比见上方「🚀 起始层数选择指南」）。'
      }
    ],
    startFloorTip: '核心结论：除非你的队伍常规终止层数能超过 ~400 层，否则一律从第 1 层出发！无论从哪层起步，同一支队伍最终停下的层数基本一致（游戏模拟波动约 ±10 层），练度不够强行深层开局会立刻暴毙。',
    startFloorTable: {
      title: '按常规终止层数选「最佳出发层数」',
      note: '从 25 层出发永远不划算（没有战利品加成）。150 层之后每一层都按最高倍率结算，所以越深每一层都是纯赚战利品。',
      rows: [
        { endAt: '150 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −42% ₱' },
        { endAt: '200 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −21% ₱' },
        { endAt: '250 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −11% ₱' },
        { endAt: '300 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −5% ₱' },
        { endAt: '400 层', mostMoney: '75 层出发', moneyNote: '+2% ₱', mostGeodes: '150 层出发', geodesNote: '+21% 晶洞 · −2% ₱' }
      ]
    },
    mechanics: [
      {
        title: '探险主题会改变什么？',
        text: '只改变野生敌人的属性：每层都是该主题属性的野生敌人（250 层后同层会刷多只），血量跨层继承，途中偶遇营地回复，每 10 层出现实力翻倍的守卫。匹配主题属性本身没有任何加成，核心是狠打弱点并扛住攻击。'
      },
      {
        title: '主题有固定轮换规律吗？',
        text: '没有固定循环。每个探险位在派出后会随机抽取下一个主题，且绝不会与该位置上次主题或其他位置当前主题重复。出发前会提前显示，且每位玩家独立。'
      }
    ],
    footnote: '★ 代表传说或幻之宝可梦。每只宝可梦仅按最佳形态上榜一次（阿尔宙斯取最佳石板）。使用游戏内置探险引擎模拟（v0.6.251 · c76e4027d8）：3 只相同宝可梦、100 级、Rank 5（全属性 ×2.01）、无宝石，敌池涵盖全部 6 个地区（全联盟通关）。400 只常规候选（440+ 种族值、最终进化、非超级）每主题先跑 4 次，前 26 名与前 22 名非传说再加跑 24 次；「最佳超级」行则按「该区前 2 名主力 + 1 只超级进化」三人组实测。单次探险波动可达 10+ 层，差距在数层以内基本难分伯仲。',
    zones: [
      {
        key: 'flooded', name: '浸水区', en: 'Flooded', icon: '🌊', color: '#38bdf8',
        foes: ['water', 'grass', 'electric'],
        best: [
          { id: 643,   fl: 296, legend: true },
          { id: 483,   fl: 263, legend: true },
          { id: 64601, fl: 249, legend: true, form: '暗黑酋雷姆' },
          { id: 484,   fl: 247, legend: true },
          { id: 49310, fl: 246, legend: true, form: '神奇石板' },
          { id: 486,   fl: 245, legend: true },
          { id: 250,   fl: 240, legend: true },
          { id: 487,   fl: 240, legend: true }
        ],
        noLeg: [
          { id: 289,   fl: 231 },
          { id: 55501, fl: 208, form: '达摩模式' },
          { id: 598,   fl: 208 },
          { id: 3,     fl: 203 },
          { id: 214,   fl: 200 },
          { id: 45,    fl: 197 },
          { id: 376,   fl: 197 },
          { id: 373,   fl: 193 }
        ],
        megaLabel: '⚡ 最佳超级（每队限 1 只，搭档 莱希拉姆 + 帝牙卢卡 · 若改带暗黑酋雷姆为 319 层）',
        bestMega: [
          { id: 73841, fl: 312 },
          { id: 71811, fl: 300 },
          { id: 73821, fl: 299 },
          { id: 74451, fl: 299 },
          { id: 71501, fl: 299 },
          { id: 72541, fl: 299 },
          { id: 73831, fl: 296 },
          { id: 71301, fl: 293 }
        ]
      },
      {
        key: 'volcanic', name: '火山区', en: 'Volcanic', icon: '🌋', color: '#fb923c',
        foes: ['fire', 'rock', 'ground'],
        best: [
          { id: 382,   fl: 307, legend: true },
          { id: 484,   fl: 270, legend: true },
          { id: 245,   fl: 262, legend: true },
          { id: 49317, fl: 247, legend: true, form: '妖精石板' },
          { id: 383,   fl: 244, legend: true },
          { id: 721,   fl: 241, legend: true },
          { id: 48701, fl: 240, legend: true, form: '起源形态' },
          { id: 64602, fl: 233, legend: true, form: '焰白酋雷姆' }
        ],
        noLeg: [
          { id: 289, fl: 229 },
          { id: 134, fl: 215 },
          { id: 160, fl: 207 },
          { id: 230, fl: 203 },
          { id: 224, fl: 194 },
          { id: 365, fl: 193 },
          { id: 693, fl: 180 },
          { id: 445, fl: 180 }
        ],
        megaLabel: '⚡ 最佳超级（每队限 1 只，搭档 盖欧卡 + 帕路奇亚 · 若改带水君为 286 层）',
        bestMega: [
          { id: 73821, fl: 304 },
          { id: 73831, fl: 302 },
          { id: 74451, fl: 298 },
          { id: 72141, fl: 296 },
          { id: 74601, fl: 295 },
          { id: 70031, fl: 290 },
          { id: 73731, fl: 285 },
          { id: 73841, fl: 285 }
        ]
      },
      {
        key: 'crystal', name: '水晶区', en: 'Crystal', icon: '💎', color: '#60a5fa',
        foes: ['ice', 'psychic', 'steel'],
        best: [
          { id: 250,   fl: 292, legend: true },
          { id: 643,   fl: 282, legend: true },
          { id: 244,   fl: 276, legend: true },
          { id: 49313, fl: 253, legend: true, form: '妖怪石板' },
          { id: 484,   fl: 247, legend: true },
          { id: 55501, fl: 240, legend: false, form: '达摩模式' },
          { id: 382,   fl: 239, legend: true },
          { id: 717,   fl: 235, legend: true }
        ],
        noLeg: [
          { id: 55501, fl: 240, form: '达摩模式' },
          { id: 289,   fl: 225 },
          { id: 609,   fl: 219 },
          { id: 655,   fl: 217 },
          { id: 376,   fl: 209 },
          { id: 477,   fl: 194 },
          { id: 500,   fl: 188 },
          { id: 475,   fl: 183 }
        ],
        megaLabel: '⚡ 最佳超级（每队限 1 只，搭档 凤王 + 莱希拉姆 · 若改带炎帝为 308 层）',
        bestMega: [
          { id: 73831, fl: 329 },
          { id: 72481, fl: 324 },
          { id: 71501, fl: 319 },
          { id: 74751, fl: 314 },
          { id: 74451, fl: 311 },
          { id: 74281, fl: 309 },
          { id: 71502, fl: 307 },
          { id: 73061, fl: 303 }
        ]
      },
      {
        key: 'shadowy', name: '暗影区', en: 'Shadowy', icon: '🌑', color: '#a78bfa',
        foes: ['ghost', 'dark', 'poison'],
        best: [
          { id: 250,   fl: 280, legend: true },
          { id: 244,   fl: 267, legend: true },
          { id: 483,   fl: 265, legend: true },
          { id: 643,   fl: 264, legend: true },
          { id: 64602, fl: 260, legend: true, form: '焰白酋雷姆' },
          { id: 717,   fl: 244, legend: true },
          { id: 49316, fl: 241, legend: true, form: '钢铁石板' },
          { id: 485,   fl: 239, legend: true }
        ],
        noLeg: [
          { id: 289,   fl: 224 },
          { id: 55501, fl: 203, form: '达摩模式' },
          { id: 59,    fl: 199 },
          { id: 462,   fl: 186 },
          { id: 530,   fl: 185 },
          { id: 409,   fl: 183 },
          { id: 473,   fl: 177 },
          { id: 500,   fl: 176 }
        ],
        megaLabel: '⚡ 最佳超级（每队限 1 只，搭档 凤王 + 炎帝 · 若改带帝牙卢卡为 277 层）',
        bestMega: [
          { id: 73761, fl: 301 },
          { id: 74751, fl: 283 },
          { id: 71501, fl: 282 },
          { id: 74481, fl: 281 },
          { id: 70801, fl: 277 },
          { id: 72481, fl: 272 },
          { id: 74281, fl: 271 },
          { id: 71271, fl: 270 }
        ]
      },
      {
        key: 'ancient', name: '远古区', en: 'Ancient', icon: '🏛️', color: '#facc15',
        foes: ['dragon', 'fighting', 'fairy'],
        best: [
          { id: 49317, fl: 249, legend: true, form: '妖精石板' },
          { id: 643,   fl: 239, legend: true },
          { id: 64501, fl: 237, legend: true, form: '灵兽形态' },
          { id: 249,   fl: 237, legend: true },
          { id: 644,   fl: 235, legend: true },
          { id: 250,   fl: 233, legend: true },
          { id: 382,   fl: 232, legend: true },
          { id: 717,   fl: 230, legend: true }
        ],
        noLeg: [
          { id: 130,   fl: 223 },
          { id: 289,   fl: 205 },
          { id: 628,   fl: 183 },
          { id: 477,   fl: 181 },
          { id: 55501, fl: 181, form: '达摩模式' },
          { id: 169,   fl: 179 },
          { id: 579,   fl: 177 },
          { id: 376,   fl: 176 }
        ],
        megaLabel: '⚡ 最佳超级（每队限 1 只，搭档 妖精阿尔宙斯 + 莱希拉姆 · 若改带灵兽土地云为 270 层）',
        bestMega: [
          { id: 70801, fl: 287 },
          { id: 73841, fl: 285 },
          { id: 73831, fl: 283 },
          { id: 73761, fl: 280 },
          { id: 71501, fl: 277 },
          { id: 73801, fl: 277 },
          { id: 73731, fl: 275 },
          { id: 71502, fl: 272 }
        ]
      },
      {
        key: 'tunnels', name: '隧道区', en: 'Tunnels', icon: '⛏️', color: '#f59e0b',
        foes: ['normal', 'bug', 'flying'],
        best: [
          { id: 64602, fl: 314, legend: true, form: '焰白酋雷姆' },
          { id: 250,   fl: 297, legend: true },
          { id: 643,   fl: 296, legend: true },
          { id: 486,   fl: 283, legend: true },
          { id: 483,   fl: 277, legend: true },
          { id: 382,   fl: 276, legend: true },
          { id: 289,   fl: 261, legend: false },
          { id: 716,   fl: 256, legend: true }
        ],
        noLeg: [
          { id: 289,   fl: 261 },
          { id: 55501, fl: 248, form: '达摩模式' },
          { id: 609,   fl: 226 },
          { id: 471,   fl: 222 },
          { id: 348,   fl: 221 },
          { id: 697,   fl: 213 },
          { id: 614,   fl: 213 },
          { id: 655,   fl: 211 }
        ],
        megaLabel: '⚡ 最佳超级（每队限 1 只，搭档 焰白酋雷姆 + 凤王 · 若改带莱希拉姆为 312 层）',
        bestMega: [
          { id: 71501, fl: 329 },
          { id: 73761, fl: 322 },
          { id: 72081, fl: 321 },
          { id: 73101, fl: 320 },
          { id: 73061, fl: 320 },
          { id: 72481, fl: 319 },
          { id: 71811, fl: 316 },
          { id: 74481, fl: 315 }
        ]
      }
    ]
  },

  // 3. 地下探险六区模拟榜 (underground-guide-261129png.png · v0.5.19)
  undergroundGuide: {
    version: 'v0.5.19 (93f960a5ee · 2026-11-29)',
    author: '@destryyy',
    image: 'assets/underground-guide-261129png.png',
    whatsNew: [
      {
        title: '500 层新上限（原 300 层）',
        text: '最深层提升至 500 层（抵达触发「地下通道最深处！」）。敌人 101 层起不再升级，200 层前每层全属性 +0.7%，超过 200 层后每层仅 +0.2%：顶配强队可轻松突破 300 层向深处推进，其余队伍体感无变化。'
      },
      {
        title: '深层直接出发（达到对应记录解锁）',
        text: '从深层开局可使每层战利品获得全局加成（50 层 ×1.05 · 75 层 ×1.1 · 100 层 ×1.15 · 150 层 ×1.3），且凿岩更快（25 层 40s · 50 层 35s · 75 层 30s · 100 层 25s · 150 层 10s）。出发层以下的楼层不产出任何战利品。'
      },
      {
        title: '战利品倍率 150 层封顶',
        text: '战利品成长在 150 层封顶，超过 150 层后每一层都按最高掉率结算，因此每多推进一层都是纯额外收益。'
      },
      {
        title: '宝石图标重绘与背包排序优化',
        text: '18 种属性宝石重绘为双色漩涡玻璃弹珠+白色星芒（恶系改为深紫色、格斗系改为砖红色，以区分幽灵与火系）；稀有度改为角落光晕显示（同图鉴风格，取消外描边）；背包内同稀有度宝石改按游戏属性顺序排列（不再按数量）。'
      }
    ],
    startFloorTip: '核心结论：除非你的队伍通常能推进至 ~400 层以上，否则一律从第 1 层出发。无论从哪层出发，同一支队伍的终止层数大致相同（模拟波动约 ±10 层）；练度不足的队伍强行从深层开局会被立刻击倒。',
    startFloorTable: {
      title: '按常规终止层数选「最佳出发层数」',
      note: '从 25 层出发永远不划算（没有任何战利品加成）。每日 12 次探险分摊在 4 个出发位上，单次有约 8 小时时间（从 1 层出发足够推进约 450 层），因此时间不是当前瓶颈。',
      rows: [
        { endAt: '150 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −42% ₱' },
        { endAt: '200 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −21% ₱' },
        { endAt: '250 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −11% ₱' },
        { endAt: '300 层', mostMoney: '1 层出发', moneyNote: '', mostGeodes: '100 层出发', geodesNote: '+15% 晶洞 · −5% ₱' },
        { endAt: '400 层', mostMoney: '75 层出发', moneyNote: '+2% ₱', mostGeodes: '150 层出发', geodesNote: '+21% 晶洞 · −2% ₱' },
        { endAt: '500 层', mostMoney: '150 层出发', moneyNote: '+5% ₱', mostGeodes: '150 层出发', geodesNote: '+24% 晶洞 · +5% ₱' }
      ]
    },
    mechanics: [
      {
        title: '探险主题会改变什么？',
        text: '只改变野生敌人的属性：每一层都是该主题对应属性的野生宝可梦，血量跨层继承，途中偶尔遇到营地回复，每 10 层出现一名实力翻倍的守卫。匹配主题属性本身没有任何属性加成，核心在于能否狠打敌人弱点并扛住它们的进攻。'
      },
      {
        title: '主题有固定轮换规律吗？',
        text: '没有固定循环。每个探险位在派出队伍后会随机抽取下一个主题，且绝不会与该位置上一次的主题或其他探险位当前的主题重复。出发前界面会提前显示主题，且每位玩家各自独立。'
      }
    ],
    footnote: '★ 代表传说或幻之宝可梦。每只宝可梦仅按其最佳形态上榜一次（阿尔宙斯取最佳石板）。使用游戏内置探险引擎模拟：3 只相同宝可梦、100 级、★0（全属性 ×1.00）、无宝石，各运行 48 次探险，敌池涵盖全部 5 个地区（全联盟通关），版本 v0.5.19 (93f960a5ee)。单次探险波动可达 10+ 层，因此差距在约 2 层以内的选项基本难分伯仲。升星和宝石会进一步推高所有人层数，满星后的首选也会变化（可结合宝石评分器查看）。',
    zones: [
      {
        key: 'flooded', name: '浸水区', en: 'Flooded', icon: '🌊', color: '#38bdf8',
        foes: ['water', 'grass', 'electric'],
        best: [
          { id: 64602, fl: 114, legend: true, form: '焰白酋雷姆' },
          { id: 643,   fl: 111, legend: true },
          { id: 483,   fl: 110, legend: true },
          { id: 48701, fl: 105, legend: true, form: '起源形态' },
          { id: 49311, fl: 104, legend: true, form: '玉虫石板' },
          { id: 644,   fl: 104, legend: true },
          { id: 250,   fl: 104, legend: true },
          { id: 486,   fl: 103, legend: true }
        ],
        noLeg: [
          { id: 289, fl: 101 },
          { id: 598, fl: 100 },
          { id: 3,   fl: 99 },
          { id: 635, fl: 99 },
          { id: 373, fl: 99 },
          { id: 407, fl: 98 },
          { id: 376, fl: 98 },
          { id: 45,  fl: 98 }
        ]
      },
      {
        key: 'volcanic', name: '火山区', en: 'Volcanic', icon: '🌋', color: '#fb923c',
        foes: ['fire', 'rock', 'ground'],
        best: [
          { id: 382,   fl: 112, legend: true },
          { id: 49302, fl: 108, legend: true, form: '水滴石板' },
          { id: 484,   fl: 108, legend: true },
          { id: 383,   fl: 103, legend: true },
          { id: 647,   fl: 103, legend: true },
          { id: 245,   fl: 103, legend: true },
          { id: 48701, fl: 102, legend: true, form: '起源形态' },
          { id: 486,   fl: 102, legend: true }
        ],
        noLeg: [
          { id: 445, fl: 101 },
          { id: 289, fl: 100 },
          { id: 365, fl: 99 },
          { id: 134, fl: 99 },
          { id: 230, fl: 99 },
          { id: 160, fl: 98 },
          { id: 350, fl: 98 },
          { id: 80,  fl: 98 }
        ]
      },
      {
        key: 'crystal', name: '水晶区', en: 'Crystal', icon: '💎', color: '#60a5fa',
        foes: ['ice', 'psychic', 'steel'],
        best: [
          { id: 250,   fl: 111, legend: true },
          { id: 643,   fl: 111, legend: true },
          { id: 483,   fl: 106, legend: true },
          { id: 244,   fl: 106, legend: true },
          { id: 48701, fl: 105, legend: true, form: '起源形态' },
          { id: 484,   fl: 104, legend: true },
          { id: 49313, fl: 104, legend: true, form: '妖怪石板' },
          { id: 382,   fl: 104, legend: true }
        ],
        noLeg: [
          { id: 289, fl: 102 },
          { id: 376, fl: 100 },
          { id: 609, fl: 99 },
          { id: 555, fl: 99 },
          { id: 589, fl: 98 },
          { id: 230, fl: 98 },
          { id: 475, fl: 98 },
          { id: 477, fl: 97 }
        ]
      },
      {
        key: 'shadowy', name: '暗影区', en: 'Shadowy', icon: '🌑', color: '#a78bfa',
        foes: ['ghost', 'dark', 'poison'],
        best: [
          { id: 64602, fl: 112, legend: true, form: '焰白酋雷姆' },
          { id: 250,   fl: 110, legend: true },
          { id: 643,   fl: 110, legend: true },
          { id: 483,   fl: 106, legend: true },
          { id: 244,   fl: 106, legend: true },
          { id: 49316, fl: 104, legend: true, form: '钢铁石板' },
          { id: 289,   fl: 104, legend: false },
          { id: 644,   fl: 104, legend: true }
        ],
        noLeg: [
          { id: 289, fl: 104 },
          { id: 555, fl: 100 },
          { id: 248, fl: 99 },
          { id: 59,  fl: 99 },
          { id: 628, fl: 99 },
          { id: 445, fl: 99 },
          { id: 130, fl: 98 },
          { id: 500, fl: 98 }
        ]
      },
      {
        key: 'ancient', name: '远古区', en: 'Ancient', icon: '🏛️', color: '#facc15',
        foes: ['dragon', 'fighting'],
        best: [
          { id: 249,   fl: 107, legend: true },
          { id: 250,   fl: 106, legend: true },
          { id: 49310, fl: 105, legend: true, form: '神奇石板' },
          { id: 48701, fl: 104, legend: true, form: '起源形态' },
          { id: 64501, fl: 103, legend: true, form: '灵兽形态' },
          { id: 384,   fl: 103, legend: true },
          { id: 644,   fl: 103, legend: true },
          { id: 150,   fl: 103, legend: true }
        ],
        noLeg: [
          { id: 130, fl: 101 },
          { id: 445, fl: 100 },
          { id: 373, fl: 100 },
          { id: 149, fl: 99 },
          { id: 80,  fl: 98 },
          { id: 518, fl: 98 },
          { id: 628, fl: 98 },
          { id: 472, fl: 98 }
        ]
      },
      {
        key: 'tunnels', name: '隧道区', en: 'Tunnels', icon: '⛏️', color: '#f59e0b',
        foes: ['normal', 'bug', 'flying'],
        best: [
          { id: 64602, fl: 119, legend: true, form: '焰白酋雷姆' },
          { id: 250,   fl: 110, legend: true },
          { id: 643,   fl: 110, legend: true },
          { id: 644,   fl: 108, legend: true },
          { id: 483,   fl: 107, legend: true },
          { id: 486,   fl: 107, legend: true },
          { id: 244,   fl: 106, legend: true },
          { id: 487,   fl: 105, legend: true }
        ],
        noLeg: [
          { id: 289, fl: 102 },
          { id: 464, fl: 102 },
          { id: 462, fl: 101 },
          { id: 526, fl: 100 },
          { id: 149, fl: 100 },
          { id: 609, fl: 100 },
          { id: 348, fl: 99 },
          { id: 409, fl: 99 }
        ]
      }
    ]
  },

  // 4. 自动重放挂机刷取攻略 (farming-guide-v062.png · v0.6.2)
  farmingGuide: {
    version: 'v0.6.2 (build 04653a29e3)',
    date: '2026-12-09',
    author: '@destryyy',
    image: 'assets/farming-guide-v062.png',
    subtitle: '选定目标、开启自动循环挂机 · 全游戏 77 个章节/联盟模拟每小时收益（v0.6.23 起 8 小时离线挂机全额保留经验与道具并按 ×3 速结算）',
    goals: [
      {
        want: '刷金钱',
        icon: '💰',
        accent: '#facc15',
        pick: '联盟之后（After the League）',
        badges: ['₱1.15M / 小时', '137 秒/圈 · 稳赢每圈'],
        desc: '毕业队挂机每小时产钱最高的循环。带一套能速推的队伍：单圈越快，赚得越多。',
        runnersUp: '备选：闪焰队（Team Flare）₱1.11M/h、传说徽章（Legend Badge）₱980K/h。'
      },
      {
        want: '全队战斗经验',
        icon: '⚡',
        accent: '#34d399',
        pick: '关都联盟（Kanto League，整轮联盟循环）',
        badges: ['73M 战斗经验 / 小时'],
        desc: '每次获胜全队 6 只都能拿到经验，即使不出场也有！前排放 1 只单刷主力（如帝牙卢卡），后排带 5 只吃经验升级。',
        runnersUp: '备选：城都联盟 71M/h、合众联盟 66M/h（卡洛斯联盟 v0.6.2 经验已翻倍至 64M/h，且附带 ₱790K/h！）。'
      },
      {
        want: '金钱 + 经验 + 糖果三修',
        icon: '✨',
        accent: '#c084fc',
        pick: '巨人洞窟（Giant Chasm）',
        badges: ['₱740K / h', '33M 战斗经验', '+ 22M 糖果经验 / h'],
        desc: '三项资源综合收益最高的均衡点（按每项相对各自单项冠军的比例综合评定）。',
        runnersUp: '备选：严酷山（Stark Mountain）、关都冠军之路（Kanto Victory Road）。'
      },
      {
        want: '刷经验糖果',
        icon: '🍬',
        accent: '#38bdf8',
        pick: '巨人洞窟（Giant Chasm）',
        badges: ['22M 糖果经验 / h', '33M 战斗经验 / h'],
        desc: '掉落经验糖果折算总经验最高的循环，同时附带高额战斗经验与不俗金钱。',
        runnersUp: '备选：关都冠军之路 17M/h、严酷山 13M/h。糖果掉落存在随机波动，各次挂机略有浮动。'
      }
    ],
    comparison: {
      title: '巨人洞窟 vs 严酷山 深度对比',
      note: '刷金钱与战斗经验选严酷山 · 刷糖果经验选巨人洞窟',
      rows: [
        { name: '巨人洞窟（Giant Chasm）', money: '₱740K', moneyWin: false, battleXp: '33M', battleWin: false, candyXp: '22M', candyWin: true, lap: '139 秒' },
        { name: '严酷山（Stark Mountain）', money: '₱870K', moneyWin: true, battleXp: '40M', battleWin: true, candyXp: '13M', candyWin: false, lap: '147 秒' }
      ]
    },
    candyBuyTable: {
      title: '把刷到的钱全部买大号经验糖果划得来吗？',
      note: '大号经验糖果（Exp. Candy Big）：600K 经验 / ₱96K（每 ₱1 约换 6.3 经验，各地区同价）。表中金钱为练级队自身产出；拿钱买糖每小时仅多出 2.8M–4.9M 经验，因此关都联盟依然稳居第一（卡洛斯联盟凭 ₱780K/h 高额产钱升至第 4！）。',
      rows: [
        { name: '关都联盟（Kanto League）', battleXp: '73M', candyDrops: '—', money: '₱450K', bought: '+ 2.8M', total: '75.5M', top: true },
        { name: '城都联盟（Johto League）', battleXp: '71M', candyDrops: '—', money: '₱460K', bought: '+ 2.9M', total: '73.8M' },
        { name: '合众联盟（Unova League）', battleXp: '66M', candyDrops: '—', money: '₱460K', bought: '+ 2.9M', total: '68.5M' },
        { name: '卡洛斯联盟（Kalos League）', battleXp: '64M', candyDrops: '—', money: '₱780K', bought: '+ 4.9M', total: '68.4M' },
        { name: '丰缘联盟（Hoenn League）', battleXp: '64M', candyDrops: '—', money: '₱450K', bought: '+ 2.8M', total: '66.7M' }
      ]
    },
    topLoops: [
      { name: '巨人洞窟', en: 'Giant Chasm', picked: true, moneyK: 740, battleXpM: 33, candyXpM: 22, totalXpM: 55 },
      { name: '严酷山', en: 'Stark Mountain', picked: false, moneyK: 870, battleXpM: 40, candyXpM: 13, totalXpM: 53 },
      { name: '关都冠军之路', en: 'Kanto Victory Road', picked: false, moneyK: 910, battleXpM: 24, candyXpM: 17, totalXpM: 41 },
      { name: '联盟之后', en: 'After the League', picked: true, moneyK: 1150, battleXpM: 40, candyXpM: 4, totalXpM: 44 },
      { name: '卡洛斯联盟', en: 'Kalos League', picked: false, moneyK: 790, battleXpM: 64, candyXpM: 0, totalXpM: 64 },
      { name: '银河队总部', en: 'Galactic HQ', picked: false, moneyK: 930, battleXpM: 13, candyXpM: 10, totalXpM: 23 },
      { name: '白银山', en: 'Mt. Silver', picked: false, moneyK: 910, battleXpM: 34, candyXpM: 4, totalXpM: 38 },
      { name: '闪焰队', en: 'Team Flare', picked: false, moneyK: 1110, battleXpM: 15, candyXpM: 5, totalXpM: 20 },
      { name: '关都联盟', en: 'Kanto League', picked: true, moneyK: 460, battleXpM: 73, candyXpM: 0, totalXpM: 73 },
      { name: '城都联盟', en: 'Johto League', picked: false, moneyK: 460, battleXpM: 71, candyXpM: 0, totalXpM: 71 },
      { name: '合众联盟', en: 'Unova League', picked: false, moneyK: 470, battleXpM: 66, candyXpM: 0, totalXpM: 66 },
      { name: '卡洛斯冠军之路', en: 'Kalos Victory Road', picked: false, moneyK: 790, battleXpM: 21, candyXpM: 7, totalXpM: 28 },
      { name: '神奥联盟', en: 'Sinnoh League', picked: false, moneyK: 470, battleXpM: 63, candyXpM: 0, totalXpM: 63 },
      { name: '丰缘联盟', en: 'Hoenn League', picked: false, moneyK: 450, battleXpM: 64, candyXpM: 0, totalXpM: 64 },
      { name: '灯塔徽章', en: 'Beacon Badge', picked: false, moneyK: 870, battleXpM: 16, candyXpM: 7, totalXpM: 23 },
      { name: '冰山徽章', en: 'Iceberg Badge', picked: false, moneyK: 870, battleXpM: 17, candyXpM: 6, totalXpM: 23 }
    ],
    footnote: '使用游戏内置战斗引擎（v0.6.2 · 04653a29e3）模拟全游戏 77 个循环（含卡洛斯全部章节与双倍经验联盟），每队模拟 10 圈。金钱收益取 3 套毕业队中的最高值；经验测试阵容为：100 级 ★5 帝牙卢卡打头阵，后排带 5 只 40–70 级待练级宝可梦。v0.6.23 新增：最多 8 小时离线挂机按 ×3 全速结算且全额保留经验与道具。'
  },

  // 5. 树果刷取攻略 (berry-guide-v060.png · v0.6.01)
  berryGuide: {
    version: 'v0.6.01 (build bd2af65dff)',
    date: '2026-12-08',
    author: '@destryyy',
    image: 'assets/berry-guide-v060.png',
    subtitle: '基于 v0.6.01 游戏内置掉落表计算的理论期望 · 自动重放每小时产出',
    v060Changes: 'v0.6.0 树果体系重做：樱子果（Cheri）限定仅遇常见物种 · 墨莓果（Bluk）少见物种 ×2 · 榴石果（Pomeg）宝可梦群概率 ×2 · 蕉香果（Nanab）改为仅使稀有物种 ×2 · 蔓莓果（Razz）不再掉落（背包原有存货保留）。',
    badgeRule: '徽章数量决定可掉落树果池：道路“?”与城镇事件仅在当前章节前本地区拥有足够道馆徽章时才会解锁对应树果——金色蔓莓果、墨莓果与桃桃果需 3 枚徽章；蕉香果、谜芝果与文柚果需 6 枚徽章；星桃果与椰木果需 8 枚徽章。椰木果（Belue）、嘉珍果（Rowap）与榴石果（Pomeg）绝不会在道路掉落（嘉珍果城镇事件需开启游走传说，榴石果需解锁宝可梦群）。',
    goals: [
      {
        want: '椰木果（Belue）',
        effect: '闪光蛋概率 ×2（可叠加至 4 层）',
        accent: '#a78bfa',
        pick: '对战塔商店（Battle Tower Shop）',
        badges: ['250 BP（75 层+）', '必得保底'],
        desc: '唯一稳定保底来源。挂机循环仅能通过城镇事件掉落，每小时最多 0.2 个。',
        runnersUp: '另可通过游戏城柏青哥获取（奖杯奖品概率 2.5%）。'
      },
      {
        want: '星桃果（Starf）',
        effect: '野生闪光概率 ×2',
        accent: '#c084fc',
        pick: '巨人洞窟（Giant Chasm）',
        badges: ['1.0 个 / 小时', '160 秒/圈'],
        desc: '需要章节前拥有本地区 8 枚徽章，因此只有后期高阶循环才会掉落。',
        runnersUp: '备选：卡洛斯冠军之路 0.7/h、严酷山 0.7/h；或在对战塔商店 325 BP 购买（75 层+，较旧版 250 BP 上调）。'
      },
      {
        want: '蕉香果 / 谜芝果（Nanab / Enigma）',
        effect: '稀有 ×2 · 新图鉴 ×3',
        accent: '#facc15',
        pick: '超能徽章（Psychic Badge）',
        badges: ['各 5.2 个 / 小时', '107 秒/圈'],
        desc: '拥有 6+ 地区徽章的高频循环，每小时可触发大量道路“?”掷骰。',
        runnersUp: '备选：巨人洞窟 4.8/h、冰柱徽章 4.5/h；或对战塔商店各 40 BP 购买。'
      },
      {
        want: '金色蔓莓果 / 墨莓果（Golden Razz / Bluk）',
        effect: '捕获率 ×1.5 · 少见物种 ×2',
        accent: '#fbbf24',
        pick: '超能徽章（Psychic Badge）',
        badges: ['金色蔓莓 5.2 / h', '墨莓 5.1 / h', '107 秒/圈'],
        desc: '超能徽章单刷两项均居前列；3–5 枚地区徽章区间也会让这两种树果占比更高。',
        runnersUp: '备选：天秤徽章合计 10/h、喷射徽章合计 9.8/h；或对战塔商店各 40 BP 购买。'
      },
      {
        want: '榴石果（Pomeg）',
        effect: '宝可梦群概率 ×2（v0.6.0 新增）',
        accent: '#f472b6',
        pick: '对战塔商店（卡洛斯）',
        badges: ['40 BP', 'v0.6.0 新增'],
        desc: '绝不会在道路“?”掉落；解锁宝可梦群后城镇事件虽有掉落，但每小时最多仅 0.3 个，直接用 BP 购买最省心。',
        runnersUp: '提示：解锁宝可梦群（Hordes）后，城镇事件掉落概率为 3.1%。'
      },
      {
        want: '兰萨果 / 凰梨果 / 樱子果（Lansat / Pinap / Cheri）',
        effect: '金钱 ×1.25 · 经验 ×1.25 · 仅遇常见',
        accent: '#34d399',
        pick: '虫虫徽章（Bug Badge）',
        badges: ['兰萨/凰梨各 8.3 / h', '樱子 12 / h', '74 秒/圈'],
        desc: '前期章节（0–2 枚地区徽章）：更稀有的高阶树果尚未解锁，掉落份额全部集中在这里。',
        runnersUp: '备选：飞翼徽章 8.2/h、三曜徽章 7.7/h；樱子果也可 40 BP 购买。培育屋常用果（橙橙/桃桃/文柚）：虫虫徽章 37/h。'
      }
    ],
    sources: [
      {
        title: '道路“?”事件',
        subtitle: '每条道具路线 70% 概率 · 需 8+ 地区徽章',
        rows: [
          ['橙橙果 (Oran)', '19%'], ['桃桃果 (Pecha)', '8.4%'], ['樱子果 (Cheri)', '6.3%'],
          ['金色蔓莓果 (Golden Razz)', '4.2%'], ['蕉香果 (Nanab)', '4.2%'], ['墨莓果 (Bluk)', '4.2%'],
          ['谜芝果 (Enigma)', '4.2%'], ['兰萨果 (Lansat)', '4.2%'], ['凰梨果 (Pinap)', '4.2%'],
          ['文柚果 (Sitrus)', '3.1%'], ['星桃果 (Starf)', '0.8%']
        ]
      },
      {
        title: '城镇事件',
        subtitle: '每轮 1 次，每 2–10 分钟最多 1 次 · 8+ 地区徽章',
        rows: [
          ['橙橙果 (Oran)', '5.6%'], ['金色蔓莓果 (Golden Razz)', '3.1%'], ['蕉香果 (Nanab)', '3.1%'],
          ['榴石果 (Pomeg)', '3.1%'], ['樱子果 (Cheri)', '3.1%'], ['谜芝果 (Enigma)', '3.1%'],
          ['嘉珍果 (Rowap)', '3.1%'], ['椰木果 (Belue)', '2.7%'], ['墨莓果 (Bluk)', '2.3%'],
          ['兰萨果 (Lansat)', '2.3%'], ['凰梨果 (Pinap)', '2.3%'], ['桃桃果 (Pecha)', '2.3%'],
          ['星桃果 (Starf)', '1.7%'], ['文柚果 (Sitrus)', '1.5%']
        ]
      },
      {
        title: '对战塔商店',
        subtitle: '消耗对战点数 (BP)，常驻有货',
        rows: [
          ['金色蔓莓果 (Golden Razz)', '40 BP'], ['樱子果 (Cheri)', '40 BP'], ['墨莓果 (Bluk)', '40 BP'],
          ['蕉香果 (Nanab)', '40 BP'], ['谜芝果 (Enigma)', '40 BP'], ['星桃果 (Starf · 75层+)', '325 BP'],
          ['嘉珍果 (Rowap)', '40 BP'], ['榴石果 (Pomeg)', '40 BP'], ['椰木果 (Belue · 75层+)', '250 BP']
        ]
      },
      {
        title: '游戏城柏青哥',
        subtitle: '每次落入奖杯（每球 1 项奖品）',
        rows: [
          ['橙橙果 (Oran)', '17%'], ['桃桃果 (Pecha)', '9%'], ['樱子果 (Cheri)', '8.5%'],
          ['兰萨果 (Lansat)', '5%'], ['凰梨果 (Pinap)', '5%'], ['文柚果 (Sitrus)', '5%'],
          ['金色蔓莓果 (Golden Razz)', '3%'], ['蕉香果 (Nanab)', '3%'], ['谜芝果 (Enigma)', '3%'],
          ['嘉珍果 (Rowap)', '3%'], ['椰木果 (Belue)', '2.5%'], ['星桃果 (Starf)', '1.5%']
        ]
      },
      {
        title: '地下探险',
        subtitle: '每次战利品掷骰 · 200 层+（越深越好）',
        rows: [
          ['金色蔓莓果 (Golden Razz)', '0.7%'], ['蕉香果 (Nanab)', '0.7%'], ['墨莓果 (Bluk)', '0.7%'],
          ['谜芝果 (Enigma)', '0.7%'], ['星桃果 (Starf)', '0.6%'], ['樱子果 (Cheri)', '0.1%'],
          ['兰萨果 (Lansat)', '0.1%'], ['凰梨果 (Pinap)', '0.1%']
        ]
      }
    ],
    topLoops: [
      { name: '超能徽章', en: 'Psychic Badge', picked: true, total: 39.1, starf: 0, oran: 37, rarities: [0, 21.1, 18.0] },
      { name: '巨人洞窟', en: 'Giant Chasm', picked: true, total: 37.3, starf: 0.97, oran: 34, rarities: [1.1, 19.6, 16.6] },
      { name: '冰柱徽章', en: 'Freeze Badge', picked: false, total: 33.6, starf: 0, oran: 31, rarities: [0, 18.2, 15.4] },
      { name: '毁坏的世界', en: 'Distortion World', picked: false, total: 32.8, starf: 0, oran: 31, rarities: [0, 17.8, 15.0] },
      { name: '龙螺旋之塔', en: 'Dragonspiral Tower', picked: false, total: 31.1, starf: 0, oran: 29, rarities: [0, 16.8, 14.3] },
      { name: '虫虫徽章', en: 'Bug Badge', picked: true, total: 29.5, starf: 0, oran: 37, rarities: [0, 0.5, 29.0] },
      { name: '飞翼徽章', en: 'Zephyr Badge', picked: false, total: 29.2, starf: 0, oran: 36, rarities: [0, 0.5, 28.7] },
      { name: '天秤徽章', en: 'Balance Badge', picked: false, total: 28.6, starf: 0, oran: 33, rarities: [0, 10.7, 17.9] },
      { name: '卡洛斯冠军之路', en: 'Kalos Victory Road', picked: false, total: 28.0, starf: 0.68, oran: 26, rarities: [0.8, 14.5, 12.7] },
      { name: '三曜徽章', en: 'Trio Badge', picked: false, total: 27.4, starf: 0, oran: 34, rarities: [0, 0.5, 26.9] },
      { name: '喷射徽章', en: 'Jet Badge', picked: false, total: 27.2, starf: 0, oran: 31, rarities: [0, 10.2, 17.0] },
      { name: '绿色徽章', en: 'Earth Badge', picked: false, total: 26.5, starf: 0, oran: 25, rarities: [0, 14.4, 12.1] },
      { name: '巴尔法姆香殿', en: 'Parfum Palace', picked: false, total: 26.1, starf: 0, oran: 33, rarities: [0, 0.5, 25.6] },
      { name: '升龙徽章', en: 'Rising Badge', picked: false, total: 26.0, starf: 0, oran: 24, rarities: [0, 14.1, 11.9] }
    ],
    footnote: '数值为根据 v0.6.01 游戏掉落表计算的理论期望，而非实测样本。单圈耗时沿用挂机攻略模拟器数据（毕业队每圈必胜）。城镇事件按每圈计 1 次、每小时最多 6 次估算。对战塔 BP 与柏青哥球不计入每小时循环产出。'
  },

  // 6. 超级石获取指南 (mega-stone-finder-v0625.png · v0.6.25 + v0.6.252 全渠道防非保底实装)
  megaStoneFinder: {
    version: 'v0.6.25 (build 4fb5e1334c · 含 v0.6.252 保底)',
    date: '2026-12-15',
    author: '@destryyy',
    image: 'assets/mega-stone-finder-v0625.png',
    rules: [
      {
        icon: '🔓',
        title: '先通关卡洛斯联盟',
        text: '除 4 处卡洛斯主线剧情赠送的超级石外，其余全部获取途径均需通关卡洛斯联盟后才解锁。在此之前卡洛斯独立隔离，卡洛斯拿到的超级石只能用于卡洛斯宝可梦。'
      },
      {
        icon: '✨',
        title: '普通石与异色石分开 · 全渠道防非保底（v0.6.25–v0.6.252）',
        text: '42 种超级石各分普通/异色共 84 颗。野生与隐藏点首颗 10% 为异色、第二颗必出所缺颜色；团战拿到普通石后 Boss 永远刷异色。v0.6.252 全渠道已实装防非保底：野生（1% 连 100 次 / 1.5% 连 75 次 / 3% 连 50 次起每场 +0.5%）、隐藏点（连 35 次起 +0.5%）、地下至尊晶洞（连 10 颗起 +2.5%）、团战（普通 30 胜起 +0.5% / 异色 10 胜起 +1%）。'
      },
      {
        icon: '⭐',
        title: '已升阶可直接超级进化（放生返石 · 每队限 1 只）',
        text: '无论是否升阶都可直接超级进化并保留等阶！普通超级消耗物种对应稀有度宝石（至少罕见，600 种族值以上保底稀有）。v0.6.24 已在界面移除「取回超级石」按钮（超级进化不可逆，放生仍返还石头）；每队限 1 只超级且不可交换。'
      }
    ],
    legendaryRaidNote: '👑 传说超级进化不需要超级石！通关卡洛斯联盟后每周二开启「传说超级团体战」（12 月 15 日起每周轮换 1 只），需持有对应普通形态入场（如蒂安希进超级蒂安希）。先进入 1% 捕获阶段（每胜 1 球，Lv.100），捕获后解锁精英 I–V（精英 I / II / IV / V 各送 1 颗至尊宝石，精英 III 送边框），通关后再开启异色阶段（同样每胜 1%）！传说超级为至尊稀有度，仅用至尊宝石升阶且不可退回。',
    footnote: '数据提取自游戏内置超级石表（v0.6.25 · build 4fb5e1334c）并同步 v0.6.252 源码防非保底参数：野生掉落（1%/1.5%/3% 分别 100/75/50 次后每次 +0.5%）、地图隐藏点（1% 基础，v0.6.25 为 30 次、v0.6.252 微调为 35 次后每次 +0.5%，间隔 15 场任意战斗）、地下至尊晶洞（10% 基础，10 颗后每颗 +2.5%）。团战每整点有 7.5% 概率开启/关闭；目标类超级石在达成后下一次检测自动发放。',
    story: [
      {
        ids: [70031, 70061, 70062, 70091],
        stoneZh: '御三家超级石（三选一）',
        stoneEn: 'Starter stone',
        chapter: '密阿雷市章节（Lumiose City）',
        detail: '布拉塔诺博士研究所：赠送你所选关都御三家对应的超级石（妙蛙种子→妙蛙花石，小火龙→喷火龙石 X 或 Y 自选，杰尼龟→水箭龟石）。'
      },
      {
        ids: [73031],
        stoneZh: '大嘴娃进化石',
        stoneEn: 'Mawilite',
        chapter: '巴尔法姆香殿章节（Parfum Palace）',
        detail: '在「地连洞窟（Connecting Cave）」击败冷静的超级大嘴娃：击倒即可获得超级石（战败则判定失败）。'
      },
      {
        ids: [74481],
        stoneZh: '路卡利欧进化石',
        stoneEn: 'Lucarionite',
        chapter: '植物徽章章节（Plant Badge）',
        detail: '在「精通之塔（Tower of Mastery）」随路卡利欧一同获赠（可尔妮道馆在战斗徽章，但游戏把精通之塔剧情安排在下一章植物徽章）。'
      },
      {
        ids: [72481],
        stoneZh: '班基拉斯进化石',
        stoneEn: 'Tyranitarite',
        chapter: '卡洛斯冠军之路章节（Victory Road）',
        detail: '在「冠军之路（Victory Road）」击败冷静的超级班基拉斯：击倒即可获得超级石（战败则判定失败）。'
      }
    ],
    wildDrops: [
      { id: 70031, stoneZh: '妙蛙花进化石', stoneEn: 'Venusaurite', family: '野生 妙蛙种子（全家族计入）', place: '常磐森林（关都 · 灰色/绿色徽章章节）', cond: '☀️ 白天', rate: '1%' },
      { id: 70061, stoneZh: '喷火龙进化石 X / Y', stoneEn: 'Charizardite X / Y', family: '野生 小火龙（全家族计入）', place: '3 号 / 9 号道路（关都 · 蓝色/彩虹徽章章节）', cond: '🌙 夜晚', rate: '1%' },
      { id: 70091, stoneZh: '水箭龟进化石', stoneEn: 'Blastoisinite', family: '野生 杰尼龟（全家族计入）', place: '1 号道路 / 黄金球大桥（关都 · 灰色/绿色/蓝色徽章章节）', cond: '🌧️ 雨天', rate: '1%' },
      { id: 70151, stoneZh: '大针蜂进化石', stoneEn: 'Beedrillite', family: '野生 独角虫 / 铁壳蛹（全家族计入）', place: '常磐森林（关都 · 灰色/绿色徽章章节）', cond: '☀️ 白天', rate: '1%' },
      { id: 71271, stoneZh: '凯罗斯进化石', stoneEn: 'Pinsirite', family: '野生 凯罗斯', place: '自然公园（城都）或 狩猎地带（关都/丰缘 · 魅影/粉红/送神火山章节）', cond: '☀️ 白天', rate: '3%' },
      { id: 72121, stoneZh: '巨钳螳螂进化石', stoneEn: 'Scizorite', family: '野生 飞天螳螂（全家族计入）', place: '自然公园（城都 · 魅影徽章章节）', cond: '☀️ 白天', rate: '3%' },
      { id: 72141, stoneZh: '赫拉克罗斯进化石', stoneEn: 'Heracronite', family: '野生 赫拉克罗斯', place: '33 号 / 42 号道路（城都 · 昆虫徽章/愤怒之湖章节）', cond: '☀️ 白天', rate: '3%' },
      { id: 72291, stoneZh: '黑鲁加进化石', stoneEn: 'Houndoominite', family: '野生 戴鲁比 / 黑鲁加', place: '任意剧情章节', cond: '🌙 夜晚', rate: '1.5%' },
      { id: 72481, stoneZh: '班基拉斯进化石', stoneEn: 'Tyranitarite', family: '野生 幼基拉斯 / 沙基拉斯 / 班基拉斯', place: '任意剧情章节', cond: '任意时间', rate: '3%' },
      { id: 72541, stoneZh: '蜥蜴王进化石', stoneEn: 'Sceptilite', family: '野生 木守宫（全家族计入）', place: '101 / 119 号道路（丰缘 · 岩石/白羽徽章章节）', cond: '☀️ 白天', rate: '1%' },
      { id: 72571, stoneZh: '火焰鸡进化石', stoneEn: 'Blazikenite', family: '野生 火稚鸡（全家族计入）', place: '102–103 号道路（丰缘 · 岩石徽章章节）', cond: '🌙 夜晚', rate: '1%' },
      { id: 72601, stoneZh: '巨沼怪进化石', stoneEn: 'Swampertite', family: '野生 水跃鱼（全家族计入）', place: '104 号道路（丰缘 · 岩石/天秤徽章章节）', cond: '🌧️ 雨天', rate: '1%' },
      { id: 73031, stoneZh: '大嘴娃进化石', stoneEn: 'Mawilite', family: '野生 大嘴娃', place: '任意剧情章节', cond: '任意时间', rate: '3%' },
      { id: 73061, stoneZh: '波士可多拉进化石', stoneEn: 'Aggronite', family: '野生 可可多拉（全家族计入）', place: '石之洞窟（丰缘 · 拳击徽章章节）', cond: '任意时间', rate: '1%' },
      { id: 74281, stoneZh: '长耳兔进化石', stoneEn: 'Lopunnite', family: '野生 卷卷耳（全家族计入）', place: '互动广场 / 花苑花田（神奥 · 遗迹/森林徽章章节）', cond: '任意时间', rate: '1%' }
    ],
    raids: [
      { id: 70801, stoneZh: '呆壳兽进化石', stoneEn: 'Slowbronite', place: '12–13 号道路（关都 · 粉红徽章）', cond: '🌧️ 雨天', rate: '3%' },
      { id: 71301, stoneZh: '暴鲤龙进化石', stoneEn: 'Gyaradosite', place: '愤怒之湖（城都 · 愤怒之湖）', cond: '⛈️ 雷暴', rate: '3%' },
      { id: 73591, stoneZh: '阿勃梭鲁进化石', stoneEn: 'Absolite', place: '120 号道路（丰缘 · 白羽徽章）', cond: '⛈️ 雷暴', rate: '3%' },
      { id: 74601, stoneZh: '暴雪王进化石', stoneEn: 'Abomasite', place: '216 / 217 号道路（神奥 · 冰河徽章）', cond: '🌨️ 暴风雪', rate: '3%' },
      { id: 70181, stoneZh: '大比鸟进化石', stoneEn: 'Pidgeotite', place: '1 号 / 2 号道路（关都 · 灰色徽章）', cond: '🌪️ 狂风', rate: '3%' },
      { id: 73101, stoneZh: '雷电兽进化石', stoneEn: 'Manectite', place: '110 号道路（丰缘 · 电力徽章）', cond: '⛈️ 雷暴', rate: '3%' },
      { id: 73341, stoneZh: '七夕青鸟进化石', stoneEn: 'Altarianite', place: '114 号道路（丰缘 · 烟囱山）', cond: '🌪️ 狂风', rate: '3%' },
      { id: 73621, stoneZh: '冰鬼护进化石', stoneEn: 'Glalitite', place: '送神火山山顶（丰缘 · 送神火山）', cond: '❄️ 下雪', rate: '3%' },
      { id: 73191, stoneZh: '巨牙鲨进化石', stoneEn: 'Sharpedonite', place: '124 号道路（丰缘 · 心灵徽章）', cond: '🌧️ 雨天', rate: '3%' },
      { id: 74481, stoneZh: '路卡利欧进化石', stoneEn: 'Lucarionite', place: '精通之塔（卡洛斯 · 植物徽章 / 可尔妮 · 仅在团战开启时，约每 14 小时刷 1 小时）', cond: '✨ 必出异色', rate: '✨ 100%', alwaysShiny: true }
    ],
    mapSpots: [
      { id: 70941, stoneZh: '耿鬼进化石', stoneEn: 'Gengarite', req: '队伍携带「耿鬼」开启「粉红徽章（Soul Badge）」章节 → 宝可梦塔（关都）', cond: '任意时间', rate: '1%' },
      { id: 71811, stoneZh: '电龙进化石', stoneEn: 'Ampharosite', req: '队伍携带「电龙」开启「钢铁徽章（Mineral Badge）」章节 → 光辉灯塔（城都）', cond: '任意时间', rate: '1%' },
      { id: 73081, stoneZh: '恰雷姆进化石', stoneEn: 'Medichamite', req: '队伍携带「恰雷姆」开启「送神火山（Mt. Pyre）」章节 → 送神火山山顶（丰缘）', cond: '🌫️ 起雾', rate: '1%' },
      { id: 73231, stoneZh: '喷火驼进化石', stoneEn: 'Cameruptite', req: '队伍携带「喷火驼」开启「烈焰徽章（Heat Badge）」章节 → 112 号道路（丰缘）', cond: '☀️ 烈日', rate: '1%' },
      { id: 73541, stoneZh: '诅咒娃娃进化石', stoneEn: 'Banettite', req: '队伍携带「诅咒娃娃」开启「送神火山（Mt. Pyre）」章节 → 送神火山山顶（丰缘）', cond: '🌙 夜晚', rate: '1%' },
      { id: 74751, stoneZh: '艾路雷朵进化石', stoneEn: 'Galladite', req: '队伍同时携带「艾路雷朵 + 沙奈朵」开启「铺石徽章（Cobble Badge）」章节 → 209 号道路（神奥）', cond: '任意时间', rate: '1%' }
    ],
    goalsAndOther: [
      { id: 72821, stoneZh: '沙奈朵进化石', stoneEn: 'Gardevoirite', cat: 'rank5', catLabel: '⭐ Rank 5', req: '将 1 只「沙奈朵」升至 Rank 5（异色沙奈朵升至 Rank 5 得异色石）', rate: '100%' },
      { id: 73731, stoneZh: '暴飞龙进化石', stoneEn: 'Salamencite', cat: 'rank5', catLabel: '⭐ Rank 5', req: '将 1 只「暴飞龙」升至 Rank 5（异色暴飞龙升至 Rank 5 得异色石）', rate: '100%' },
      { id: 74451, stoneZh: '烈咬陆鲨进化石', stoneEn: 'Garchompite', cat: 'rank5', catLabel: '⭐ Rank 5', req: '将 1 只「烈咬陆鲨」升至 Rank 5（异色烈咬陆鲨升至 Rank 5 得异色石）', rate: '100%' },
      { id: 73761, stoneZh: '巨金怪进化石', stoneEn: 'Metagrossite', cat: 'tower', catLabel: '🗼 对战塔', req: '通关对战塔第 165 层（通关第 200 层获得异色石）', rate: '100%' },
      { id: 71151, stoneZh: '袋兽进化石', stoneEn: 'Kangaskhanite', cat: 'egg', catLabel: '🥚 孵蛋', req: '在培育屋寄存袋兽并获得 1 颗袋兽蛋（拿到蛋即发放；闪光蛋给异色石）', rate: '100%' },
      { id: 75311, stoneZh: '差不多娃娃进化石', stoneEn: 'Audinite', cat: 'daycare', catLabel: '🏡 培育屋', req: '在培育屋寄存差不多娃娃期间累计孵化 25 颗蛋（v0.6.2 由 100 蛋大幅下调；异色计异色石）', rate: '100%' },
      { id: 70651, stoneZh: '胡地进化石', stoneEn: 'Alakazite', cat: 'casino', catLabel: '🎰 赌场', req: '游戏城推币机：每累计游玩 3,300 次会在币台掉落奖励超级石，推下即得', rate: '100%' },
      { id: 71421, stoneZh: '化石翼龙进化石', stoneEn: 'Aerodactylite', cat: 'geode', catLabel: '💎 至尊晶洞', req: '开启「至尊晶洞（Supreme Geode）」（地下探险 150 层+ 掉落，200 层+ 更频繁）', rate: '10%' },
      { id: 72081, stoneZh: '大钢蛇进化石', stoneEn: 'Steelixite', cat: 'geode', catLabel: '💎 至尊晶洞', req: '开启「至尊晶洞（Supreme Geode）」（地下探险 150 层+ 掉落，200 层+ 更频繁）', rate: '10%' },
      { id: 73021, stoneZh: '勾魂眼进化石', stoneEn: 'Sablenite', cat: 'geode', catLabel: '💎 至尊晶洞', req: '开启「至尊晶洞（Supreme Geode）」（地下探险 150 层+ 掉落，200 层+ 更频繁）', rate: '10%' }
    ],
    azIndex: [
      { id: 74601, en: 'Abomasite', zh: '暴雪王石', tags: ['⚡'] },
      { id: 73591, en: 'Absolite', zh: '阿勃梭鲁石', tags: ['⚡'] },
      { id: 71421, en: 'Aerodactylite', zh: '化石翼龙石', tags: ['💎'] },
      { id: 73061, en: 'Aggronite', zh: '波士可多拉石', tags: ['🌿'] },
      { id: 70651, en: 'Alakazite', zh: '胡地石', tags: ['🎰'] },
      { id: 73341, en: 'Altarianite', zh: '七夕青鸟石', tags: ['⚡'] },
      { id: 71811, en: 'Ampharosite', zh: '电龙石', tags: ['❓'] },
      { id: 75311, en: 'Audinite', zh: '差不多娃娃石', tags: ['🏡'] },
      { id: 73541, en: 'Banettite', zh: '诅咒娃娃石', tags: ['❓'] },
      { id: 70151, en: 'Beedrillite', zh: '大针蜂石', tags: ['🌿'] },
      { id: 70091, en: 'Blastoisinite', zh: '水箭龟石', tags: ['🎁', '🌿'] },
      { id: 72571, en: 'Blazikenite', zh: '火焰鸡石', tags: ['🌿'] },
      { id: 73231, en: 'Cameruptite', zh: '喷火驼石', tags: ['❓'] },
      { id: 70061, en: 'Charizardite X', zh: '喷火龙石 X', tags: ['🎁', '🌿'] },
      { id: 70062, en: 'Charizardite Y', zh: '喷火龙石 Y', tags: ['🎁', '🌿'] },
      { id: 74751, en: 'Galladite', zh: '艾路雷朵石', tags: ['❓'] },
      { id: 74451, en: 'Garchompite', zh: '烈咬陆鲨石', tags: ['⭐'] },
      { id: 72821, en: 'Gardevoirite', zh: '沙奈朵石', tags: ['⭐'] },
      { id: 70941, en: 'Gengarite', zh: '耿鬼石', tags: ['❓'] },
      { id: 73621, en: 'Glalitite', zh: '冰鬼护石', tags: ['⚡'] },
      { id: 71301, en: 'Gyaradosite', zh: '暴鲤龙石', tags: ['⚡'] },
      { id: 72141, en: 'Heracronite', zh: '赫拉克罗斯石', tags: ['🌿'] },
      { id: 72291, en: 'Houndoominite', zh: '黑鲁加石', tags: ['🌿'] },
      { id: 71151, en: 'Kangaskhanite', zh: '袋兽石', tags: ['🥚'] },
      { id: 74281, en: 'Lopunnite', zh: '长耳兔石', tags: ['🌿'] },
      { id: 74481, en: 'Lucarionite', zh: '路卡利欧石', tags: ['🎁', '⚡'] },
      { id: 73101, en: 'Manectite', zh: '雷电兽石', tags: ['⚡'] },
      { id: 73031, en: 'Mawilite', zh: '大嘴娃石', tags: ['🎁', '🌿'] },
      { id: 73081, en: 'Medichamite', zh: '恰雷姆石', tags: ['❓'] },
      { id: 73761, en: 'Metagrossite', zh: '巨金怪石', tags: ['🗼'] },
      { id: 70181, en: 'Pidgeotite', zh: '大比鸟石', tags: ['⚡'] },
      { id: 71271, en: 'Pinsirite', zh: '凯罗斯石', tags: ['🌿'] },
      { id: 73021, en: 'Sablenite', zh: '勾魂眼石', tags: ['💎'] },
      { id: 73731, en: 'Salamencite', zh: '暴飞龙石', tags: ['⭐'] },
      { id: 72541, en: 'Sceptilite', zh: '蜥蜴王石', tags: ['🌿'] },
      { id: 72121, en: 'Scizorite', zh: '巨钳螳螂石', tags: ['🌿'] },
      { id: 73191, en: 'Sharpedonite', zh: '巨牙鲨石', tags: ['⚡'] },
      { id: 70801, en: 'Slowbronite', zh: '呆壳兽石', tags: ['⚡'] },
      { id: 72081, en: 'Steelixite', zh: '大钢蛇石', tags: ['💎'] },
      { id: 72601, en: 'Swampertite', zh: '巨沼怪石', tags: ['🌿'] },
      { id: 72481, en: 'Tyranitarite', zh: '班基拉斯石', tags: ['🎁', '🌿'] },
      { id: 70031, en: 'Venusaurite', zh: '妙蛙花石', tags: ['🎁', '🌿'] }
    ]
  },

  // 7. 能量方块与口味指南 (tastes-guide.png · v0.6.01)
  tastesGuide: {
    version: 'v0.6.01 (build bd2af65dff)',
    date: '2026-12-08',
    author: '@destryyy',
    image: 'assets/tastes-guide.png',
    subtitle: '一喜一厌 · 喂满约 +20% · 选出最能赢下高难 Boss 战的口味组合（含卡洛斯多丽米亚 9 种造型配方）',
    concepts: [
      {
        badge: '核心规则 · 喜 + 厌',
        accent: '#a78bfa',
        title: '什么是口味（Taste）？',
        metrics: ['喜欢 ≈ +20%', '讨厌 = 锁定舍弃项（−20%）'],
        desc: '每只宝可梦可以「喜欢」一种口味（对应能力大幅提升）并「讨厌」另一种口味（对应能力下降）。持续投喂目标颜色时，其余多余的喜欢口味会逐渐消退。',
        note: '注意：不能直接投喂它讨厌的颜色，必须先用彩虹能量方块洗出想要的讨厌口味。'
      },
      {
        badge: '培养目标 · 赢下 Boss 战',
        accent: '#34d399',
        title: '如何挑选最佳口味组合？',
        metrics: ['堆高核心输出', '舍弃无用属性'],
        desc: '最佳搭配不是“按宝可梦属性配色”，而是选最能帮它赢下硬仗的组合——通常提高它实战真正用来打伤害的「攻击」或「特攻」，并讨厌它完全用不上的属性。',
        note: '物攻手 → 喜欢红色（攻击）；特攻手 → 喜欢蓝色（特攻）；需要抢先手（对战塔等）→ 喜欢粉色（速度）。讨厌用不到的另一项输出或速度即可（可在任意宝可梦档案弹窗查看精准算分推荐）。'
      }
    ],
    blocks: [
      { key: 'red',    name: '红色方块', en: 'Red',    flavor: '辣味 (Spicy)',  stat: '攻击 (Attack)',  color: '#ef4444' },
      { key: 'yellow', name: '黄色方块', en: 'Yellow', flavor: '酸味 (Sour)',   stat: '防御 (Defense)', color: '#eab308' },
      { key: 'blue',   name: '蓝色方块', en: 'Blue',   flavor: '涩味 (Dry)',    stat: '特攻 (Sp. Atk)', color: '#3b82f6' },
      { key: 'green',  name: '绿色方块', en: 'Green',  flavor: '苦味 (Bitter)', stat: '特防 (Sp. Def)', color: '#22c55e' },
      { key: 'pink',   name: '粉色方块', en: 'Pink',   flavor: '甜味 (Sweet)',  stat: '速度 (Speed)',   color: '#ec4899' }
    ],
    furfrouTrims: [
      { id: 67606, zh: '绅士造型', en: 'Dandy',     like: ['red'],           hate: ['yellow', 'blue'],  ruleText: '喜欢 红色 · 讨厌 黄色 或 蓝色' },
      { id: 67608, zh: '歌舞伎造型', en: 'Kabuki',  like: ['red'],           hate: ['green', 'pink'],   ruleText: '喜欢 红色 · 讨厌 绿色 或 粉色' },
      { id: 67602, zh: '星形造型', en: 'Star',      like: ['yellow'],        hate: ['blue', 'pink'],    ruleText: '喜欢 黄色 · 讨厌 蓝色 或 粉色' },
      { id: 67603, zh: '菱形造型', en: 'Diamond',   like: ['yellow', 'blue'], hate: ['red', 'green'],   ruleText: '喜欢 黄色 或 蓝色 · 讨厌 红色 或 绿色' },
      { id: 67609, zh: '国王造型', en: 'Pharaoh',   like: ['blue'],          hate: ['yellow', 'pink'],  ruleText: '喜欢 蓝色 · 讨厌 黄色 或 粉色' },
      { id: 67605, zh: '贵妇造型', en: 'Matron',    like: ['green'],         hate: ['red', 'pink'],     ruleText: '喜欢 绿色 · 讨厌 红色 或 粉色' },
      { id: 67607, zh: '女王造型', en: 'La Reine',  like: ['green'],         hate: ['yellow', 'blue'],  ruleText: '喜欢 绿色 · 讨厌 黄色 或 蓝色' },
      { id: 67601, zh: '心形造型', en: 'Heart',     like: ['pink'],          hate: ['red', 'green'],    ruleText: '喜欢 粉色 · 讨厌 红色 或 绿色' },
      { id: 67604, zh: '淑女造型', en: 'Debutante', like: ['pink'],          hate: ['yellow', 'blue'],  ruleText: '喜欢 粉色 · 讨厌 黄色 或 蓝色' }
    ],
    steps: [
      { num: '1', title: '彩虹方块 → 锁定讨厌', desc: '先持续投喂彩虹能量方块（Rainbow），直到洗出目标「讨厌」的口味。这一步不用管它当前喜欢什么。' },
      { num: '2', title: '投喂目标喜欢颜色', desc: '在合众对战塔商店购买对应颜色的能量方块（20 BP / 个），一直喂到喜欢加成拉满（约 +20%）。' },
      { num: '3', title: '完成 / 修正方法', desc: '讨厌洗歪了？继续喂彩虹方块直到翻转；喜欢歪了？继续喂目标颜色的方块，直到多余口味消退即可。' }
    ],
    shopTip: '商店贴士：单色能量方块 20 BP / 个，彩虹能量方块 150 BP / 个（合众地区对战塔商店）。务必先用彩虹方块锁定「讨厌」，再花 BP 买目标颜色喂「喜欢」——切勿提前乱喂未决定的颜色。',
    footnote: '喜欢加成上限约 +20%。优先选择宝可梦实战输出依赖的能力，舍弃无用项：彩虹锁讨厌 → 喂目标单色拉满。卡洛斯多丽米亚的造型直接由当前的「喜欢 + 讨厌」组合决定，每次喂方块都可能切换造型。'
  },

  // 8. 超级团体战机制与概率指南 (mega-raids-guide-v0625.png · v0.6.25 + v0.6.252 异色保底微调)
  megaRaidsGuide: {
    version: 'v0.6.25 (build 4fb5e1334c · 含保底)',
    date: '2026-12-15',
    author: '@destryyy',
    image: 'assets/mega-raids-guide-v0625.png',
    subtitle: '超级团体战保底版机制与概率：普通石约 25 胜出货（224 胜必出）· 异色石约 13 胜出货（102 胜必出）',
    rules: [
      { icon: '🔓', title: '解锁条件', text: '通关卡洛斯联盟，且推图抵达对应章节后即可看到该团体战。全游戏共 10 场超级团体战，每场各有普通石与异色石两颗。' },
      { icon: '⏰', title: '刷新时段（约每 14 小时开 1 小时）', text: '每场团体战各自独立计时：开启后接管对应道路 1 小时并伴随专属天气，全图大约每 2 小时就会有至少 1 场在线。' },
      { icon: '⚔️', title: '重复挑战 & 防非保底（Lv.100）', text: '100 级 Boss 战，无法捕获。击败后可无限次重复挑战，每次获胜都是新的掉石判定，且每次未出货都会累积保底让下一场掉率更高！' }
    ],
    dropBreakdown: {
      totalRate: '3% 起',
      totalSub: '初始单胜 3%，随未出货连胜逐步上涨（战败无掉落）',
      normalRate: '~25 胜',
      normalOneIn: '3% 起，连 30 胜未出后每胜 +0.5% · 最晚 224 胜必出',
      shinyRate: '~13 胜',
      shinyOneIn: '3% 起，v0.6.25 为 5 胜后 / v0.6.252 微调为 10 胜后每胜 +1% · 必出上限约 102–107 胜',
      notes: [
        '眼前的超级 Boss 决定掉落石头类型：普通超级（未拿普通石前占 90% 场次）只能掉普通石；异色超级（初始占 10%，拿到普通石后 100% 必刷异色）只能掉异色石。',
        '每颗石头只掉一次：拿到普通石后，该团战今后每场都是异色超级，所有胜场都直冲异色石！异色保底会计入此前刷普通石期间打过的所有未掉石异色场次。'
      ]
    },
    oddsTable: [
      { wins: '5 胜',  normal: 14,   normalLabel: '14%',   shiny: 14,   shinyLabel: '14%' },
      { wins: '10 胜', normal: 26,   normalLabel: '26%',   shiny: 37,   shinyLabel: '37%' },
      { wins: '15 胜', normal: 37,   normalLabel: '37%',   shiny: 65,   shinyLabel: '65%' },
      { wins: '20 胜', normal: 46,   normalLabel: '46%',   shiny: 85,   shinyLabel: '85%' },
      { wins: '25 胜', normal: 53,   normalLabel: '53%',   shiny: 95,   shinyLabel: '95%' },
      { wins: '30 胜', normal: 60,   normalLabel: '60%',   shiny: 99,   shinyLabel: '99%' },
      { wins: '40 胜', normal: 78,   normalLabel: '78%',   shiny: 100,  shinyLabel: '>99.9%' },
      { wins: '50 胜', normal: 93,   normalLabel: '93%',   shiny: 100,  shinyLabel: '>99.9%' },
      { wins: '75 胜', normal: 100,  normalLabel: '>99.9%', shiny: 100, shinyLabel: '>99.9%' }
    ],
    oddsSummary: '中位数期望（v0.6.25 保底曲线）：半数玩家 23 胜内拿普通石（最晚 224 胜必出）；随后全刷异色，半数在 13 胜内拿异色石（102 胜必出，v0.6.252 起异色保底起算由 5 胜微调至 10 胜）。每场团战保底与掉率各自独立计数。',
    lucarioException: '✨ 路卡利欧石是唯一例外：精通之塔的超级路卡利欧永远为异色，首次获胜即 100% 掉落异色路卡利欧进化石（无专属天气，到手后永久消失）。它显示在「植物徽章」章节地图上（可尔妮道馆在战斗徽章，但游戏将精通之塔放在下一章），与其他团战一样约每 14 小时刷 1 小时（全服同步时段），非开启时段不出现；普通路卡利欧石来自卡洛斯主线同章节。',
    footnote: '基于游戏内置超级团体战规则（v0.6.25 · build 4fb5e1334c）：单胜基础 3%，普通石 30 胜无出后每胜 +0.5%，异色石 5 胜无出后每胜 +1%（注：v0.6.252 源码已微调为 10 胜后 +1%）；拿到普通石前 10% 遇异色，拿到后 100% 遇异色。N 胜累计概率 = 1 − ∏(1 − 第 i 胜掉率)。'
  },

  // 8B. 异色传说超级团体战梯队榜 (shiny-legendary-mega-raids-v06247.png · v0.6.247 · 27,000 场实测模拟)
  shinyLegendaryMegaRaids: {
    version: 'v0.6.247 · 27,000 场实测模拟',
    date: '2026-12-16',
    author: 'PokéCatch Helper',
    image: 'assets/shiny-legendary-mega-raids-v06247.png',
    subtitle: '针对全部 8 只 ✦ 传说超级 Boss（超梦 X/Y、拉帝亚斯/欧斯、烈空坐、蒂安希、原始盖欧卡/固拉多）的全图鉴实战贡献排名 · 每队限 1 超级 + 1 传说',
    bosses: [71501, 71502, 73801, 73811, 73841, 77191, 73821, 73831],
    method: '算法说明：面对每只 Boss，分别取游戏内置「自动配队（Optimize）」评分前 40 的宝可梦与全部 50 只超级进化，逐一替换进该 Boss 最优阵容的对应槽位（超级替超级、传说替传说），在游戏 v0.6.247 本体代码中实测 40 场 ✦ 级战斗（总计 27,000 场）。以对 Boss 造成的血量占比（获胜 = 100%）换算为 0–100 分（取单只 Boss 最高贡献分，同分按适用 Boss 数量排序）。全员按非异色、Lv.100、Rank 5、无口味测算（异色 +10%~+20% 对全员同比例生效，排名几乎不变；2 分以内差距属随机波动）。',
    footnote: '颜色/花纹形态（如花洁夫人、萌芽鹿等）合并计为同一物种。基于游戏本体 v0.6.247 引擎 27,000 场战斗模拟 · PokéCatch Helper。',
    sections: [
      {
        key: 'nonMega',
        title: '⚔️ 常规非超级 / 非传说主力（Top 50）',
        subtitle: '不占用每队唯一的超级位与传说位 · 组队核心填充打手',
        tiers: [
          {
            tier: 'S', label: '对位最优', color: '#f87171',
            items: [
              { id: 437, score: 100 }, { id: 282, score: 100 }, { id: 47903, score: 100 }, { id: 3, score: 100 },
              { id: 226, score: 100 }, { id: 131, score: 96 },  { id: 45, score: 96 },     { id: 186, score: 96 }
            ]
          },
          {
            tier: 'A', label: '非常强力', color: '#fb923c',
            items: [
              { id: 103, score: 93 }, { id: 462, score: 92 }, { id: 476, score: 91 }, { id: 614, score: 91 },
              { id: 589, score: 89 }, { id: 212, score: 89 }, { id: 625, score: 89 }, { id: 465, score: 89 },
              { id: 598, score: 86 }, { id: 687, score: 86 }, { id: 154, score: 86 }, { id: 407, score: 86 },
              { id: 709, score: 86 }, { id: 306, score: 85 }
            ]
          },
          {
            tier: 'B', label: '表现良好', color: '#facc15',
            items: [
              { id: 124, score: 84 }, { id: 442, score: 83 }, { id: 435, score: 83 }, { id: 461, score: 83 },
              { id: 711, score: 83 }, { id: 365, score: 80 }, { id: 409, score: 80 }, { id: 471, score: 80 },
              { id: 584, score: 80 }, { id: 699, score: 80 }, { id: 713, score: 80 }
            ]
          },
          {
            tier: 'C', label: '堪用对策', color: '#4ade80',
            items: [
              { id: 473, score: 78 }, { id: 208, score: 78 }, { id: 182, score: 76 }, { id: 706, score: 75 },
              { id: 369, score: 74 }, { id: 272, score: 73 }, { id: 130, score: 73 }, { id: 80, score: 73 },
              { id: 503, score: 73 }, { id: 693, score: 73 }
            ]
          },
          {
            tier: 'D', label: '备选补位', color: '#60a5fa',
            items: [
              { id: 376, score: 71 }, { id: 671, score: 70 }, { id: 55501, score: 70 }, { id: 464, score: 69 },
              { id: 279, score: 69 }, { id: 248, score: 68 }, { id: 71, score: 68 }
            ]
          }
        ]
      },
      {
        key: 'mega',
        title: '⚡ 超级进化位（每队限 1 只 · 50 只实测展示前 40）',
        subtitle: '单独竞争队伍唯一的超级位 · 标「传说」者同时占用传说位',
        tiers: [
          {
            tier: 'S', label: '对位最优', color: '#f87171',
            items: [
              { id: 73021, score: 100 }, { id: 72481, score: 96 }, { id: 73621, score: 95 }, { id: 70031, score: 92 }
            ]
          },
          {
            tier: 'A', label: '非常强力', color: '#fb923c',
            items: [
              { id: 72821, score: 89 }, { id: 74601, score: 89 }, { id: 73761, score: 83 }, { id: 73341, score: 82 },
              { id: 71301, score: 82 }, { id: 72141, score: 82 }, { id: 73541, score: 80 }
            ]
          },
          {
            tier: 'B', label: '表现良好', color: '#facc15',
            items: [
              { id: 71421, score: 79 }, { id: 73591, score: 78 }, { id: 72121, score: 78 }, { id: 72081, score: 77 },
              { id: 73031, score: 76 }, { id: 73061, score: 73 }, { id: 70801, score: 73 }
            ]
          },
          {
            tier: 'C', label: '堪用对策', color: '#4ade80',
            items: [
              { id: 71811, score: 69 }, { id: 74451, score: 65 }, { id: 70941, score: 65 }, { id: 71151, score: 61 },
              { id: 70061, score: 60 }, { id: 70181, score: 57 }, { id: 70091, score: 56 }, { id: 74751, score: 55 },
              { id: 73191, score: 55 }
            ]
          },
          {
            tier: 'D', label: '备选补位', color: '#60a5fa',
            items: [
              { id: 72541, score: 53 }, { id: 72601, score: 52 }, { id: 73731, score: 51 }, { id: 75311, score: 51 },
              { id: 73101, score: 50 }, { id: 70062, score: 46 }, { id: 71271, score: 46 }, { id: 70151, score: 46 },
              { id: 70651, score: 45 }, { id: 77191, score: 45, leg: true }, { id: 73841, score: 42, leg: true },
              { id: 73231, score: 42 }, { id: 72571, score: 40 }
            ]
          }
        ]
      },
      {
        key: 'legendary',
        title: '👑 传说宝可梦位（每队限 1 只 · Top 20）',
        subtitle: '竞争队伍唯一的传说位 · 帝牙卢卡 / 洛奇亚 / 解放胡帕满分领跑',
        tiers: [
          {
            tier: 'S', label: '对位最优', color: '#f87171',
            items: [
              { id: 483, score: 100 }, { id: 249, score: 100 }, { id: 72001, score: 100 }, { id: 487, score: 98 }, { id: 717, score: 97 }
            ]
          },
          {
            tier: 'A', label: '非常强力', color: '#fb923c',
            items: [
              { id: 644, score: 86 }, { id: 250, score: 83 }, { id: 64601, score: 80 }
            ]
          },
          {
            tier: 'B', label: '表现良好', color: '#facc15',
            items: [
              { id: 49305, score: 76 }, { id: 49316, score: 74 }, { id: 382, score: 73 }
            ]
          },
          {
            tier: 'C', label: '堪用对策', color: '#4ade80',
            items: [
              { id: 649, score: 67 }, { id: 385, score: 61 }, { id: 251, score: 57 }
            ]
          },
          {
            tier: 'D', label: '备选补位', color: '#60a5fa',
            items: [
              { id: 720, score: 52 }, { id: 719, score: 51 }, { id: 640, score: 51 },
              { id: 384, score: 50 }, { id: 494, score: 50 }, { id: 378, score: 48 }
            ]
          }
        ]
      }
    ]
  },

  // 3B. 地下探险起始层数选择指南 (underground-starting-floor-faq.png · 2026-12-16)
  undergroundStartFloorFaq: {
    version: '2026-12-16 代码实算（含战利品 ×1.2 & 至尊晶洞）',
    date: '2026-12-16',
    author: 'PokéCatch Helper',
    image: 'assets/underground-starting-floor-faq.png',
    subtitle: '按你的队伍平均止步层数，对照不同起始层的「单趟总碎片价值」「耗时」与「每小时效率」——每只宝可梦每天仅能下洞 1 次，核心看单趟总收益！',
    legend: '金框 = 该行单趟总收益最高（相差 2% 以内）；⭐ 最佳选择 = 保持最高总收益前提下耗时最短的出发层；配色由绿（最高收益）渐变至红（低 30% 以上）。',
    starts: [
      { floor: 1,   label: '第 1 层出发',   bonus: '加成 ×1' },
      { floor: 50,  label: '第 50 层出发',  bonus: '加成 ×1.05' },
      { floor: 75,  label: '第 75 层出发',  bonus: '加成 ×1.1' },
      { floor: 100, label: '第 100 层出发', bonus: '加成 ×1.15' },
      { floor: 150, label: '第 150 层出发', bonus: '加成 ×1.3' }
    ],
    rows: [
      {
        falls: 200, color: '#7dd3fc',
        cells: [
          { loot: '1,750', time: '3h 23m', perHr: '520/h',   gold: true,  best: false, tone: 'good' },
          { loot: '1,720', time: '2h 13m', perHr: '780/h',   gold: true,  best: true,  tone: 'good' },
          { loot: '1,670', time: '1h 44m', perHr: '960/h',   gold: false, best: false, tone: 'ok' },
          { loot: '1,590', time: '1h 18m', perHr: '1,230/h', gold: false, best: false, tone: 'mid' },
          { loot: '1,190', time: '29 min', perHr: '2,440/h', gold: false, best: false, tone: 'bad' }
        ],
        verdict: '1 层与 50 层单趟收益最高（差距 2% 内）；选 50 层最快（2h 13m）。150 层虽仅 29 分钟但总收益少 31%。'
      },
      {
        falls: 250, color: '#60a5fa',
        cells: [
          { loot: '2,720', time: '4h 13m', perHr: '640/h',   gold: true,  best: false, tone: 'good' },
          { loot: '2,740', time: '2h 56m', perHr: '940/h',   gold: true,  best: false, tone: 'good' },
          { loot: '2,730', time: '2h 22m', perHr: '1,150/h', gold: true,  best: false, tone: 'good' },
          { loot: '2,710', time: '1h 52m', perHr: '1,440/h', gold: true,  best: true,  tone: 'good' },
          { loot: '2,450', time: '54 min', perHr: '2,710/h', gold: false, best: false, tone: 'mid' }
        ],
        verdict: '1 至 100 层单趟总收益几乎持平（2% 内）；选 100 层最短仅 1h 52m。150 层耗时 54 分钟但总收益少 10%。'
      },
      {
        falls: 300, color: '#818cf8',
        cells: [
          { loot: '3,690', time: '5h 10m', perHr: '710/h',   gold: false, best: false, tone: 'ok' },
          { loot: '3,760', time: '3h 43m', perHr: '1,010/h', gold: true,  best: false, tone: 'good' },
          { loot: '3,800', time: '3h 06m', perHr: '1,220/h', gold: true,  best: false, tone: 'good' },
          { loot: '3,820', time: '2h 32m', perHr: '1,500/h', gold: true,  best: true,  tone: 'good' },
          { loot: '3,700', time: '1h 22m', perHr: '2,700/h', gold: false, best: false, tone: 'ok' }
        ],
        verdict: '50 / 75 / 100 层收益最高（2% 内）；100 层最短且收益最高（2h 32m）。150 层仅少 3% 但只需 1h 22m。'
      },
      {
        falls: 350, color: '#a78bfa',
        cells: [
          { loot: '4,660', time: '6h 17m', perHr: '740/h',   gold: false, best: false, tone: 'ok' },
          { loot: '4,770', time: '4h 42m', perHr: '1,010/h', gold: false, best: false, tone: 'ok' },
          { loot: '4,860', time: '4h 01m', perHr: '1,210/h', gold: false, best: false, tone: 'ok' },
          { loot: '4,930', time: '3h 23m', perHr: '1,460/h', gold: true,  best: false, tone: 'good' },
          { loot: '4,960', time: '2h 02m', perHr: '2,450/h', gold: true,  best: true,  tone: 'good' }
        ],
        verdict: '直接 150 层出发：单趟总收益最高且耗时最短（2h 02m）！'
      },
      {
        falls: 400, color: '#c084fc',
        cells: [
          { loot: '5,620', time: '7h 33m', perHr: '740/h',   gold: false, best: false, tone: 'ok' },
          { loot: '5,790', time: '5h 51m', perHr: '990/h',   gold: false, best: false, tone: 'ok' },
          { loot: '5,920', time: '5h 05m', perHr: '1,170/h', gold: false, best: false, tone: 'ok' },
          { loot: '6,040', time: '4h 24m', perHr: '1,380/h', gold: false, best: false, tone: 'ok' },
          { loot: '6,220', time: '2h 50m', perHr: '2,190/h', gold: true,  best: true,  tone: 'good' }
        ],
        verdict: '直接 150 层出发：单趟总收益断层领先且耗时最短（2h 50m）！'
      }
    ],
    geodesCols: ['止步 ~200 · 50 层开', '止步 ~250 · 100 层开', '止步 ~300 · 100 层开', '止步 ~350 · 150 层开', '止步 ~400 · 150 层开'],
    geodesRows: [
      { name: '💜 稀有晶洞（Rare Geodes）',       vals: ['2.5', '3.4', '4.6', '5.4', '6.8'] },
      { name: '👑 传说晶洞（Legendary Geodes）',  vals: ['1.1', '2.1', '2.9', '3.8', '4.8'] },
      { name: '💎 至尊晶洞（Supreme Geodes）',    vals: ['0.04', '0.15', '0.25', '0.40', '0.52'] }
    ],
    method: '计算规则：战利品取 12/16 游戏本体精确掉率期望（含战利品 ×1.2 与至尊晶洞），并经 750 场代码实跑校验。耗时综合了各出发层的凿岩等待时间与每层战斗场数（单场战斗时长基于 120 场 Rank III/IV/V 实测）。单趟收益统一折算为地下碎片（Shards）：1 颗晶洞 = 对应宝石价格的一半（至尊晶洞 = 2,500 碎片）、1 颗神奇糖果 = 20 碎片、₱5,000 = 1 碎片。350/400 层耗时为外推估算（目前实测队伍最高止步约 320 层）。',
    footnote: '提示：战斗速度较慢的队伍单趟耗时会略长于表内估算值。基于 2026-12-16 游戏本体代码实算 · PokéCatch Helper。'
  },

  // 9. 基格尔德细胞刷取攻略 (zygarde-cells-guide.png · v0.6.22)
  zygardeCellsGuide: {
    version: 'v0.6.22 (build 4a1547283b)',
    date: '2026-12-10',
    author: '@destryyy',
    image: 'assets/zygarde-cells-guide.png',
    subtitle: '掉落前置条件、最佳卡洛斯刷取章节排行（~30 细胞/小时）与核心避坑提示',
    rules: [
      { icon: '🦌', title: '前置：先拥有哲尔尼亚斯 + 伊裴尔塔尔', text: '必须同时拥有哲尔尼亚斯（#716）与伊裴尔塔尔（#717）后，细胞才会开始掉落；在此之前任何野生战都不会产出细胞。' },
      { icon: '🧬', title: '掉落机制（每胜 5%）', text: '在任意卡洛斯剧情章节赢得野生战斗均有 5% 概率掉落 1 个细胞（不限道路、时段与天气）。活动、对战塔、传说区域与游走传说均不计入。' },
      { icon: '🏁', title: '收集目标（100 个）', text: '集齐 100 个后，基格尔德（#718）会在「联盟之后（After the League）」章节的终结洞窟（奇楠市 → 终结洞窟）等你挑战；满 100 个后不再继续掉落。' }
    ],
    howLong: '按 5% 掉率计算，集齐 100 个细胞平均需要约 2,000 场野生胜利（常见区间 1,805–2,195 场）。核心指标是「每小时赢得的野生战斗场数」，因此选择单圈野生战占比最高的章节，并在打完最后一条野生道路后立即重开章节！',
    places: [
      { rank: 1, name: '超能徽章', en: 'Psychic Badge', routes: '15 号道路 ×3 · 16 号道路 ×3 · 荒废饭店 ×3 · 冰霜洞窟 ×4 · 17 号道路 ×3', wilds: '16 场/圈', perHr: '~30 个/h', hrs100: '~3.3 h', top: true },
      { rank: 2, name: '岩壁徽章', en: 'Cliff Badge', routes: '8 号道路 ×3 · 古香镇 ×2 · 9 号道路 ×3 · 闪耀洞窟 ×4 · 遥香市 ×2', wilds: '14 场/圈', perHr: '~27 个/h', hrs100: '~3.7 h' },
      { rank: 3, name: '虫虫徽章', en: 'Bug Badge', routes: '2 号道路 ×3 · 白檀森林 ×4 · 3 号道路 ×3 · 22 号道路 ×3', wilds: '13 场/圈', perHr: '~26 个/h', hrs100: '~3.8 h' },
      { rank: 4, name: '冰山徽章', en: 'Iceberg Badge', routes: '18 号道路 ×3 · 水涟镇 ×2 · 19 号道路 ×3 · 19 号道路（西）×3', wilds: '11 场/圈', perHr: '~26 个/h', hrs100: '~3.8 h' },
      { rank: 5, name: '卡洛斯冠军之路', en: 'Victory Road', routes: '20 号道路 ×3 · 宝可梦村 ×3 · 21 号道路 ×3 · 冠军之路 ×4 · 冠军之路（山顶）×3', wilds: '16 场/圈', perHr: '~25 个/h', hrs100: '~4.0 h' },
      { rank: 6, name: '战斗徽章', en: 'Rumble Badge', routes: '10 号道路 ×3 · 11 号道路 ×3 · 映照洞窟 ×4 · 娑罗市 ×2', wilds: '12 场/圈', perHr: '~24 个/h', hrs100: '~4.1 h' }
    ],
    tips: [
      { icon: '🔁', warn: false, title: '打完最后一条野生路立刻重开', text: '之后的训练家、城镇与道馆均不会掉落细胞，直接重新开启该章节刷下一圈效率最高。' },
      { icon: '💪', warn: false, title: '一击秒杀的速推队就是一切', text: '把秒怪最快的主力放最前面，每小时打的场次越多出货越快，同时还能白嫖经验。' },
      { icon: '🚫', warn: true, title: '宝可梦群只判定 1 次！切勿吃榴石果', text: '宝可梦群（5 只怪，占卡洛斯野生战 2.5%）只有击败最后 1 只时才判定 1 次 5%：打 5 只只换 1 次骰子，刷细胞期间千万别用榴石果（Pomeg Berry）！' },
      { icon: '🚫', warn: true, title: '没有任何加成能提高 5% 掉率', text: '树果、闪光加成、时段和天气都无法提高 5% 细胞掉率，唯有靠提升每小时野生胜场数。' }
    ],
    footnote: '基于游戏内置规则（v0.6.22 · build 4a1547283b）：卡洛斯剧情野生胜场 5% 掉落，需先拥有哲尔尼亚斯与伊裴尔塔尔，目标 100 个。每小时耗时按速推队每步约 3.4 秒估算，前几名章节差距极小任选即可。'
  },

  // 10. 升阶吃糖策略指南（大号经验糖果 vs 神奇糖果 · rank-up-candy-guide.png · 2026-12-18）
  rankUpCandyGuide: {
    version: '2026-12-18 代码实算（含全 5 阶 ×1.5 曲线）',
    date: '2026-12-18',
    author: 'PokéCatch Helper',
    image: 'assets/rank-up-candy-guide.png',
    subtitle: '每次升阶都会重置回 Lv.5 且每高一阶所需经验 ×1.5 · 前段几乎免费，把神奇糖果留到每阶最贵的高等级段！',
    steps: [
      { num: '1', title: '前段吃大号经验糖果（Big）', desc: '每次升阶回 Lv.5 后，先用大号经验糖果（Exp. Candy Big）快速拉等级，Lv.40 以下任一等阶每级都不到 1 颗大糖。' },
      { num: '2', title: '进入区间后改吃神奇糖果（Rare）', desc: '到达该阶「选择区间」后切换为神奇糖果直接升 1 级：早切省大糖，晚切省神奇糖果；按个人每日产出比决定切点。' },
      { num: '3', title: '满级升阶，按下一阶进度条循环', desc: '升阶后所需经验再 ×1.5，因此下一阶切入神奇糖果的等级会更早（例如 ★5 在 Lv.66 就比 ★1 的 Lv.90 还贵！）。' }
    ],
    summary: '⭐ 沿推荐黄线（阈值 = 5 颗大糖）从 ★0 Lv.100 升满 ★5 Lv.100：仅需 110 颗神奇糖果 + 338 颗大糖，省去纯吃大糖所需的 1,828 颗大糖！若在区间起点切入：148 颗神奇糖果 + 189 颗大糖；若在区间终点切入：74 颗神奇糖果 + 567 颗大糖。',
    bars: [
      { rank: 'I',   label: 'Rank I',   color: '#7dd3fc', from: 82, best: 90, to: 98, allBig: 139 },
      { rank: 'II',  label: 'Rank II',  color: '#93c5fd', from: 76, best: 84, to: 91, allBig: 208 },
      { rank: 'III', label: 'Rank III', color: '#f9a8d4', from: 70, best: 78, to: 85, allBig: 312 },
      { rank: 'IV',  label: 'Rank IV',  color: '#fda4af', from: 65, best: 72, to: 79, allBig: 468 },
      { rank: 'V',   label: 'Rank V',   color: '#fb7185', from: 59, best: 66, to: 73, allBig: 702 }
    ],
    worthNote: '1 颗神奇糖果直升 1 级，等价于该级所需的大号经验糖果数。Lv.40 以下任一等阶每级均不足 1 颗大糖。注意「上一阶尾段比下一阶前段贵得多」：例如 ★1 的 Lv.95 约等于 ★5 的 Lv.70！',
    worthCols: ['Lv.50→51', 'Lv.60→61', 'Lv.70→71', 'Lv.80→81', 'Lv.85→86', 'Lv.90→91', 'Lv.95→96', 'Lv.99→100'],
    worthRows: [
      { rank: 'I',   color: '#7dd3fc', allBig: 139, vals: [0.3, 0.7, 1.4, 2.7, 3.7, 5.0, 6.8, 8.7] },
      { rank: 'II',  color: '#93c5fd', allBig: 208, vals: [0.4, 1.0, 2.0, 4.0, 5.5, 7.5, 10, 13] },
      { rank: 'III', color: '#f9a8d4', allBig: 312, vals: [0.7, 1.5, 3.0, 6.0, 8.2, 11, 15, 20] },
      { rank: 'IV',  color: '#fda4af', allBig: 468, vals: [1.0, 2.2, 4.6, 9.0, 12, 17, 23, 29] },
      { rank: 'V',   color: '#fb7185', allBig: 702, vals: [1.5, 3.3, 6.8, 13, 19, 25, 35, 44] }
    ],
    totalAllBig: 1828,
    thresholdFormula: '个人最佳阈值 = 每日（或每周）获得大号经验糖果数 ÷ 每日（或每周）获得神奇糖果数。只要某一级耗糖 ≥ 该阈值就吃神奇糖果，其余吃大糖即可最快毕业！（例如每天得 15 颗大糖、3 颗神奇糖果 → 阈值 = 5，即下方高亮黄线行）',
    thresholds: [
      { thr: 30, kanto: '18 M',    jh: '22.5 M',  suk: '24.3 M',  rare: 7,   big: 1569, picks: ['—', '—', '—', '—', 'Lv.93'] },
      { thr: 20, kanto: '12 M',    jh: '15 M',    suk: '16.2 M',  rare: 20,  big: 1248, picks: ['—', '—', '—', 'Lv.93', 'Lv.87'] },
      { thr: 15, kanto: '9 M',     jh: '11.25 M', suk: '12.15 M', rare: 34,  big: 1003, picks: ['—', '—', 'Lv.95', 'Lv.89', 'Lv.82'] },
      { thr: 10, kanto: '6 M',     jh: '7.5 M',   suk: '8.1 M',   rare: 58,  big: 710,  picks: ['—', 'Lv.95', 'Lv.89', 'Lv.82', 'Lv.76'] },
      { thr: 8,  kanto: '4.8 M',   jh: '6 M',     suk: '6.48 M',  rare: 74,  big: 567,  picks: ['Lv.98', 'Lv.91', 'Lv.85', 'Lv.79', 'Lv.73'] },
      { thr: 6,  kanto: '3.6 M',   jh: '4.5 M',   suk: '4.86 M',  rare: 96,  big: 415,  picks: ['Lv.93', 'Lv.87', 'Lv.81', 'Lv.74', 'Lv.69'] },
      { thr: 5,  kanto: '3 M',     jh: '3.75 M',  suk: '4.05 M',  rare: 110, big: 338,  picks: ['Lv.90', 'Lv.84', 'Lv.78', 'Lv.72', 'Lv.66'], recommended: true },
      { thr: 4,  kanto: '2.4 M',   jh: '3 M',     suk: '3.24 M',  rare: 126, big: 266,  picks: ['Lv.87', 'Lv.81', 'Lv.74', 'Lv.69', 'Lv.63'] },
      { thr: 3,  kanto: '1.8 M',   jh: '2.25 M',  suk: '2.43 M',  rare: 148, big: 189,  picks: ['Lv.82', 'Lv.76', 'Lv.70', 'Lv.65', 'Lv.59'] },
      { thr: 2,  kanto: '1.2 M',   jh: '1.5 M',   suk: '1.62 M',  rare: 176, big: 121,  picks: ['Lv.76', 'Lv.70', 'Lv.65', 'Lv.59', 'Lv.54'] }
    ],
    method: '计算规则：基于 12 月 18 日游戏本体源码的精确经验公式（每高 1 阶 ×1.5，城都/丰缘 ×1.25，神奥/合众/卡洛斯 ×1.35；升阶重置至 Lv.5 且 0 经验），大号经验糖果在关都给 600K、城都/丰缘给 750K、神奥及以后给 810K。由于大糖经验与升级所需经验享有完全相同的地区倍率，因此**全地区所需的糖果颗数完全一致**，仅面板经验阈值随地区变化。大糖数量按总经验计（溢出经验自动结转至下一级，误差 ±1 颗）。',
    footnote: 'Rank 0 = 未升阶；Rank V = 最高满阶（★5）。基于 2026-12-18 游戏本体源码实算 · PokéCatch Helper。'
  },

  // 11. 地下通道挖矿一图流（3人协同终局队伍 · underground-onemap-v0629.png · v0.6.292 实机验算）
  undergroundOneMap: {
    version: 'v0.6.292 实机引擎 3 人协同终局队',
    date: '2026-12-21',
    author: '社区实机模拟整理 · 本站源码复核',
    image: 'assets/underground-onemap-v0629.png',
    subtitle: '基于游戏本体 3 人小队 autoSwitch 自动换人机制 + 2× 神奥守卫池的终局 10 队统筹配队（满阶 ★5 · 满闪 +20% · 满口味）',
    banner: '💡 对战塔中，闪光神兽与普通版不能同时上场；已练满的普通版可先顶替，优先培养还没练过普通版的闪光神兽。右侧为满配主阵容预期层数（实机源码 20 轮蒙特卡洛验算误差在 ±3~6 层内）。',
    zones: [
      {
        key: 'flooded', name: '水淹区（浸水）', icon: '🌊', color: '#38bdf8', foes: ['water', 'grass', 'electric'],
        teams: [
          {
            no: '1', fl: 376,
            members: [
              { id: 64602, shiny: true },
              { id: 483, shiny: true, alt: { kind: 'down', id: 483, shiny: false } },
              { id: 644, shiny: true, alt: { kind: 'down', id: 644, shiny: false } },
            ],
            note: '三龙抗水/草/电且互相补盲，本站实机引擎验算中位 375 层，全地下最高推进队之一。'
          },
          {
            no: '2', fl: 345,
            members: [
              { id: 64602, shiny: false },
              { id: 483, shiny: false, alt: { kind: 'down', id: 445, shiny: true } },
              { id: 71811, shiny: true },
            ],
            note: '利用普通版焰白酋雷姆与帝牙卢卡组建水淹 2 队，不抢 1 队闪光资源。'
          },
        ]
      },
      {
        key: 'tunnels', name: '坑道区（隧道）', icon: '⛏️', color: '#f59e0b', foes: ['normal', 'bug', 'flying'],
        teams: [
          {
            no: '1', fl: 365,
            members: [
              { id: 64601, shiny: true, alt: { kind: 'down', id: 64601, shiny: false } },
              { id: 462, shiny: true },
              { id: 74751, shiny: true, alt: { kind: 'up', id: 71501, shiny: true } },
            ],
            note: '超级超梦X★ 可上位替代超级艾路雷朵★（实机验算可推至 ~373 层）；自爆磁怪 4 倍抗飞 + 电磁炮控场兜底。'
          },
          {
            no: '2', fl: 362,
            members: [
              { id: 486, shiny: true, alt: { kind: 'down', id: 289, shiny: true } },
              { id: 145, shiny: true, alt: { kind: 'down', id: 145, shiny: false } },
              { id: 73761, shiny: true, alt: { kind: 'swap', id: 73061, shiny: true, diff: '-2层' } },
            ],
            note: '不想练两只巨金怪，可平替为超级波士可多拉★（仅少 2 层）。'
          },
        ]
      },
      {
        key: 'crystal', name: '水晶区（水晶）', icon: '💎', color: '#60a5fa', foes: ['ice', 'psychic', 'steel'],
        teams: [
          {
            no: '1', fl: 371,
            members: [
              { id: 250, shiny: true, alt: { kind: 'down', id: 250, shiny: false } },
              { id: 643, shiny: true, alt: { kind: 'down', id: 643, shiny: false } },
              { id: 72481, shiny: true, alt: { kind: 'up', id: 73831, shiny: true } },
            ],
            note: '上位替代可选原始固拉多★（实机验算均层 371+）；双火神碾压冰/钢，恶系兜底超能力。'
          },
          {
            no: '2', fl: 358,
            members: [
              { id: 244, shiny: true, alt: { kind: 'down', id: 250, shiny: false } },
              { id: 487, shiny: true, alt: { kind: 'down', id: 487, shiny: false } },
              { id: 72141, shiny: true },
            ],
            note: '首位优先级：凤王★ > 炎帝★ > 普通凤王。'
          },
        ]
      },
      {
        key: 'volcanic', name: '火山区（火山）', icon: '🌋', color: '#fb923c', foes: ['fire', 'rock', 'ground'],
        teams: [
          {
            no: '1', fl: 365,
            members: [
              { id: 382, shiny: true, alt: { kind: 'down', id: 382, shiny: false } },
              { id: 383, shiny: true, alt: { kind: 'down', id: 383, shiny: false } },
              { id: 74601, shiny: true },
            ],
            note: '经典联防代表：盖欧卡与固拉多吃下火/岩，autoSwitch 专切超级暴雪王★ 4 倍秒杀烈咬陆鲨/土台龟/天蝎王/超甲狂犀守卫（实机验算 367 层，比 3 盖欧卡高 12–23 层）。'
          },
          {
            no: '2', fl: 360,
            members: [
              { id: 73821, shiny: true },
              { id: 647, shiny: true, alt: { kind: 'down', id: 484, shiny: false } },
              { id: 646, shiny: true, alt: { kind: 'down', id: 471, shiny: true } },
            ],
            note: '冰伊布★ 仅少 5 层（实机验算甚至与酋雷姆★持平），强烈建议省下培养酋雷姆★ 的资源！'
          },
          {
            no: '2.5 临时队', fl: 349,
            members: [
              { id: 484, shiny: true, alt: { kind: 'down', id: 484, shiny: false } },
              { id: 74451, shiny: true },
              { id: 471, shiny: true },
            ],
            note: '原始盖欧卡★ 未练满时的过渡队；超级烈咬陆鲨★ 与远古队共用。'
          },
        ]
      },
      {
        key: 'ancient', name: '远古区（远古）', icon: '🏛️', color: '#facc15', foes: ['dragon', 'fighting', 'fairy'],
        teams: [
          {
            no: '1', fl: 341,
            members: [
              { id: 716, shiny: true },
              { id: 385, shiny: true },
              { id: 74451, shiny: true, alt: { kind: 'swap', id: 70801, shiny: true, diff: '-3层' } },
            ],
            note: '超级烈咬陆鲨★ 在火山 2.5 队时可平替为超级呆壳兽★；基拉祈（钢/超）负责兜底妖精与格斗，比双纯妖精高 15+ 层。'
          },
        ]
      },
      {
        key: 'shadowy', name: '幽暗区（暗影）', icon: '🌑', color: '#a78bfa', foes: ['ghost', 'dark', 'poison'],
        teams: [
          {
            no: '1', fl: 338,
            members: [
              { id: 485, shiny: true, alt: { kind: 'down', id: 485, shiny: false } },
              { id: 73761, shiny: true, alt: { kind: 'swap', id: 376, shiny: true, diff: '-6层' } },
              { id: 248, shiny: true, alt: { kind: 'swap', id: 717, shiny: true, diff: '-2层' } },
            ],
            note: '两种平替方案分别计算任选其一：已有两只巨金怪可换巨金怪★，不想练两只班基拉斯可换伊裴尔塔尔★（本站实机验算伊裴尔塔尔★表现极佳，可达 348+ 层）。'
          },
        ]
      },
    ],
    footnote: '图例：★ 闪光 · ↑ 上位替代 · ↓ 下位替代 · ⇄ 平替及层差。上方智能派遣引擎现已升级为同款 v0.6.292 实机 autoSwitch 联防模型，可根据你的电脑练度实时推算最优组合。'
  }
};
