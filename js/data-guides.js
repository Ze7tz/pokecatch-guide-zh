'use strict';

// 地下榜按评分器的主题顺序展示，原始回放沿用本体键。
function makeUndergroundGuide(rank) {
  const {panels,version,n} = window.PC_THEME_DATA;
  const colors = ['#fb923c','#38bdf8','#a78bfa','#60a5fa','#f59e0b','#facc15',
    '#22c55e','#94a3b8','#0ea5e9','#a8a29e','#f43f5e','#c084fc'];
  const aliases = {shadowy:'dark',tunnels:'galleries'};
  const row = r => ({...r, fl:r.score/n});
  const zones = window.PCScoring.undergroundZoneNames.map(({key,zh,en,icon},idx) => {
    const p = panels.find(x => x.rank===rank && x.key===(aliases[key]||key));
    const {single,fixed,auto} = p.arc;
    return {
      key, name:zh, en, icon, color:colors[idx], foes:p.foes, leads:p.leads, n,
      best:p.best.map(row), noLeg:p.noLeg.map(row), bestMega:p.bestMega.map(row), regular:row(p.regular), common:row(p.common),
      arc:{...p.arc,single:row(single),fixed:row(fixed),auto:row(auto)}
    };
  });
  const arcGain = z => (z.arc.auto.score-z.arc.fixed.score+z.arc.confirm[2]-z.arc.confirm[1])/(2*n);
  const ordered = [...zones].sort((a,b)=>arcGain(b)-arcGain(a));
  const signed = x => (x>0?'+':'')+x.toFixed(2);
  const range = z => z.name+' '+signed(arcGain(z))+' 层';
  const distinct = zones.flatMap(z => [...new Map([...z.best,...z.noLeg,...z.bestMega].map(x=>[x.id,x])).values()]);
  const changed = distinct.reduce((s,x)=>s+x.changed,0);
  const wins = zones.filter(z=>z.arc.auto.score>z.arc.fixed.score && z.arc.confirm[2]>z.arc.confirm[1]).length;
  return {
    version:'v'+version+' · 每项 '+n+' 趟复测',
    image:rank?'assets/underground-guide-rank5-v06251.png':'assets/underground-guide-261129png.png',
    zones,
    rankBanner:`${rank?'满阶 18 形态神格为 +20%，单形态为 +1%。':'零阶形态不提供神格，仍可自动切换。'}持有 18 种同色形态时，${wins} 个主题在两组种子中均由自动切换领先。合并 48 趟后，自动相对锁定的差值最高为${range(ordered[0])}，最低为${range(ordered.at(-1))}。`,
    whatsNew:[
      {title:'先看候选，再看实队',text:'综合榜和无传说榜用 3 只同形态宝可梦作横向测试，实际配队仍受同队限制。组队时用各区列出的两名主力，第三位可选其他非超级队员、超级进化或阿尔宙斯。缺少传说时可参考无传说前三名的实队结果。榜单层数取最后通过层的平均值。'},
      {title:'如何读异常差值',text:`一般伤害招式附带异常上限 30%，特例 75%。差值为本体减去双方取消此上限的对照，纯变化招式不变。三个前八榜按区去重，${distinct.length*n} 趟中 ${changed} 趟层数变化。差值反映模型影响，不能当作跨版本增减。`},
      {title:'如何读形态差值',text:'同一支队、相同起手形态。在同一组种子中比较单形态与集齐后锁定，可观察神格影响，集齐后自动与锁定的差值反映切换。锁定仅用于回放对照。普通与异色分别占用每日一次名额，每队最多一只阿尔宙斯。'}
    ],
    startFloorTip:'这里统一从第 1 层出发。选起点请看起始层数指南，个人练度、异色、口味和禁招请用智能派遣。',
    startFloorTable:window.PCUndergroundGuide.startFloorTable,
    mechanics:[
      {title:'守卫与深层战斗',text:'每 10 层先治疗，再挑战双倍属性守卫。100 层起敌方等阶逐渐提高，350 层满阶，此后每层额外强化 1%。250 层后野生战增多，到 400 层每层 3 场。'},
      {title:'主题与掉落',text:'主题随机轮换，影响野怪、守卫和石板权重。同属性出战没有额外加成。地下不再掉落树果，250 层起至尊晶洞权重提高，基础凿岩时间降至 5 秒。'},
      {title:'切形态条件',text:'神格按普通与异色合并后的满阶形态去重。遇敌时只在同色可用形态中比较，对位分超过当前形态 0.05 才切换，保留生命比例和异常。'}
    ],
    footnote:'标星代表传说或幻之宝可梦。六地区通关，普通色 100 级，无口味和禁招。459 种非超级、非阿尔宙斯最终形态各初筛 4 趟，综合前 26 与无传说前 22 取并集复测，同物种只展示最高分形态。按榜单顺序跳过互斥成员选两名主力。固定主力后再初筛 50 种超级和 18 种阿尔宙斯，分别取前 20 和前 6 复测。阿尔宙斯以单形态复测最高者起手，另用 24 个新种子独立验证切换。独立验证不计入排行榜。复测另用 24 个同主题种子，同分先比守卫败次，再按编号。排名仅代表本次样本，接近时可优先用已有队员。'
  };
}

