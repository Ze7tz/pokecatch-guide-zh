'use strict';

// 全部高清攻略长图的完整结构化简体中文数据（v0.6.332 全同步）
window.PC_GUIDES = {
  // 1. 传说宝可梦满阶优先榜 (legendary-rank-tiers-v0633.png · v0.6.33)
  legendaryTiers: {
    version: 'v0.6.33',
    date: '2026-12-25',
    author: '@destryyy',
    image: 'assets/legendary-rank-tiers-v0633.png',
    summary: 'v0.6.33 满配（Lv.100、★5、异色 +20%、最佳口味）精英 V + 地下探险综合榜：焰白酋雷姆、凤王与暗黑酋雷姆独占 S 档优先满阶；莱希拉姆、帝牙卢卡、捷克罗姆、帕路奇亚、固拉多、盖欧卡、伊裴尔塔尔与炎帝紧随其后位列 A 档。培养时按 S → F 由上至下推进，同一梯队内排在越前面的综合表现越强。',
    changes: [
      { title: '由上至下依次培养', text: '按 S → F 梯队顺序优先升满 ★5；同一档位内从左到右按实战强度由高到低排列。' },
      { title: '阿尔宙斯石板选择', text: '综合表现首选妖精石板（Pixie Plate）；若专用于地下探险队，推荐选用冰柱石板（Icicle Plate）。' },
      { title: '队伍传说数量限制', text: '精英玩法（Elite）每队仅限上阵 1 只传说宝可梦；地下探险（Underground）则允许 3 只全为传说。' },
      { title: '酋雷姆互斥规则', text: '同队绝不可同时上阵：焰白酋雷姆 不可与 暗黑酋雷姆 或 莱希拉姆 同队；暗黑酋雷姆 不可与 捷克罗姆 同队。' }
    ],
    footnote: '评测条件（v0.6.33 · 2026-12-25 · @destryyy）：全员满练度（Lv.100、★5、异色 +20% 地区满闪光加成、最佳口味方块），综合评估精英 V（Elite V）与地下探险（Underground）表现。共收录 66 项独立传说/形态（阿尔宙斯代表最佳石板、盖诺赛克特代表水流/冰冻卡带），各档内按综合实力由强到弱排列。',
    tiers: [
      {
        tier: 'S', label: '优先满阶', color: '#f87171',
        items: [
          { id: 64602 },
          { id: 250 },
          { id: 64601 }
        ]
      },
      {
        tier: 'A', label: '非常强力', color: '#fb923c',
        items: [
          { id: 643 },
          { id: 483 },
          { id: 644 },
          { id: 484 },
          { id: 383 },
          { id: 382 },
          { id: 717 },
          { id: 244 }
        ]
      },
      {
        tier: 'B', label: '表现良好', color: '#facc15',
        items: [
          { id: 64501, formNote: '灵兽形态' },
          { id: 48701, formNote: '起源形态' },
          { id: 72001 },
          { id: 384 },
          { id: 647 },
          { id: 487 },
          { id: 716 },
          { id: 486 },
          { id: 49317, formNote: '妖精石板（地下选冰）' },
          { id: 485 },
          { id: 721 },
          { id: 639 },
          { id: 64901, formNote: '水流 / 冰冻卡带' },
          { id: 146 },
          { id: 645 },
          { id: 646 },
          { id: 145 }
        ]
      },
      {
        tier: 'C', label: '特定场合', color: '#86efac',
        items: [
          { id: 378 },
          { id: 381 },
          { id: 249 },
          { id: 64801, formNote: '舞步形态' },
          { id: 64201, formNote: '灵兽形态' },
          { id: 385 },
          { id: 144 },
          { id: 150 },
          { id: 720 },
          { id: 494 },
          { id: 377 }
        ]
      },
      {
        tier: 'D', label: '性价比较低', color: '#7dd3fc',
        items: [
          { id: 640 },
          { id: 719 },
          { id: 251 },
          { id: 245 },
          { id: 718 },
          { id: 380 },
          { id: 648 },
          { id: 638 },
          { id: 49201, formNote: '天空形态' },
          { id: 641 },
          { id: 491 },
          { id: 386 },
          { id: 243 },
          { id: 38601, formNote: '攻击形态' },
          { id: 492 },
          { id: 642 },
          { id: 64101, formNote: '灵兽形态' }
        ]
      },
      {
        tier: 'F', label: '建议跳过', color: '#c4b5fd',
        items: [
          { id: 490 },
          { id: 151 },
          { id: 379 },
          { id: 38602, formNote: '防御形态' },
          { id: 488 },
          { id: 482 },
          { id: 38603, formNote: '速度形态' },
          { id: 480 },
          { id: 481 },
          { id: 489 }
        ]
      }
    ]
  },

  // 1B. 超级进化 Top 20 (mega-top20-v0633.png · v0.6.33 满配双模式版)
  megaTop20: {
    version: 'v0.6.33',
    date: '2026-12-25',
    author: '@destryyy',
    image: 'assets/mega-top20-v0633.png',
    summary: 'v0.6.33 满配（Lv.100、★5、异色 +20%、最佳口味）地下探险 + 精英 V 双模式榜：超级烈咬陆鲨、超级赫拉克罗斯、超级艾路雷朵与超级班基拉斯位列综合 S 档最强！超级恰雷姆（#16）与超级大嘴娃（#20）在攻击大幅加强后双双杀入 Top 20；超级超梦 X（地下 #2）与超级诅咒娃娃（精英 V #5）因仅在单一模式顶尖而落选综合 Top 20。',
    rules: [
      { title: '梯队内由强到弱排列', text: 'S / A / B 每档内排在越前面的综合实力越强；超级超梦 X 与超级诅咒娃娃仅在单模式登顶，故未进入双模式综合 Top 20。' },
      { title: '★ 传说超级占传说位', text: '标有 ★ 的传说超级（原始固拉多、原始盖欧卡、超级超梦 X 等）在精英战会同时占用队伍唯一的传说位，因此在不限传说的地下探险中更强。' },
      { title: '★ 传说超级无需超级石', text: '传说超级不消耗超级石，直接通过每周二的「传说超级团体战」捕获获取，并使用至尊宝石升阶。' },
      { title: '每队限 1 只超级（含原始回归）', text: '原始固拉多与原始盖欧卡同样占用每队唯一的超级位；非传说超级按物种稀有度消耗稀有或罕见宝石（600 种族值以上保底稀有）。' }
    ],
    bestUnderground: [
      { rank: 1, id: 73831, takesLeg: true },
      { rank: 2, id: 71501, takesLeg: true },
      { rank: 3, id: 74451 },
      { rank: 4, id: 73821, takesLeg: true },
      { rank: 5, id: 74751 }
    ],
    bestElite: [
      { rank: 1, id: 72141 },
      { rank: 2, id: 72481 },
      { rank: 3, id: 72571 },
      { rank: 4, id: 74451 },
      { rank: 5, id: 73541 }
    ],
    tiers: [
      {
        tier: 'S', label: '最强推荐', color: '#f87171',
        items: [
          { rank: 1, id: 74451, note: '地下 #3 · 精英 #4' },
          { rank: 2, id: 72141, note: '精英 V #1' },
          { rank: 3, id: 74751, note: '地下 #5' },
          { rank: 4, id: 72481, note: '精英 V #2' }
        ]
      },
      {
        tier: 'A', label: '非常强力', color: '#fb923c',
        items: [
          { rank: 5,  id: 73761 },
          { rank: 6,  id: 74281 },
          { rank: 7,  id: 71301 },
          { rank: 8,  id: 72121 },
          { rank: 9,  id: 72081 },
          { rank: 10, id: 70031 },
          { rank: 11, id: 73831, takesLeg: true, note: '地下 #1 · 占传说位' }
        ]
      },
      {
        tier: 'B', label: '表现良好', color: '#facc15',
        items: [
          { rank: 12, id: 70061 },
          { rank: 13, id: 72601 },
          { rank: 14, id: 73731 },
          { rank: 15, id: 74481 },
          { rank: 16, id: 73081, note: 'v0.6.33 攻击加强' },
          { rank: 17, id: 73821, takesLeg: true, note: '地下 #4 · 占传说位' },
          { rank: 18, id: 72571, note: '精英 V #3' },
          { rank: 19, id: 70801 },
          { rank: 20, id: 73031, note: 'v0.6.33 攻击加强' }
        ]
      }
    ],
    items: [
      { rank: 1,  id: 74451, tier: 'S' },
      { rank: 2,  id: 72141, tier: 'S' },
      { rank: 3,  id: 74751, tier: 'S' },
      { rank: 4,  id: 72481, tier: 'S' },
      { rank: 5,  id: 73761, tier: 'A' },
      { rank: 6,  id: 74281, tier: 'A' },
      { rank: 7,  id: 71301, tier: 'A' },
      { rank: 8,  id: 72121, tier: 'A' },
      { rank: 9,  id: 72081, tier: 'A' },
      { rank: 10, id: 70031, tier: 'A' },
      { rank: 11, id: 73831, tier: 'A', takesLeg: true },
      { rank: 12, id: 70061, tier: 'B' },
      { rank: 13, id: 72601, tier: 'B' },
      { rank: 14, id: 73731, tier: 'B' },
      { rank: 15, id: 74481, tier: 'B' },
      { rank: 16, id: 73081, tier: 'B' },
      { rank: 17, id: 73821, tier: 'B', takesLeg: true },
      { rank: 18, id: 72571, tier: 'B' },
      { rank: 19, id: 70801, tier: 'B' },
      { rank: 20, id: 73031, tier: 'B' }
    ],
    nextUp: [
      { id: 71501, label: '地下 #2（偏科未入综合榜）' },
      { id: 73541, label: '精英 V #5（偏科未入综合榜）' }
    ],
    footnote: '评测条件（v0.6.33 · 2026-12-25 · @destryyy）：全员满练度（Lv.100、★5、异色 +20% 地区满闪光加成、最佳口味方块），综合评估地下探险与精英 V（Tier V）表现。标 ★ 者为传说超级（无需超级石，周二传说超级团战捕获，精英战占传说位）；每队限 1 只超级（含原始回归）。'
  },

  // 1C. 阿尔宙斯世界 Boss 攻略 (arceus-guide-v0633.png · v0.6.33)
  arceusGuide: {
    version: 'v0.6.33',
    date: '2026-12-25',
    author: '@destryyy',
    image: 'assets/arceus-guide-v0633.png',
    steps: [
      { num: '1', title: '第一步：击破护盾（最多持续 3 天）', desc: '每周五 18:00（巴黎时间）开启，通关神奥联盟后解锁。每天可进攻 3 次，每次派 6 只不同宝可梦（每日共 18 只）；破盾完全不看属性与招式，只看高攻击或高特攻！' },
      { num: '2', title: '第二步：24 小时捕获期（破盾瞬间起算）', desc: '从护盾击破那一刻起开放 24 小时捕获期，请每天上线确认进度！每胜 1 场有 1% 捕获概率，核心目标是追求极速稳定连胜。' }
    ],
    shieldNote: '破盾阶段完全不看属性克制与招式，只按宝可梦最高的进攻种族值（攻击或特攻）结合等级、等阶与异色加成计算输出。每天首轮进攻直接派以下进攻种族值最高的 6 只主力即可：',
    shieldBestSix: [
      { id: 71502, stat: 194, label: '特攻 194' },
      { id: 38601, stat: 180, label: '双攻 180' },
      { id: 64601, stat: 170, label: '攻击 170' },
      { id: 72001, stat: 170, label: '特攻 170' },
      { id: 409,   stat: 165, label: '攻击 165' },
      { id: 486,   stat: 160, label: '攻击 160' }
    ],
    catchTips: [
      { icon: '🥊', title: '格斗系全面碾压', text: '满配（Lv.100 · ★5 · 异色 +20% · 最佳口味）格斗主力 100% 稳赢；单只满配超级赫拉克罗斯甚至能 1 挑 1 100% 单刷，每 33 秒 1 胜！' },
      { icon: '🌶️', title: '口味方块：全员提升攻击', text: '所有上阵格斗主力统一培养红色方块（提升攻击 Attack）。' },
      { icon: '✨', title: '务必使用异色宝可梦（关键机制！）', text: '对应地区异色图鉴满收集享 +20% 全属性。普通宝可梦升阶会让阿尔宙斯同步变强，但「异色宝可梦的等阶不会让阿尔宙斯变强」！' },
      { icon: '⏱️', title: '1 倍速耗时 · 半数玩家 69 胜捕获', text: '下方单胜秒数按 1× 原速测算；每胜 1% 捕获率下，半数玩家在 69 胜内即可出货（24 秒/胜约 28 分钟）。' },
      { icon: '🏆', title: '1 月 1 日起新增捕获后挑战', text: '自 1 月 1 日起，捕获阿尔宙斯后将解锁每期全新进阶挑战，为最强队伍提供专属奖励。' }
    ],
    teams: [
      {
        title: '最强速刷队（Best team）', accent: '#f87171',
        winRate: '100%', secPerWin: '每 24 秒 1 胜', winsPerHr: '150 胜/h',
        desc: '全满配速度最快的捕获阵容（Lv.100 · ★5 · 异色 +20% · 攻击口味），1× 速度每 24 秒 1 胜。',
        members: [72141, 286, 639, 64801, 68, 475]
      },
      {
        title: '带超级超梦 X 队（With Mega Mewtwo X）', accent: '#a78bfa',
        winRate: '100%', secPerWin: '每 25 秒 1 胜', winsPerHr: '144 胜/h',
        desc: '若已培养满配超级超梦 X，搭配斗笠菇、代拉基翁、舞步美洛耶塔、炎武王与怪力，同样 100% 稳赢，每 25 秒 1 胜。',
        members: [71501, 286, 639, 64801, 500, 68]
      },
      {
        title: '无超级进化队（No Mega）', accent: '#34d399',
        winRate: '100%', secPerWin: '每 26 秒 1 胜', winsPerHr: '138 胜/h',
        desc: '无需任何超级进化，6 只常规格斗主力同样 100% 胜率，每 26 秒 1 胜，仅比顶配慢 2 秒。',
        members: [286, 639, 64801, 68, 475, 534]
      }
    ],
    footnote: '数据来源：@destryyy（v0.6.33 · 2026-12-25）。以上捕获阵容均按满配测算（Lv.100、★5、异色 +20% 地区满图鉴、攻击口味），胜率均为 100%，耗时按 1× 原速计算。关键提醒：普通宝可梦升阶会增强阿尔宙斯，异色宝可梦升阶则不会。'
  },

  // 2. 稀有 & 罕见非传说升阶优先榜 (rare-uncommon-tiers-v0633.png · v0.6.33)
  investmentTiers: {
    version: 'v0.6.33',
    date: '2026-12-25',
    author: '@destryyy',
    image: 'assets/rare-uncommon-tiers-v0633.png',
    summary: '为什么非传说投资极其重要：精英队伍最多只能上阵 1 只传说宝可梦与 1 只超级进化，其余位置都属于这些常规主力！v0.6.33 满配（Lv.100、★5、异色 +20%、最佳口味）综合精英 V 与地下探险排名：达摩模式达摩狒狒领跑罕见 Top 10（消耗廉价罕见宝石），请假王、班基拉斯与烈咬陆鲨领跑稀有 Top 10，刚获新招式加强的土台龟也强势跃居稀有 #5！',
    footnote: '评测条件（v0.6.33 · 2026-12-25 · @destryyy）：全员满练度（Lv.100、★5、异色 +20% 地区满闪光加成、最佳口味方块），综合评估精英 V（Elite V）与地下探险（Underground）表现。榜单按综合实力由强到弱（#1 → #10）排列，准传说已按其宝石稀有度直接并入「Top 10 稀有宝可梦」。',
    sections: [
      {
        key: 'uncommon',
        title: 'Top 10 罕见宝可梦（宝石更便宜）',
        subtitle: '消耗更廉价的罕见宝石升阶，性价比极高 · 排在越前越强',
        accent: '#38bdf8',
        items: [
          { rank: 1,  id: 55501, formNote: '达摩模式' },
          { rank: 2,  id: 464 },
          { rank: 3,  id: 623 },
          { rank: 4,  id: 534 },
          { rank: 5,  id: 68 },
          { rank: 6,  id: 461 },
          { rank: 7,  id: 454 },
          { rank: 8,  id: 589 },
          { rank: 9,  id: 609 },
          { rank: 10, id: 297 }
        ]
      },
      {
        key: 'rare',
        title: 'Top 10 稀有宝可梦（含准传说）',
        subtitle: '消耗稀有宝石升阶 · 精英队除 1 传说 + 1 超级外的核心主力 · 排在越前越强',
        accent: '#c084fc',
        items: [
          { rank: 1,  id: 289 },
          { rank: 2,  id: 248 },
          { rank: 3,  id: 445 },
          { rank: 4,  id: 500 },
          { rank: 5,  id: 389 },
          { rank: 6,  id: 697 },
          { rank: 7,  id: 214 },
          { rank: 8,  id: 409 },
          { rank: 9,  id: 373 },
          { rank: 10, id: 652 }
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
        title: 'v0.6.401 战利品大改：删除树果、大幅增产糖果/晶洞与 250F+ 至尊晶洞',
        text: '地下通道不再掉落任何树果（改由培育屋辅助获取）；作为补偿，神奇糖果与经验糖果掉率提升约 +20%–30%，晶洞约 +15%，且 250 层起至尊晶洞权重再涨 +50%（150F 墙 0.10 → 200F 0.30 → 250F+ 0.45）。注意至尊晶洞仍只出 8 只传说超级覆盖的 9 种属性宝石，其余 9 属性至尊宝石仅限阿尔宙斯精英掉落。'
      },
      {
        title: 'v0.6.401 阿尔宙斯进洞新规：18 形态每日共享 1 次 + 战中自动切属性',
        text: '普通阿尔宙斯全 18 形态合并每天仅可出勤 1 次（异色阿尔宙斯单独计 1 次），每队限 1 只。但进洞后会自动切换为你已拥有的同色最优石板形态迎战每只对手；且每集齐 1 个 ★5 形态全阿尔宙斯 +1%（集齐 18 形态 ★5 直接 +20%，与闪光图鉴乘算）。'
      },
      {
        title: '深层直接出发（v0.6.35/v0.6.401 提速版）',
        text: '战利品加成：50 层 ×1.05 · 75 层 ×1.1 · 100 层 ×1.15 · 150 层 ×1.3；凿岩速度：基础 30s / 25 层 28s / 50 层 25s / 75 层 22s / 100 层 18s / 150 层 10s，且 250 层起每岩仅 5s（详细耗时/碎片对比见上方「🚀 起始层数选择指南」）。'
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

  // 4. 自动重放挂机刷取攻略（v0.6.35 本体引擎实测重算 · 在线 4× & 离线 8h 双模式）
  farmingGuide: {
    version: 'v0.6.35 实机引擎重算（全 77 循环）',
    date: '2026-12-28',
    author: '本站基于 v0.6.35 战斗引擎实测',
    image: 'assets/farming-guide-v062.png',
    subtitle: '已按 v0.6.35 最新源码重跑全游戏 77 个循环（在线 4× 挂机 & 离线 8 小时双模式）——联盟训练家重复对战经验 Bug 修复后，六大联盟经验大幅回落，常规顶级章节全面上位！',
    fixBanner: '🔧 关键版本变动（v0.6.35 源码实证）：作者已修复「训练家重复对战与首次战胜经验相同」的 Bug（仅未通关该地区时联盟训练家享 2.0×–2.4× 经验，通关后重刷统一回落至 1.0×，联盟重刷赏金同步归位）。关都联盟战斗经验从旧版 73M/h 暴跌至 36.0M/h，卡洛斯联盟产钱从 ₱790K/h 回归 ₱507K/h！同时实测发现「离线 8 小时」有两大隐藏机制：① 野生捕获额外扣 +3.36s/次；② 自动跳过馆主与四天王/冠军，导致离线与在线排行显著不同（下方 Top 18 表支持一键切换对比）。',
    goals: [
      {
        want: '刷金钱',
        icon: '💰',
        accent: '#facc15',
        pick: '闪焰队（Team Flare · 卡洛斯）',
        badges: ['在线 ₱1.09M / h', '离线 ₱1.07M / h', '112 秒/圈 · 稳赢'],
        desc: '在线与离线双料产钱冠军！全章几乎都是高额训练家战且野生遇敌极少，既不吃离线捕获耗时惩罚，单圈周转也极快。',
        runnersUp: '在线备选：白银山 ₱1.02M/h（97s/圈）、传说徽章 ₱996K/h、联盟之后 ₱981K/h；离线备选：银河队总部 ₱1.04M/h（离线自动跳过赤日周转暴涨！）、关都冠军之路 ₱847K/h。'
      },
      {
        want: '全队总经验（战斗 + 糖果）',
        icon: '⚡',
        accent: '#34d399',
        pick: '巨人洞窟（Giant Chasm · 合众）',
        badges: ['在线 46.4M / h（焰白带队 51.1M）', '离线 38.4M / h', '买糖高达 50.8M / h'],
        desc: '联盟经验 Bug 修复后，巨人洞窟凭借「32.1M 战斗 + 14.3M 糖果（3 座城镇满触发）」一举登顶在线与离线双料总经验冠军！前排放 1 只满配单刷主力（焰白酋雷姆比帝牙卢卡更快），后排带 5 只吃经验。',
        runnersUp: '在线备选：严酷山 41.8M/h（焰白 44.3M）、联盟之后 40.6M/h。若「只挂纯战斗经验不喂糖」：在线选卡洛斯联盟 38.7M/h 或城都联盟 38.3M/h（焰白 39.1M），离线选城都/神奥联盟 38.1–38.3M/h。'
      },
      {
        want: '金钱 + 经验 + 糖果三修',
        icon: '✨',
        accent: '#c084fc',
        pick: '巨人洞窟（Giant Chasm · 合众）',
        badges: ['₱927K / h', '32.1M 战斗经验', '+ 14.3M 糖果经验 / h'],
        desc: '三项资源综合得分断层第一：总经验第一、糖果经验第一、产钱也高达 ₱927K/h（毕业队 131s/圈时糖果期望更可达 16.3M/h），是当前版本最无脑的万能挂机点。',
        runnersUp: '备选：严酷山（₱942K + 36.7M 战斗 + 5.2M 糖果）、联盟之后（₱981K + 35.6M 战斗 + 5.0M 糖果）、白银山（₱1.02M + 32.8M 战斗 + 4.1M 糖果）。'
      },
      {
        want: '刷经验糖果',
        icon: '🍬',
        accent: '#38bdf8',
        pick: '巨人洞窟（Giant Chasm · 合众）',
        badges: ['练级队 14.3M / h', '速推队 16.3M / h', '离线 14.4M / h'],
        desc: '全游戏唯一单圈坐拥 3 座独立城镇事件（双龙市 / 涟漪镇 / 笼目镇）且单圈 >120 秒完美避开 2 分钟城镇冷却（minMs=120s）的终局循环，糖果产出近乎断层领先其他章节 3 倍！',
        runnersUp: '备选：神奥冠军之路 5.8M/h、严酷山 5.2M/h、联盟之后 5.0M/h、关都冠军之路 5.0M/h（注：单圈 <120 秒的冠军之路每 2 圈才触发 1 次城镇事件，收益减半）。'
      }
    ],
    comparison: {
      title: '四大后期全能循环深度对比（v0.6.35 在线 4× 实测）',
      note: '总经验与糖果无悬念选巨人洞窟 · 纯战斗经验选严酷山 · 兼顾离线与高产钱选联盟之后 · 在线极速产钱选白银山',
      rows: [
        { name: '巨人洞窟（Giant Chasm）', money: '₱927K', moneyWin: false, battleXp: '32.1M', battleWin: false, candyXp: '14.3M', candyWin: true, totalXp: '46.4M', totalWin: true, offTotalXp: '38.4M', lap: '131s（带练 173s）' },
        { name: '严酷山（Stark Mountain）', money: '₱942K', moneyWin: false, battleXp: '36.7M', battleWin: true, candyXp: '5.2M', candyWin: false, totalXp: '41.8M', totalWin: false, offTotalXp: '29.4M', lap: '135s（带练 159s）' },
        { name: '联盟之后（After the League）', money: '₱981K', moneyWin: false, battleXp: '35.6M', battleWin: false, candyXp: '5.0M', candyWin: false, totalXp: '40.6M', totalWin: false, offTotalXp: '34.7M', lap: '130s（带练 163s）' },
        { name: '白银山（Mt. Silver）', money: '₱1.02M', moneyWin: true, battleXp: '32.8M', battleWin: false, candyXp: '4.1M', candyWin: false, totalXp: '36.9M', totalWin: false, offTotalXp: '26.8M', lap: '97s（带练 114s）' }
      ]
    },
    candyBuyTable: {
      title: '把刷到的钱全部买大号经验糖果划得来吗？（v0.6.35 全景对比）',
      note: '大号经验糖果（Exp. Candy Big）：600K 经验 / ₱96K（每 ₱1 换 6.25 经验，各地区同价）。表中金钱为「1 满配帝牙卢卡 + 5 练级位」自身产出；修完联盟重复经验 Bug 后，四大常规后期章节把钱买糖后全面碾压所有六大联盟！',
      rows: [
        { name: '巨人洞窟（Giant Chasm）', battleXp: '32.1M', candyDrops: '14.3M', money: '₱710K', bought: '+ 4.4M', total: '50.8M', offTotal: '42.2M', top: true },
        { name: '严酷山（Stark Mountain）', battleXp: '36.7M', candyDrops: '5.2M', money: '₱802K', bought: '+ 5.0M', total: '46.9M', offTotal: '33.4M' },
        { name: '联盟之后（After the League）', battleXp: '35.6M', candyDrops: '5.0M', money: '₱787K', bought: '+ 4.9M', total: '45.5M', offTotal: '38.9M' },
        { name: '白银山（Mt. Silver）', battleXp: '32.8M', candyDrops: '4.1M', money: '₱864K', bought: '+ 5.4M', total: '42.3M', offTotal: '29.9M' },
        { name: '卡洛斯联盟（Kalos League）', battleXp: '38.7M', candyDrops: '—', money: '₱458K', bought: '+ 2.9M', total: '41.6M', offTotal: '40.8M' },
        { name: '城都联盟（Johto League）', battleXp: '38.3M', candyDrops: '—', money: '₱437K', bought: '+ 2.7M', total: '41.0M', offTotal: '42.0M' },
        { name: '合众联盟（Unova League）', battleXp: '37.7M', candyDrops: '—', money: '₱439K', bought: '+ 2.7M', total: '40.5M', offTotal: '40.7M' },
        { name: '关都联盟（Kanto League）', battleXp: '36.0M', candyDrops: '—', money: '₱419K', bought: '+ 2.6M', total: '38.6M', offTotal: '40.8M' }
      ]
    },
    topLoops: [
      { name: '巨人洞窟', en: 'Giant Chasm', picked: true, moneyK: 927, battleXpM: 32.1, candyXpM: 14.3, totalXpM: 46.4, offMoneyK: 672, offBattleXpM: 24.0, offCandyXpM: 14.4, offTotalXpM: 38.4 },
      { name: '严酷山', en: 'Stark Mountain', picked: false, moneyK: 942, battleXpM: 36.7, candyXpM: 5.2, totalXpM: 41.8, offMoneyK: 705, offBattleXpM: 26.2, offCandyXpM: 3.2, offTotalXpM: 29.4 },
      { name: '联盟之后', en: 'After the League', picked: false, moneyK: 981, battleXpM: 35.6, candyXpM: 5.0, totalXpM: 40.6, offMoneyK: 789, offBattleXpM: 30.3, offCandyXpM: 4.4, offTotalXpM: 34.7 },
      { name: '白银山', en: 'Mt. Silver', picked: false, moneyK: 1016, battleXpM: 32.8, candyXpM: 4.1, totalXpM: 36.9, offMoneyK: 523, offBattleXpM: 20.9, offCandyXpM: 5.9, offTotalXpM: 26.8 },
      { name: '闪焰队', en: 'Team Flare', picked: true, moneyK: 1090, battleXpM: 15.2, candyXpM: 2.3, totalXpM: 17.5, offMoneyK: 1073, offBattleXpM: 15.8, offCandyXpM: 2.2, offTotalXpM: 18.1 },
      { name: '银河队总部', en: 'Galactic HQ', picked: false, moneyK: 902, battleXpM: 13.0, candyXpM: 1.2, totalXpM: 14.2, offMoneyK: 1037, offBattleXpM: 14.2, offCandyXpM: 1.8, offTotalXpM: 16.0 },
      { name: '传说徽章', en: 'Legend Badge', picked: false, moneyK: 996, battleXpM: 16.4, candyXpM: 1.1, totalXpM: 17.6, offMoneyK: 820, offBattleXpM: 13.0, offCandyXpM: 1.0, offTotalXpM: 14.0 },
      { name: '关都冠军之路', en: 'Kanto Victory Road', picked: false, moneyK: 943, battleXpM: 23.1, candyXpM: 5.0, totalXpM: 28.1, offMoneyK: 847, offBattleXpM: 17.6, offCandyXpM: 4.5, offTotalXpM: 22.1 },
      { name: '卡洛斯联盟', en: 'Kalos League', picked: false, moneyK: 507, battleXpM: 38.7, candyXpM: 0, totalXpM: 38.7, offMoneyK: 682, offBattleXpM: 37.0, offCandyXpM: 0, offTotalXpM: 37.0 },
      { name: '城都联盟', en: 'Johto League', picked: false, moneyK: 477, battleXpM: 38.3, candyXpM: 0, totalXpM: 38.3, offMoneyK: 669, offBattleXpM: 38.3, offCandyXpM: 0, offTotalXpM: 38.3 },
      { name: '合众联盟', en: 'Unova League', picked: false, moneyK: 524, battleXpM: 37.7, candyXpM: 0, totalXpM: 37.7, offMoneyK: 695, offBattleXpM: 37.1, offCandyXpM: 0, offTotalXpM: 37.1 },
      { name: '丰缘联盟', en: 'Hoenn League', picked: false, moneyK: 472, battleXpM: 37.6, candyXpM: 0, totalXpM: 37.6, offMoneyK: 671, offBattleXpM: 36.9, offCandyXpM: 0, offTotalXpM: 36.9 },
      { name: '神奥联盟', en: 'Sinnoh League', picked: false, moneyK: 487, battleXpM: 37.4, candyXpM: 0, totalXpM: 37.4, offMoneyK: 664, offBattleXpM: 38.1, offCandyXpM: 0, offTotalXpM: 38.1 },
      { name: '关都联盟', en: 'Kanto League', picked: false, moneyK: 466, battleXpM: 36.0, candyXpM: 0, totalXpM: 36.0, offMoneyK: 672, offBattleXpM: 37.0, offCandyXpM: 0, offTotalXpM: 37.0 },
      { name: '神奥冠军之路', en: 'Sinnoh Victory Road', picked: false, moneyK: 665, battleXpM: 22.5, candyXpM: 5.8, totalXpM: 28.3, offMoneyK: 498, offBattleXpM: 13.6, offCandyXpM: 4.8, offTotalXpM: 18.5 },
      { name: '城都冠军之路', en: 'Johto Victory Road', picked: false, moneyK: 768, battleXpM: 23.1, candyXpM: 5.0, totalXpM: 28.1, offMoneyK: 606, offBattleXpM: 14.7, offCandyXpM: 4.1, offTotalXpM: 18.8 },
      { name: '卡洛斯冠军之路', en: 'Kalos Victory Road', picked: false, moneyK: 870, battleXpM: 20.4, candyXpM: 4.5, totalXpM: 25.0, offMoneyK: 573, offBattleXpM: 14.3, offCandyXpM: 5.3, offTotalXpM: 19.6 },
      { name: '冰山徽章', en: 'Iceberg Badge', picked: false, moneyK: 859, battleXpM: 18.1, candyXpM: 2.2, totalXpM: 20.4, offMoneyK: 632, offBattleXpM: 12.0, offCandyXpM: 1.9, offTotalXpM: 13.9 }
    ],
    footnote: '基于游戏本体 v0.6.35 真实战斗引擎全量跑测 77 个循环，并对前 25 核心循环高精度复验（在线 4× 速度按实机 1.12s/步各跑 30–40 圈，糖果期望按源码 townOdds() + 120s 冷却精确解析消除随机噪声；离线模式直接调用本体 Adventure.offline() 跑满 16 小时取均值）。金钱取 3 套满配毕业队（Lv.100 ★5 异色+20% 最佳口味）最高值；经验按「1 只 Lv.100 ★5 异色帝牙卢卡打头阵 + 5 只待练级宝可梦（不含搭档与凰梨果加成）」实测（注：换用满配焰白酋雷姆单带时，巨人洞窟在线总经验可达 51.1M/h、严酷山可达 44.3M/h）。右上角原图保留 v0.6.2 历史版本供对照。'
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
      { id: 70801, stoneZh: '呆壳兽进化石', stoneEn: 'Slowbronite', place: '12–13 号道路（关都 · 粉红徽章）', cond: '🌧️ 雨天 · 每3h约开1h', rate: '3%' },
      { id: 71301, stoneZh: '暴鲤龙进化石', stoneEn: 'Gyaradosite', place: '愤怒之湖（城都 · 愤怒之湖）', cond: '⛈️ 雷暴', rate: '3%' },
      { id: 73591, stoneZh: '阿勃梭鲁进化石', stoneEn: 'Absolite', place: '120 号道路（丰缘 · 白羽徽章）', cond: '⛈️ 雷暴', rate: '3%' },
      { id: 74601, stoneZh: '暴雪王进化石', stoneEn: 'Abomasite', place: '216 号道路（神奥 · 冰河徽章）', cond: '🌨️ 暴风雪', rate: '3%' },
      { id: 70181, stoneZh: '大比鸟进化石', stoneEn: 'Pidgeotite', place: '1 号道路（关都 · 灰色徽章）', cond: '🌪️ 狂风', rate: '3%' },
      { id: 73101, stoneZh: '雷电兽进化石', stoneEn: 'Manectite', place: '110 号道路（丰缘 · 电力徽章）', cond: '⛈️ 雷暴', rate: '3%' },
      { id: 73341, stoneZh: '七夕青鸟进化石', stoneEn: 'Altarianite', place: '114 号道路（丰缘 · 烟囱山）', cond: '🌪️ 狂风', rate: '3%' },
      { id: 73621, stoneZh: '冰鬼护进化石', stoneEn: 'Glalitite', place: '送神火山山顶（丰缘 · 送神火山）', cond: '❄️ 下雪 · 每12h约开1h', rate: '3%' },
      { id: 73191, stoneZh: '巨牙鲨进化石', stoneEn: 'Sharpedonite', place: '124 号道路（丰缘 · 心灵徽章）', cond: '🌧️ 雨天 · 每4h约开1h', rate: '3%' },
      { id: 74481, stoneZh: '路卡利欧进化石', stoneEn: 'Lucarionite', place: '精通之塔（卡洛斯 · 植物徽章）', cond: '✨ 必出异色', rate: '✨ 100%', alwaysShiny: true }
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

  // 8. 超级团体战机制与概率指南 (mega-raids-guide-v0633.png · v0.6.33)
  megaRaidsGuide: {
    version: 'v0.6.33',
    date: '2026-12-25',
    author: '@destryyy',
    image: 'assets/mega-raids-guide-v0633.png',
    subtitle: '击败超级团体战赢取超级石 · 通关卡洛斯联盟解锁 · 普通石约 25 胜 / 异色石随后约 15 胜 · 嘉珍果可延长 1 小时',
    rules: [
      { icon: '⚔️', title: '入场方式（Get in）', text: '团体战开启时前往对应章节点击「战斗（Fight）」即可入场；在关闭前可无限次重复挑战刷胜。' },
      { icon: '⏰', title: '开启时机（When）', text: '各团体战随机开启，每次持续约 1 小时，对应道路会同步显示下表标注的专属天气。' },
      { icon: '🌧️', title: '呆壳兽 / 巨牙鲨 / 冰鬼护 天气常驻特例', text: '只要对应道路正在下雨（冰鬼护为下雪），这 3 场团体战就会同步开启并一直持续到天气停止！呆壳兽每 3 小时约开 1 小时、巨牙鲨每 4 小时约开 1 小时、冰鬼护每 12 小时约开 1 小时。' },
      { icon: '🫐', title: '嘉珍果（Rowap Berry）延长 1 小时', text: '在激活嘉珍果期间，开启中的超级团体战会额外延长 1 小时开放时间。' },
      { icon: '💎', title: '超级石掉率与保底（3% 起）', text: '单胜基础 3% 掉石；长时间未出货会触发保底逐步抬高掉率（普通石 30 胜后 +0.5%/胜，异色石 10 胜后 +1%/胜）。' }
    ],
    dropBreakdown: {
      totalRate: '3% 起',
      totalSub: '单胜基础 3%，随未出货连胜逐步叠加保底（战败无掉落）',
      normalRate: '约 25 胜',
      normalOneIn: '3% 起，连 30 胜未出后每胜 +0.5% · 平均 25.1 胜（中位数 23 胜）',
      shinyRate: '随后约 15 胜',
      shinyOneIn: '3% 起，连 10 胜未出后每胜 +1% · 拿到普通石后 100% 必刷异色',
      notes: [
        '眼前的超级 Boss 决定掉落石头类型：拿到普通石前 90% 为普通超级（掉普通石）、10% 为异色超级（掉异色石）；拿到普通石后 100% 必刷异色超级，所有胜场直冲异色石。',
        '异色保底会计入此前刷普通石期间打过的未掉石异色场次，因此拿到普通石后再刷异色石平均仅需约 15 胜。'
      ]
    },
    oddsTable: [
      { wins: '5 胜',  normal: 14,   normalLabel: '14%',   shiny: 14,   shinyLabel: '14%' },
      { wins: '10 胜', normal: 26,   normalLabel: '26%',   shiny: 26,   shinyLabel: '26%' },
      { wins: '15 胜', normal: 37,   normalLabel: '37%',   shiny: 46,   shinyLabel: '46%' },
      { wins: '20 胜', normal: 46,   normalLabel: '46%',   shiny: 70,   shinyLabel: '70%' },
      { wins: '25 胜', normal: 53,   normalLabel: '53%',   shiny: 87,   shinyLabel: '87%' },
      { wins: '30 胜', normal: 60,   normalLabel: '60%',   shiny: 96,   shinyLabel: '96%' },
      { wins: '40 胜', normal: 78,   normalLabel: '78%',   shiny: 100,  shinyLabel: '>99.9%' },
      { wins: '50 胜', normal: 93,   normalLabel: '93%',   shiny: 100,  shinyLabel: '>99.9%' },
      { wins: '75 胜', normal: 100,  normalLabel: '>99.9%', shiny: 100, shinyLabel: '>99.9%' }
    ],
    oddsSummary: '累计概率按 v0.6.33 实机保底曲线测算（普通石 30 胜后 +0.5%/胜，异色石 10 胜后 +1%/胜）：普通石平均约 25 胜出货，随后异色石平均约 15 胜出货。每场团战保底各自独立。',
    lucarioException: '✨ 超级路卡利欧（Mega Lucario）：首次获胜即 100% 掉落异色路卡利欧进化石，随后该团体战永久消失。普通路卡利欧进化石来自卡洛斯主线剧情（植物徽章章节 · 精通之塔）。',
    footnote: '数据来源：@destryyy（v0.6.33 · 2026-12-25）并结合游戏实机保底参数（单胜基础 3%，普通石 30 胜后 +0.5%/胜、异色石 10 胜后 +1%/胜）。激活嘉珍果可延长团战 1 小时；呆壳兽/巨牙鲨（雨天）与冰鬼护（下雪）在道路天气触发时额外常驻开启。'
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

  // 3B. 地下探险起始层数选择指南（已同步 v0.6.35 新凿岩速度：基础 30s / 25–150 层提速 / 250 层起 5s）
  undergroundStartFloorFaq: {
    version: 'v0.6.401 无果增产 + 250F+ 至尊晶洞提权实算',
    date: '2026-12-31',
    author: '本站基于 v0.6.401 本体源码实测重算',
    image: 'assets/underground-starting-floor-faq.png',
    subtitle: '已同步 v0.6.401 地下掉落大改（清空树果 → 糖果 +20–30%、晶洞 +15%、250 层起至尊晶洞再 +50%）与凿岩速度（1 层 30s → 150 层 10s → 250 层起 5s）——单趟等价碎片整体暴涨 +15%–21%，至尊晶洞产出暴涨 +48%–52%！',
    legend: '金框 = 该行单趟总收益最高（相差 2% 以内）；⭐ 最佳选择 = 保持最高总收益前提下耗时最短的出发层；配色由绿（最高收益）渐变至红（低 30% 以上）。v0.6.401 因 250F+ 至尊晶洞权重翻升，所有能打到 350 层以上的队伍无脑 150 层起步！',
    starts: [
      { floor: 1,   label: '第 1 层出发',   bonus: '加成 ×1 · 30s/岩' },
      { floor: 50,  label: '第 50 层出发',  bonus: '加成 ×1.05 · 25s/岩' },
      { floor: 75,  label: '第 75 层出发',  bonus: '加成 ×1.1 · 22s/岩' },
      { floor: 100, label: '第 100 层出发', bonus: '加成 ×1.15 · 18s/岩' },
      { floor: 150, label: '第 150 层出发', bonus: '加成 ×1.3 · 10s/岩' }
    ],
    rows: [
      {
        falls: 200, color: '#7dd3fc',
        cells: [
          { loot: '2,020', time: '2h 17m', perHr: '880/h',   gold: true,  best: false, tone: 'good' },
          { loot: '1,990', time: '1h 32m', perHr: '1,300/h', gold: true,  best: true,  tone: 'good' },
          { loot: '1,920', time: '1h 12m', perHr: '1,600/h', gold: false, best: false, tone: 'ok' },
          { loot: '1,840', time: '52 min', perHr: '2,120/h', gold: false, best: false, tone: 'mid' },
          { loot: '1,360', time: '20 min', perHr: '4,080/h', gold: false, best: false, tone: 'bad' }
        ],
        verdict: '1 层与 50 层单趟收益最高（差距 1.5% 内）；选 50 层最快仅 1h 32m（等价碎片由 1,720 涨至 1,990）。150 层虽仅 20 分钟但总收益少 33%。'
      },
      {
        falls: 250, color: '#60a5fa',
        cells: [
          { loot: '3,120', time: '2h 55m', perHr: '1,070/h', gold: true,  best: false, tone: 'good' },
          { loot: '3,150', time: '2h 06m', perHr: '1,500/h', gold: true,  best: false, tone: 'good' },
          { loot: '3,130', time: '1h 43m', perHr: '1,820/h', gold: true,  best: false, tone: 'good' },
          { loot: '3,110', time: '1h 20m', perHr: '2,330/h', gold: true,  best: true,  tone: 'good' },
          { loot: '2,790', time: '42 min', perHr: '3,990/h', gold: false, best: false, tone: 'mid' }
        ],
        verdict: '1 至 100 层单趟总收益几乎持平（1.3% 内）；选 100 层最短仅 1h 20m（等价碎片涨至 3,110）。150 层虽省一半时间但总收益少 11%。'
      },
      {
        falls: 300, color: '#818cf8',
        cells: [
          { loot: '4,340', time: '3h 19m', perHr: '1,310/h', gold: false, best: false, tone: 'ok' },
          { loot: '4,420', time: '2h 30m', perHr: '1,770/h', gold: true,  best: false, tone: 'good' },
          { loot: '4,470', time: '2h 07m', perHr: '2,110/h', gold: true,  best: false, tone: 'good' },
          { loot: '4,500', time: '1h 44m', perHr: '2,600/h', gold: true,  best: true,  tone: 'good' },
          { loot: '4,370', time: '1h 06m', perHr: '3,980/h', gold: false, best: false, tone: 'ok' }
        ],
        verdict: '50 / 75 / 100 层总收益最高（100 层 4,500 碎片仅 1h 44m）；若只追至尊晶洞，150 层起步已反超（0.39 vs 0.35 颗）且仅需 1h 06m！'
      },
      {
        falls: 350, color: '#a78bfa',
        cells: [
          { loot: '5,550', time: '3h 55m', perHr: '1,420/h', gold: false, best: false, tone: 'ok' },
          { loot: '5,700', time: '3h 05m', perHr: '1,850/h', gold: false, best: false, tone: 'ok' },
          { loot: '5,800', time: '2h 43m', perHr: '2,140/h', gold: false, best: false, tone: 'ok' },
          { loot: '5,900', time: '2h 20m', perHr: '2,530/h', gold: true,  best: false, tone: 'good' },
          { loot: '5,950', time: '1h 42m', perHr: '3,500/h', gold: true,  best: true,  tone: 'good' }
        ],
        verdict: '无脑 150 层出发：单趟总收益最高（5,950，较旧版 +20%）且耗时仅 1h 42m！单趟至尊晶洞由 0.40 暴涨至 0.59 颗（+48%）、神奇糖果 24.5 颗。'
      },
      {
        falls: 400, color: '#c084fc',
        cells: [
          { loot: '6,770', time: '4h 51m', perHr: '1,390/h', gold: false, best: false, tone: 'ok' },
          { loot: '6,970', time: '4h 04m', perHr: '1,710/h', gold: false, best: false, tone: 'ok' },
          { loot: '7,140', time: '3h 40m', perHr: '1,950/h', gold: false, best: false, tone: 'ok' },
          { loot: '7,300', time: '3h 18m', perHr: '2,210/h', gold: false, best: false, tone: 'ok' },
          { loot: '7,530', time: '2h 38m', perHr: '2,860/h', gold: true,  best: true,  tone: 'good' }
        ],
        verdict: '无脑 150 层出发：单趟收益高达 7,530 碎片（较旧版 +21%），单趟至尊晶洞跃升至 0.79 颗（+52%）+ 30.4 颗神奇糖果 + 38.1 颗大糖！'
      }
    ],
    geodesCols: ['止步 ~200 · 50 层开', '止步 ~250 · 100 层开', '止步 ~300 · 100 层开', '止步 ~350 · 150 层开', '止步 ~400 · 150 层开'],
    geodesRows: [
      { name: '💜 稀有晶洞（Rare Geodes）',       vals: ['2.9', '3.9', '5.2', '6.1', '7.6'] },
      { name: '👑 传说晶洞（Legendary Geodes）',  vals: ['1.3', '2.3', '3.3', '4.3', '5.4'] },
      { name: '💎 至尊晶洞（Supreme Geodes）',    vals: ['0.05', '0.17', '0.35', '0.59', '0.79'] },
      { name: '🍬 神奇糖果（Rare Candies）',      vals: ['12.8', '16.4', '21.6', '24.5', '30.4'] },
      { name: '🍭 大号经验糖果（Exp. Candy Big）', vals: ['10.7', '18.3', '24.9', '30.7', '38.1'] }
    ],
    method: '计算规则：基于 v0.6.401 官方源码精确掉率期望（树果已全部移除、战利品 ×1.2、各出发层加成，250 层起至尊晶洞墙体权重由 0.30 升至 0.45 / 守卫由 0.38 升至 0.57）+ 凿岩耗时参数（WALL_MS = 30s、WALL_FROM = {25:28s, 50:25s, 75:22s, 100:18s, 150:10s}、250 层起 5s/岩）。单趟等价碎片折算沿用社区标准：1 颗晶洞 = 对应宝石价格的一半（普通 50 / 罕见 85 / 稀有 170 / 传说 500 / 至尊 2,500 碎片）、1 颗神奇糖果 = 20 碎片、₱5,000 = 1 碎片。',
    footnote: '提示：右上角原图保留 12/16 旧版作历史对照，本页全部 25 格等价碎片与晶洞/糖果产出已按 v0.6.401 源码精确重算；战斗偏慢或过早减员的队伍耗时会略长。'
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

  // 11. 地下通道挖矿一图流（v0.6.401 本体引擎 40 轮同种子精测 · 12 主题终局 10 队不重复 + 单借用/0借用最优解）
  undergroundOneMap: {
    version: 'v0.6.401 本体引擎 40 轮精算 · 12 主题终局 10 队（仅需 1 借用）',
    date: '2026-12-31',
    author: '本站 v0.6.401 本体引擎 40 种子全战利品实测',
    image: 'assets/underground-onemap-v0629.png',
    subtitle: '严格遵守 v0.6.401 阿尔宙斯每日限 1 次 + 18 形态自动切属性 · 全员 Lv.100 ★5 闪光 +20% · 150 层起跳 · 日均至尊晶洞暴涨至 6.29–6.39 颗！',
    banner: '🏆 v0.6.401 重大翻身：工业区改用补强「火焰牙」的自备超级烈咬陆鲨★（362.9 F，反超借用巨金怪 +6.2 层！），陨石区启用补强「三色牙」的自备超级班基拉斯★（357.4 F，暴涨 +9.4 层！）——全 10 队必借好友从 2 只锐减为仅需 1 只超级巨金怪★！单日总层数 3,619.3 F（满 18 形态 ★5 阿尔宙斯冲至 3,631.5–3,645.4 F），日均至尊晶洞随 250F+ 提权飙升至 6.29 颗（原 4.77 颗，+32%）+ ~256 神奇糖果 + ~321 大糖！',
    benchmarks: [
      { name: '🏆 v0.6.401 终局满 18 形态全闪阿尔宙斯上限（18★5 +20% 自动切属性）', borrow: '超级巨金怪★ ×1', totalFl: '3,645.4 F', avgFl: '364.54 F', diff: '+41.7 F', shards: '1,399（满借 1,568）', supreme: '6.39 颗' },
      { name: 'v0.6.401 终局 18 普阿★5 + 1 闪妖阿★5（吃满 +20% 神格加成）', borrow: '超级巨金怪★ ×1', totalFl: '3,631.5 F', avgFl: '363.15 F', diff: '+27.8 F', shards: '1,391（满借 1,558）', supreme: '6.33 颗' },
      { presetKey: 'optimal', name: '🏆 v0.6.401 终局 10 主题最优解（工业超烈咬 + 陨石超老班 · 仅 1 借用）', borrow: '超级巨金怪★ ×1', totalFl: '3,619.3 F', avgFl: '361.93 F', diff: '+15.6 F', shards: '1,384（满借 1,550）', supreme: '6.29 颗', top: true },
      { presetKey: 'zeroBorrow', name: '🛡️ v0.6.401 全图鉴纯自备 0 借用冠军解（仅差 4.2 层 · 30 全闪 0 重复）', borrow: '0 借用', totalFl: '3,615.1 F', avgFl: '361.51 F', diff: '+11.4 F', shards: '1,379', supreme: '6.26 颗' },
      { name: 'v0.6.35 旧版 10 队直跑 v0.6.401 引擎（未做工业/陨石优化）', borrow: '超级巨金怪★ ×2', totalFl: '3,603.7 F', avgFl: '360.37 F', diff: '旧版基准', shards: '1,373', supreme: '6.08 颗' },
      { presetKey: 'noArc', name: '⚡ v0.6.401 零阿尔宙斯 · 3 队联动无冲突解（仅 1 借用）', borrow: '超级巨金怪★ ×1', totalFl: '3,583.6 F', avgFl: '358.36 F', diff: '-20.1 F', shards: '1,361（满借 1,528）', supreme: '6.15 颗' }
    ],
    presets: {
      optimal: {
        label: '🏆 v0.6.401 最优解（3,619.3 F · 仅借 1 巨金）',
        summary: '当前展示：v0.6.401 终局 10 主题最优解（单闪妖精阿尔宙斯基准 3,619.3 F；集齐 18 普阿★5 享 +20% 达 3,631.5 F，18 闪阿★5 自动切属性达 3,645.4 F）。因工业区改用补强火焰牙的超烈咬陆鲨★、陨石区改用补强三色牙的超班基拉斯★，全 10 队仅远古区必借 1 只超级巨金怪★！',
        overrides: {}
      },
      zeroBorrow: {
        label: '🛡️ 纯自备 0 借用（3,615.1 F · 仅差 4.2 层）',
        summary: '当前展示：v0.6.401 纯自备 0 借用冠军解（3,615.1 F · 30 只全闪 0 重复，与 1 借用最优解仅差 4.2 层！仅调整繁茂/坑道/远古 3 队，其余 7 队原封不动）。',
        stripBorrowOpt: true,
        overrides: {
          lush: {
            fl: 384.2, range: '362–407', guardLoss: '1/40', dur: '约 152 分', changed: '0 借用调整',
            members: [
              { id: 250, shiny: true, taste: 'atk' },
              { id: 485, shiny: true, taste: 'spa' },
              { id: 72121, shiny: true, taste: 'atk', alt: { kind: 'swap', id: 72571, shiny: true, diff: '-3.4层' } },
            ],
            note: '0 借用版改由自备超级巨钳螳螂★出场（384.2 F，仅差 0.9 层且守卫仅败 1/40），把补强双刃头槌的超级波士可多拉★腾给坑道区。'
          },
          galleries: {
            fl: 368.0, range: '320–393', guardLoss: '0/40', dur: '约 142 分', changed: '0 借用调整',
            members: [
              { id: 639, shiny: true, taste: 'atk', alt: { kind: 'swap', id: 638, shiny: true, diff: '-5.1层' } },
              { id: 64602, shiny: true, taste: 'spa' },
              { id: 73061, shiny: true, taste: 'atk' },
            ],
            note: '0 借用版用繁茂腾出的超级波士可多拉★（v0.6.401 新增双刃头槌 150，40 轮 0 守卫败、368.0 F！）接替超级巨金怪★，把唯一自备巨金怪专供远古区。注：请假王削弱后仅 353.9 F，不再推荐作平替。'
          },
          ancient: {
            fl: 344.5, range: '306–377', guardLoss: '2/40', dur: '约 134 分',
            members: [
              { id: 249, shiny: true, taste: 'spa' },
              { id: 49317, shiny: true, taste: 'spa' },
              { id: 73761, shiny: true, taste: 'atk' },
            ],
            note: '0 借用版直接上阵自备的唯一 1 只超级巨金怪★，全程无需好友借用；若拥有 18 形态 ★5 普通阿尔宙斯，无需异色也可靠自动切属性+20% 达 348.0 F（18 闪 ★5 可达 370.6 F！）。'
          }
        }
      },
      noArc: {
        label: '⚡ 零阿尔宙斯（3,583.6 F · 仅借 1 巨金）',
        summary: '当前展示：v0.6.401 零阿尔宙斯 3 队联动无冲突解（3,583.6 F · 完全无需升格至尊宝石的阿尔宙斯，仅联动调整远古/巢穴/冰封 3 队且全 10 队仅必借 1 只巨金怪）。',
        overrides: {
          ancient: {
            fl: 345.4, range: '307–382', guardLoss: '2/40', dur: '约 132 分', changed: '零阿 3 队联动',
            members: [
              { id: 249, shiny: true, taste: 'spa' },
              { id: 716, shiny: true, taste: 'atk' },
              { id: 73821, shiny: true, taste: 'spa' },
            ],
            note: '零阿尔宙斯联动 #1：把巢穴的哲尔尼亚斯★（v0.6.401 实测地下仍为红·攻 345.4 F 胜过蓝·特攻 337.5 F！）与冰封原始盖欧卡★调来，直接反超单形态闪妖精阿尔宙斯（344.5 F）！'
          },
          hideout: {
            fl: 340.8, range: '303–370', guardLoss: '0/40', dur: '约 122 分', changed: '零阿 3 队联动',
            members: [
              { id: 385, shiny: true, taste: 'spa' },
              { id: 717, shiny: true, taste: 'spa' },
              { id: 73831, shiny: true, taste: 'atk' },
            ],
            note: '零阿尔宙斯联动 #2：哲尔尼亚斯★调往远古后，由闲置的基拉祈★（蓝·特攻）无缝补位，40 轮 0 守卫败且与其余 9 队 0 冲突。'
          },
          frozen: {
            fl: 349.0, range: '304–377', guardLoss: '3/40', dur: '约 115 分', changed: '零阿 3 队联动',
            members: [
              { id: 486, shiny: true, taste: 'atk' },
              { id: 644, shiny: true, taste: 'atk' },
              { id: 73761, shiny: true, taste: 'atk', borrow: true },
            ],
            note: '零阿尔宙斯联动 #3：原始盖欧卡★调往远古后，用远古腾出的唯一 1 个超级巨金怪★借用位补齐冰封区（349.0 F）。'
          }
        }
      }
    },
    variants: [
      {
        title: '👑 v0.6.401 阿尔宙斯自动切属性 & 神格阶梯（实测）',
        text: '远古区同队友 40 轮实测：单闪妖阿★5（+1%）= 344.5 F → 18 普阿全★5（+20%自动切）= 348.0 F（普通反超单闪！）→ 1 闪妖阿+18 普阿★5（+20%）= 356.7 F → 18 闪阿全★5（+20%自动切）= 370.6 F（0 守卫败！）。且普阿/闪阿每日各限 1 次独立计次。'
      },
      {
        title: '💎 v0.6.401 战利品大洗牌（无树果 · 至尊晶洞 +32%）',
        text: '树果移出地下后，10 趟日均直接产出：~1,384 碎片（8 常规超级全借好友 +15% 可达 ~1,550）、6.29–6.39 颗至尊晶洞（旧版仅 4.77 颗！）、~45 传说晶洞、~256 神奇糖果、~321 大号经验糖果 + ~321 XL 糖果！'
      },
      {
        title: '🔥 v0.6.401 实测口味与避坑结论',
        text: '哲尔尼亚斯虽获 130 威力大地掌控，但地下 40 轮实测近身战/超级角击/逆鳞覆盖面仍让「红·攻」领先蓝·特攻 +5.5~+7.9 层！请假王削弱 135 种族值后坑道暴跌至 353.9 F，改用勾帕路翁平替；远古区因玛力露丽/恰雷姆加强整体压低，卡 2 槽仍建议卡「幽暗(329.5 F) + 骸骨(347.4 F)」。'
      }
    ],
    zones: [
      {
        key: 'lush', name: '繁茂区（繁茂）', icon: '🌿', color: '#22c55e', isNew: true, foes: ['grass', 'bug', 'fairy'],
        teams: [
          {
            no: '1', fl: 385.1, range: '358–409', guardLoss: '0/40', dur: '约 155 分',
            members: [
              { id: 250, shiny: true, taste: 'atk' },
              { id: 485, shiny: true, taste: 'spa' },
              { id: 73061, shiny: true, taste: 'atk', borrowOpt: true, alt: { kind: 'swap', id: 72121, shiny: true, diff: '-0.9层' } },
            ],
            note: 'v0.6.401 全地下第一神图（40 轮 0 守卫败、单趟日均 0.72+ 至尊晶洞）：超级波士可多拉补强双刃头槌 150，也可换超级巨钳螳螂（384.2 F）或补强飞膝踢的超级火焰鸡（380.8 F）。'
          },
        ]
      },
      {
        key: 'galleries', name: '坑道区（隧道）', icon: '⛏️', color: '#f59e0b', foes: ['normal', 'bug', 'flying'],
        teams: [
          {
            no: '2', fl: 371.3, range: '355–392', guardLoss: '0/40', dur: '约 130 分',
            members: [
              { id: 639, shiny: true, taste: 'atk', alt: { kind: 'swap', id: 638, shiny: true, diff: '-5.1层' } },
              { id: 64602, shiny: true, taste: 'spa' },
              { id: 73761, shiny: true, taste: 'atk', borrowOpt: true, alt: { kind: 'swap', id: 73061, shiny: true, diff: '-3.3层' } },
            ],
            note: '40 轮 0 守卫败、下限高达 355 层！请假王削弱后仅 353.9 F 不再推荐，无代拉基翁可换勾帕路翁（362.9 F）或雷吉奇卡斯（371.4 F）；超级位用超级波士可多拉仅差 3.3 层。'
          },
        ]
      },
      {
        key: 'frozen', name: '冰封区（冰封）', icon: '❄️', color: '#38bdf8', isNew: true, foes: ['ice', 'water', 'flying'],
        teams: [
          {
            no: '3', fl: 366.8, range: '308–391', guardLoss: '1/40', dur: '约 126 分',
            members: [
              { id: 486, shiny: true, taste: 'atk', alt: { kind: 'swap', id: 145, shiny: true, diff: '-9.4层' } },
              { id: 644, shiny: true, taste: 'atk' },
              { id: 73821, shiny: true, taste: 'spa' },
            ],
            note: 'v0.6.401 喷水改随血量衰减后原始盖欧卡仍稳守 366.8 F（仅降 2.7 层、守卫仅败 1/40），搭配雷吉奇卡斯（捏碎 120）+ 捷克罗姆，0 借用需求。'
          },
        ]
      },
      {
        key: 'industrial', name: '工业区（工业）', icon: '⚙️', color: '#94a3b8', isNew: true, foes: ['electric', 'steel', 'poison'],
        teams: [
          {
            no: '4', fl: 362.9, range: '318–382', guardLoss: '1/40', dur: '约 134 分',
            members: [
              { id: 483, shiny: true, taste: 'spa' },
              { id: 64501, shiny: true, taste: 'atk' },
              { id: 74451, shiny: true, taste: 'atk', borrowOpt: true },
            ],
            note: '🆕 v0.6.401 最大赢家！超级烈咬陆鲨新增「火焰牙」直切工业区钢/虫/草钢盾，362.9 F（1/40 守卫败）直接反超借用超级巨金怪（356.7 F）+6.2 层，还省下 1 个必借好友位！'
          },
        ]
      },
      {
        key: 'crystal', name: '水晶区（水晶）', icon: '💎', color: '#60a5fa', foes: ['ice', 'psychic', 'steel'],
        teams: [
          {
            no: '5', fl: 361.0, range: '304–391', guardLoss: '4/40', dur: '约 120 分',
            members: [
              { id: 494, shiny: true, taste: 'atk', alt: { kind: 'swap', id: 244, shiny: true, diff: '-5.8层' } },
              { id: 643, shiny: true, taste: 'spa' },
              { id: 72141, shiny: true, taste: 'atk', borrowOpt: true, alt: { kind: 'swap', id: 72571, shiny: true, diff: '-27.3层' } },
            ],
            note: 'v0.6.401 逆势暴涨 +7.6 层至 361.0 F！比克提尼（必喂红·攻）+ 莱希拉姆 + 超级赫拉克罗斯火格双核，实测远胜补强飞膝踢的超级火焰鸡（333.7 F）。'
          },
        ]
      },
      {
        key: 'hideout', name: '巢穴区（巢穴）', icon: '🐾', color: '#f43f5e', isNew: true, foes: ['fighting', 'dark', 'normal'],
        teams: [
          {
            no: '6', fl: 359.6, range: '328–379', guardLoss: '4/40', dur: '约 132 分',
            members: [
              { id: 717, shiny: true, taste: 'spa', alt: { kind: 'swap', id: 385, shiny: true, diff: '-18.8层' } },
              { id: 716, shiny: true, taste: 'atk' },
              { id: 73831, shiny: true, taste: 'atk' },
            ],
            note: 'XY 双神 + 原始固拉多（新增高温重压物理火本系，红·攻更稳）：实测哲尔尼亚斯红·攻（359.6 F）依然领先蓝·特攻大地掌控（354.1 F）+5.5 层，0 借用需求。'
          },
        ]
      },
      {
        key: 'meteor', name: '陨石区（陨石）', icon: '☄️', color: '#c084fc', isNew: true, foes: ['dragon', 'fire', 'psychic'],
        teams: [
          {
            no: '7', fl: 357.4, range: '302–381', guardLoss: '2/40', dur: '约 116 分',
            members: [
              { id: 382, shiny: true, taste: 'spa' },
              { id: 48701, shiny: true, taste: 'atk' },
              { id: 72481, shiny: true, taste: 'atk', borrowOpt: true, alt: { kind: 'swap', id: 71301, shiny: true, diff: '-2.0层/0守卫败' } },
            ],
            note: '🆕 v0.6.401 阵容升级！超烈咬调去工业区后，此处启用补强「三色牙」的自备超级班基拉斯★暴涨至 357.4 F（比旧版超烈咬 348.0 F 高 +9.4 层！）；超级暴鲤龙★（355.4 F、0/40 守卫败）为极稳平替。'
          },
        ]
      },
      {
        key: 'flooded', name: '水淹区（浸水）', icon: '🌊', color: '#0ea5e9', foes: ['water', 'grass', 'electric'],
        teams: [
          {
            no: '8', fl: 356.4, range: '317–380', guardLoss: '2/40', dur: '约 142 分',
            members: [
              { id: 487, shiny: true, taste: 'atk' },
              { id: 64601, shiny: true, taste: 'atk' },
              { id: 71811, shiny: true, taste: 'spa', borrowOpt: true, alt: { kind: 'swap', id: 70031, shiny: true, diff: '-8.3层' } },
            ],
            note: '因野生玛力露丽攻击加强（50→90）与蜥蜴王补招微降至 356.4 F，但守卫败降至仅 2/40；超级电龙可直接借好友享 +15% 碎片。'
          },
        ]
      },
      {
        key: 'volcanic', name: '火山区（火山）', icon: '🌋', color: '#fb923c', foes: ['fire', 'rock', 'ground'],
        teams: [
          {
            no: '9', fl: 354.3, range: '299–377', guardLoss: '4/40', dur: '约 104 分',
            members: [
              { id: 383, shiny: true, taste: 'atk' },
              { id: 484, shiny: true, taste: 'spa', alt: { kind: 'swap', id: 245, shiny: true, diff: '-11.5层' } },
              { id: 74601, shiny: true, taste: 'spa', borrowOpt: true },
            ],
            note: '4 倍抗火的帕路奇亚 + 固拉多 + 超级暴雪王（专切 4 倍秒杀烈咬/土台龟/超甲狂犀守卫），全榜耗时最快（约 104 分），40 轮仅 4 次守卫败。'
          },
        ]
      },
      {
        key: 'ancient', name: '远古区（远古）', icon: '🏛️', color: '#facc15', foes: ['dragon', 'fighting', 'fairy'],
        teams: [
          {
            no: '10', fl: 344.5, range: '306–377', guardLoss: '2/40', dur: '约 134 分',
            members: [
              { id: 249, shiny: true, taste: 'spa' },
              { id: 49317, shiny: true, taste: 'spa' },
              { id: 73761, shiny: true, taste: 'atk', borrow: true },
            ],
            note: '全 10 队唯一必借好友位（超级巨金怪★）：v0.6.401 远古因玛力露丽/恰雷姆加强整体变难，单闪妖阿★5 为 344.5 F；但只要凑齐 18 普阿★5 吃满 +20% 即可跃升 356.7 F（纯 18 普阿自动切属性也有 348.0 F），18 闪阿★5 全自动切属性更是直冲 370.6 F（0/40 守卫败）！'
          },
        ]
      },
    ],
    footnote: '模拟方法：直接拉起 PokéCatch v0.6.401 官方源码 Underground.simulate() + lootSum()，在全部 40 组全新独立种子下对 12 主题、3 套预设与 5 档阿尔宙斯神格/自动切属性状态逐一实机复验；其中「日均直接碎片 / 至尊晶洞 / 糖果」均按 v0.6.401 源码无噪声楼层期望公式精算（无树果、250F+ 至尊晶洞权重 0.45/0.57）。全员 Lv.100 ★5 闪光 +20% 单攻满配，均从 150 层起跳。右上角「查看社区原版一图流」保留早期原图对照。'
  }
};