// 简体中文攻略。各板块版本与历史原图分开标注。
window.PC_GUIDES = {
  // 交互榜由 v0.6.41 本体数据与站内评分生成。图片保留为历史对照。
  legendaryTiers: { ...window.PCRaids.legendaryTiers, image: 'assets/legendary-rank-tiers-v0633.png' },
  megaTop20: { ...window.PCRaids.megaTop20, image: 'assets/mega-top20-v0633.png' },
  arceusGuide: { ...window.PCRaids.arceusGuide, image: 'assets/arceus-guide-v0633.png' },

  // 同一批 v0.6.41 数据，与其他满配榜一起重建。旧图只作历史对照。
  investmentTiers: {
    version:'v0.6.41',
    date:'普通精英 V 与地下各占 50%',
    image:'assets/rare-uncommon-tiers-v0633.png',
    summary:'先按持有宝石选择组别。精英 V 与地下两项排名等权，同分优先精英 V。卡片列出各项组内名次，可按主要玩法取舍。',
    footnote:'各组仅含当前没有后续进化的非传说、非超级形态。Lv.100、满阶、异色加成 20%，每项分别在加物攻减特攻、加特攻减物攻中择优。按默认权重估算，不读取个人存档。旧版图片只作历史参考。',
    sections:['uncommon','rare'].map((key,index)=>{
      const pool=window.PC_RAID_DATA.investment[key];
      return {key,title:'Top 10 '+(index?'稀有':'罕见')+'宝可梦',
        subtitle:'共 '+pool.length+' 个候选形态',accent:index?'#c084fc':'#38bdf8',
        items:pool.slice(0,10).map(row=>({...row,formNote:'精英 V 第 '+row.elite+' · 地下第 '+row.underground}))};
    })
  },

  undergroundGuideRank5: makeUndergroundGuide(5),
  undergroundGuide: makeUndergroundGuide(0),

  // 4. 挂机基准。数据来自 scripts/bench-loops.js，保留旧攻略原图仅供对照。
  farmingGuide: {
    version: 'v0.6.401 · 77 条循环',
    image: 'assets/farming-guide-v062.png',
    subtitle: '六地区通关后重复挑战。每条循环测 3 支队伍，在线和离线各跑 3 次，每次 8 小时。下表统一折算每小时收益。',
    fixBanner: '在线最高档的内部编号是 4，默认计时为 2.8 秒 ÷ 2.5 = 1.12 秒/步。观看战斗时，动画耗时会影响圈速。离线最多结算 8 小时，每步 1.12 秒，每次捕获事件另扣 3.36 秒，自动重刷跳过馆主和已通关联盟的首领战。',
    footnote: '总经验为五个练级位的击倒经验加经验糖果折算值，不含重复捕获的家族经验、神奇糖果或卖物品收入。满级队只比较金钱及掉落。数字先汇总再取整，差距较小时名次可能随随机掉落、阵容和圈速改变。',
    get topLoops() { return window.PC_FARM_DATA.loops; }
  },

  // 5. 当前数值由 PC_BERRY_DATA 提供。仅保留历史原图作对照。
  berryGuide: {
    version: 'v0.6.41',
    image: 'assets/berry-guide-v060.png',
    subtitle: '按目标查 14 种树果与 77 条路线，试算新蛋闪率、辅助等阶和每日许愿概率。'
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
    legendaryRaidNote: window.PCRaids.legendaryRaidNote + ' 普通与异色各自从 1% 起算，前 250 球不变，之后每球增加 0.1 个百分点。详见周二传说超级团战页。',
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
    version: "v0.6.401",
    date: "本体规则核对",
    author: '@destryyy',
    image: 'assets/tastes-guide.png',
    subtitle: "彩虹方块重抽喜恶，单色方块培养能力。最多两项正加成，合计上限 20%。",
    concepts: [
      {
        badge: '核心规则 · 喜 + 厌',
        accent: '#a78bfa',
        title: '什么是口味（Taste）？',
        metrics: ["初始喜欢 +10%","讨厌 −20%"],
        desc: "单色方块每次增加 1 点培养值，单项最高 25 点。能力加成按曲线递增，越接近上限，下一颗增加得越少。HP 不受影响。",
        note: "讨厌的颜色无法投喂。改喂另一色会削弱原加成，开始第三色时先清掉较弱的一项。",
      },
      {
        badge: '培养目标 · 赢下 Boss 战',
        accent: '#34d399',
        title: '如何挑选最佳口味组合？',
        metrics: ['堆高核心输出', '舍弃无用属性'],
        desc: '先看常用招式依赖物攻还是特攻，再决定提高哪项能力。选择讨厌项时，还要考虑换招和其他玩法对这项能力的需求。',
        note: '物攻手 → 喜欢红色（攻击）；特攻手 → 喜欢蓝色（特攻）；需要抢先手（对战塔等）→ 喜欢粉色（速度）。讨厌用不到的另一项输出或速度即可（档案展示单项满配的理论评分变化）。'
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
      { num: '1', title: '彩虹方块 → 锁定讨厌', desc: '若讨厌项已合适，直接喂目标颜色。使用彩虹方块会重置培养并重抽喜恶，新的喜欢项随机获得 +10%。' },
      { num: '2', title: '投喂目标喜欢颜色', desc: '在合众对战塔商店购买对应颜色的能量方块（20 BP / 个），一直喂到喜欢加成拉满（约 +20%）。' },
      { num: '3', title: '完成 / 修正方法', desc: '只需改变喜欢项时，持续喂目标色即可。需要调整讨厌项时才重抽彩虹方块，结果随机。' }
    ],
    shopTip: "解锁合众后可培养口味。对战塔商店的单色方块每颗 20 BP，彩虹方块每颗 150 BP，后者还需通关合众联盟。",
    footnote: "重抽会清空原培养进度，新讨厌项排除上一次的讨厌项。多丽米亚以当前培养值最高的一项和讨厌项决定造型。",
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

  shinyLegendaryMegaRaids: { ...window.PCRaids.shinyLegendaryMegaRaids, image: 'assets/shiny-legendary-mega-raids-v06247.png' },

  undergroundStartFloorFaq: window.PCUndergroundGuide.undergroundStartFloorFaq,

  // 9. 本体 CELLS 与野战胜利结算取自 v0.6.41，六条路线沿用旧图样本。
  zygardeCellsGuide: {
    version: 'v0.6.41',
    rate: 0.05,
    need: 100,
    sampleVersion: 'v0.6.22',
    author: '@destryyy',
    image: 'assets/zygarde-cells-guide.png',
    subtitle: '卡洛斯剧情野战每个有效胜场有 5% 概率掉落 1 个细胞。实际效率取决于你每小时能赢多少场。',
    rules: [
      { icon: '🦌', title: '同时持有两只传说', text: '收集前需同时拥有哲尔尼亚斯（#716）和伊裴尔塔尔（#717）。缺少任意一只时不会掉落。' },
      { icon: '🧬', title: '按胜场计数', text: '只计卡洛斯剧情野战胜利。活动、对战塔、精英战、传说区域和游走传说不计。宝可梦群整场胜利只算一次。' },
      { icon: '🏁', title: '收集上限 100 个', text: '达到上限后停止掉落。持有量包括联动暂存的细胞。集齐后可前往「联盟之后」的终结洞窟挑战基格尔德。' }
    ],
    places: [
      { rank: 1, name: '超能徽章', en: 'Psychic Badge', routes: '15 号道路 ×3 · 16 号道路 ×3 · 荒废饭店 ×3 · 冰霜洞窟 ×4 · 17 号道路 ×3', wilds: '16 场/圈', perHr: '~30 个/h', hrs100: '~3.3 h', top: true },
      { rank: 2, name: '岩壁徽章', en: 'Cliff Badge', routes: '8 号道路 ×3 · 古香镇 ×2 · 9 号道路 ×3 · 闪耀洞窟 ×4 · 遥香市 ×2', wilds: '14 场/圈', perHr: '~27 个/h', hrs100: '~3.7 h' },
      { rank: 3, name: '虫虫徽章', en: 'Bug Badge', routes: '2 号道路 ×3 · 白檀森林 ×4 · 3 号道路 ×3 · 22 号道路 ×3', wilds: '13 场/圈', perHr: '~26 个/h', hrs100: '~3.8 h' },
      { rank: 4, name: '冰山徽章', en: 'Iceberg Badge', routes: '18 号道路 ×3 · 水涟镇 ×2 · 19 号道路 ×3 · 19 号道路（西）×3', wilds: '11 场/圈', perHr: '~26 个/h', hrs100: '~3.8 h' },
      { rank: 5, name: '卡洛斯冠军之路', en: 'Victory Road', routes: '20 号道路 ×3 · 宝可梦村 ×3 · 21 号道路 ×3 · 冠军之路 ×4 · 冠军之路（山顶）×3', wilds: '16 场/圈', perHr: '~25 个/h', hrs100: '~4.0 h' },
      { rank: 6, name: '战斗徽章', en: 'Rumble Badge', routes: '10 号道路 ×3 · 11 号道路 ×3 · 映照洞窟 ×4 · 娑罗市 ×2', wilds: '12 场/圈', perHr: '~24 个/h', hrs100: '~4.1 h' }
    ],
    tips: [
      { icon: '🔁', warn: false, title: '用相同时长比较路线', text: '记录多圈总用时，包括赶路、训练家、重开等时间。尝试在最后一段野战结束后重开，比较每小时有效胜场。' },
      { icon: '💪', warn: false, title: '优先缩短单场时间', text: '尽量让先手队员一击收尾。若召来宝可梦群会拖慢战斗，刷细胞时可先停用榴石果。' },
      { icon: '🧬', warn: false, title: '短时掉落会波动', text: '本体的细胞判定未读取天气、时段、树果或异色倍率。请按真实用时统计，游戏加速的影响已经包含在实测胜场里。' }
    ],
    footnote: 'v0.6.41 的掉落规则见 CELLS 和野战胜利结算。历史样本来自 v0.6.22 原图，每步约 3.4 秒，打完最后一段野战即重开。未按新版重测路线名次。'
  },

  // 10. 升阶吃糖策略指南（大号经验糖果 vs 神奇糖果 · rank-up-candy-guide.png · 2026-12-18）
  rankUpCandyGuide: {
    version: 'v0.6.401',
    date: '逐级经验计算',
    author: 'PokéCatch Helper',
    image: 'assets/rank-up-candy-guide.png',
    subtitle: '从 ★0 Lv.100 到 ★5 Lv.100。每次升阶回到 Lv.5，经验清零。每提高一阶，升级所需经验乘 1.5。',
    steps: [
      { num:'1', title:'先吃大糖', desc:'同一阶内可以连升多级。升阶时剩余经验清零，每一阶都要单独计算整颗用量。' },
      { num:'2', title:'后段再吃神奇糖果', desc:'神奇糖果只补足当前等级剩余经验。越接近升级，能省下的经验越少。' },
      { num:'3', title:'按库存和产出安排', desc:'两种糖可以同时积攒。填写同一周期的产出和当前库存，查看各阶分别从几级开始换糖。' }
    ],
    worthNote: '按该级从零经验开始计算。已有经验时，只需补剩余部分。矩阵保留一位小数。',
    thresholdFormula: '比较每阶不同切点的组合，以两种糖中等待较久的一项为准。同样快时优先少用神奇糖果，再少用大糖。',
    method: '每阶先大糖后神奇糖果，切入等级表示已到达的等级。下表按单级经验相当于多少颗大糖设定固定阈值，额外列出五阶独立选点的方案。',
    footnote: '假设每个周期末领取固定产出，升阶宝石已备齐，等级上限为 100。未计入其他经验来源和额外购买。'
  },

  undergroundOneMap: window.PCUndergroundGuide.undergroundOneMap
};
