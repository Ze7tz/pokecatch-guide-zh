# PokéCatch 简体中文全攻略整合站 · 项目维护与跨对话交接手册

> **当前同步版本**：游戏本体 **v0.6.401**（2026-12-31，已完成图鉴/招式/Boss 实机评分引擎 v3 + 地下探险派遣 v3 / 终局 10 队 / 起始层数指南；待续：新版培育屋 & 树果指南、阿尔宙斯二阶段/精英 & 周二传说超级团战指南）· **880 形态**（1–6 世代 + 50 超级进化 + 18 形态至尊阿尔宙斯）· **430 招式** · **16 份攻略与高清原图**  
> **项目路径**：`C:\Users\41670\.gemini\antigravity\scratch\pokecatch-guide-zh`  
> **GitHub 仓库**：`https://github.com/Ze7tz/pokecatch-guide-zh`（Pages：`https://ze7tz.github.io/pokecatch-guide-zh/`）  
> **使用方式**：在线访问 GitHub Pages / 自建镜像，或直接双击 [index.html](index.html) 100% 离线打开。

---

## 1. 目录结构与文件职责

```text
pokecatch-guide-zh/
├── index.html                   # 主入口：14 个顶部页签 + 宝可梦深度档案弹窗 + 高清灯箱 + 导入导出弹窗
├── HANDOFF.md                   # 本交接与维护手册
├── README.md                    # GitHub 首页说明 + 朋友服务器 Nginx/cron 自动同步镜像教程
├── .nojekyll                    # 跳过 GitHub Pages Jekyll 构建
├── .gitignore                   # 忽略临时源码 app.*.js、日志与编辑器文件
├── .github/workflows/deploy.yml # push main 自动跑 node scripts/verify.js 并发布纯静态产物到 GitHub Pages
├── css/
│   └── styles.css               # 全部样式与 5 套主题变量（light 默认 / green / sepia / sky / dark）
├── js/
│   ├── data-dex.js              # window.PC_DEX (880 形态) + window.PC_MOVE_ZH (426 招式简中译名)
│   ├── data-weights.js          # window.PC_WEIGHT_DATA (18×18 属性克制表 + 880 形态 Lv.100 招式配置)
│   ├── data-engine.js           # window.PC_ENGINE_DATA (v0.6.35 真实敌池：64 Boss / 332 对战塔 / 12 主题野怪+守卫 / 18 属性糖果工厂池 / 16 只宝可方块首领与 AOE / 6 地区闪光图鉴池 / single & TEAM_APART)
│   ├── data-guides.js           # window.PC_GUIDES (全部 16 份攻略长图的结构化简中数据，含地下通道挖矿一图流)
│   ├── data-story.js            # window.PC_STORY_DATA (v0.6.354 源码提取：全 6 地区 102 章节开荒数据、879 形态分等级进攻招式解锁表、道中连战与小Boss、御三家×化石推荐、送蛋/赠宠/定点/遇敌率)
│   ├── scoring.js               # window.PCScoring (v2 实机引擎评分：线性 HP + 64 Boss Hs() + 332 对战塔战损 + 地下全能/联防双评估)
│   ├── app.js                   # window.PCApp (主渲染、评分器、全图鉴、所有攻略页签、深度档案弹窗、灯箱、主题切换、自定义精灵图源 ?sprites=)
│   ├── type-tools.js            # window.PCTypeTools (🛡️ 属性攻防覆盖表 + 🎯 打击面计算器，1–6 世代无特性规则)
│   ├── box-dispatch.js          # window.PCBox (💻 宝可梦电脑 + 📎 书签一键导出/覆盖导入 pc-box-1 + 🤖 地下平滑瓶颈联防与 2-for-2 派遣)
│   ├── daily-dispatch.js        # window.PCDaily (🍬 每日活动智能配队：糖果工厂 6 人全池联防 + 宝可方块首领 10 人 150 秒实时竞速)
│   └── story-guide.js           # window.PCStory (🧭 地区开荒渐进配队助手：自由选御三家零偏置 + 按御三家推荐化石 + 稀有预警与亲民下位替代 + 一键纯亲民模式)
├── scripts/
│   └── verify.js                # 离线全量自动化校验脚本（执行 `node scripts/verify.js`）
└── assets/                      # 16 张当前在用高清攻略原图（0 冗余文件）
```

### `PC_DEX` 单行数组字段约定（[js/data-dex.js](js/data-dex.js)）
```text
[0:id, 1:zh, 2:en, 3:fr, 4:slug, 5:gen, 6:types[], 7:stats[6], 8:finalEvo, 9:gemRarity, 10:spriteBounds, 11:baseId?, 12:legendary?, 13:spriteId?, 14:isMega?]
```
- `gemRarity` 现为 5 档：`supreme`（**26 形态** = 8 只传说超级 + 18 形态阿尔宙斯，覆盖全 18 属性；其中 9 种传说超级属性可由至尊晶洞开出，其余 9 属性仅限阿尔宙斯精英 6 周轮换掉落）、`legendary`、`rare`、`uncommon`、`common`。
- **`isMega`（索引 14）必须独立于 `gemRarity`**：切勿用 `gemRarity === 'mega'` 判断超级进化（v0.6.2 起 42 只非传说超级已归入 `rare` / `uncommon` 池）。

---

## 2. 必须遵守的硬性约束

1. **100% 离线双击可用（`file://` 协议）**：
   - 严禁使用 `<script type="module">` 或本地 `fetch()`（会触发浏览器 CORS 拦截）。
   - 保持按顺序加载普通 `<script src="js/...">` 挂载 `window.*` 全局对象；精灵图联网优先加载、离线自动优雅降级为属性色徽标。
2. **全站简体中文 & 5 套主题色全兼容**：
   - 新增样式必须使用 `css/styles.css` 中定义的 CSS 变量（`--bg-*` / `--text-*` / `--border` / `--rarity-*` 等），严禁写死暗色或亮色背景文字色。
3. **不破坏用户浏览器本地存档**：
   - `localStorage` 键名：`pokecatch-zh-theme`、`pokecatch-zh-offline-v1`（自定义梯队与权重）、`pokecatch-zh-box-v2`（电脑独立个体 `{ [id]: { n?:{rank}, s?:{rank} } }`）、`pokecatch-zh-box-meta-v1`（个体真实等级/口味方块/禁招元数据）、`pokecatch-zh-bays-v1`、`pokecatch-zh-daily-v1`（糖果工厂与宝可方块首领状态）、`pokecatch-zh-story-v1`（🧭 地区开荒地区/御三家/化石/章节/亲民模式状态）、`pokecatch-zh-shinydex-v1`，以及可选精灵图源覆盖键 `pokecatch-zh-sprite-base`（通过 URL `?sprites=...` 设置、`?sprites=reset` 清除）。
4. **保持工作区整洁**：
   - 每次更新完成后，清理根目录散落的临时源码/日志/原始截图，并删除 `assets/` 中已被新版本替代且不再被引用的过期旧图（`scripts/verify.js` 会强校验 `0 orphan assets`）。

---

## 3. 当前已同步的关键游戏机制（截至 v0.6.292）

- **实机引擎评分与联防派遣 v2（v0.6.292 源码实测重构）**：
  - `js/data-engine.js` 提取自游戏本体 `v0.6.292` 源码，内置 64 只终局传说/超级 Boss（含专属 `burst` 技能与 Elite V 血量倍率）、332 只对战塔终局敌池、地下 6 大区完整 1–6 世代野怪池 + 2× 神奥 Top 10 守卫池、307 只纯异常状态招式、`single` 多形态唯一映射与 `TEAM_APART`（莱希拉姆↔焰白酋雷姆、捷克罗姆↔暗黑酋雷姆互斥）。
  - `js/scoring.js` 全面采用源码线性 HP 公式，Boss 战复现 `Hs()` 乘法输出×生存与 `1/60` 真实灼伤/中毒 DOT，对战塔评估跨层不回血平均掉血 + 先手秒杀 + 防御抗性，地下探险兼顾全能抗压与 `autoSwitch` 联防专精。
  - `js/box-dispatch.js` 全面升级为 3 人小队 `autoSwitch` 协同优化器（贪心构建 + 替补/跨队 2-opt 局部搜索，默认软优先拆分同物种并支持「严禁同物种同队」开关、一键排除 4 队 / 排除本队 / 撤销上一步），内置确定性实机蒙特卡洛模拟器直接输出每队预期层数与高危终结者预警。
  - 「⛏️ 地下探险 → 🗺️ 挖矿一图流（终局 10 队）」已完整收录并经实机引擎 540 趟蒙特卡洛验算。

- **超级进化与至尊宝石（v0.6.2–v0.6.252）**：
  - 8 只传说超级为 `supreme`（至尊宝石，原蛋白石），且至尊宝石只存在其覆盖的 **9 种属性**（超能力、格斗、龙、飞行、水、地面、火、岩石、妖精）；`SUPREME_TYPES` 见 `js/app.js`。
  - 42 只非传说超级按物种稀有度归入 `rare`（600 种族值以上保底稀有）或 `uncommon`，与常规宝可梦共享宝石池；评分器提供「仅看非超级」复选框方便对比。
  - 已升阶宝可梦可直接超级进化并保留等阶；**v0.6.24 已在界面移除「取回超级石」**，超级进化不可逆（放生仍返石）；每队限 1 只超级。
- **全渠道超级石保底 & 传说超级团战（v0.6.24–v0.6.252）**：
  - **超级团体战**：基础单胜 3% 掉石；拿到普通石后该团战 Boss 永远刷为异色超级；普通石连胜 **30 场**无出后每胜 **+0.5%**（最晚 224 胜必出）；异色石 v0.6.25 为 5 胜后、**v0.6.252 微调为 10 胜后**每胜 **+1%**。
  - **地图隐藏点（Map Spots）**：基础 1%，两次判定需间隔 15 场任意战斗；v0.6.25 为 30 次后、**v0.6.252 微调为 35 次后**每次 **+0.5%**。
  - **野生掉落（v0.6.252 新增保底）**：1% / 1.5% / 3% 掉率分别在连刷 **100 / 75 / 50 次**无出后每次 **+0.5%**。
  - **地下至尊晶洞（v0.6.252 新增保底）**：基础 10% 开出化石翼龙/大钢蛇/勾魂眼石，连开 **10 颗**未出后每颗 **+2.5%**。
  - **周二传说超级团体战（v0.6.245+）**：先 1% 捕获普通形态（每胜 1 球），捕获后解锁精英 I–V（精英 I/II/IV/V 各送至尊宝石、精英 III 送边框），通关后开放异色捕获；「⚡ 超级进化 → ✨ 异色传说超级团战榜」已内置 8 大 ✦ Boss 的 27,000 场模拟梯队榜（常规 Top 50 / 超级 Top 40 / 传说 Top 20）。
- **v0.6.332 平衡调整、世界交换体系与 5 份 v0.6.33 攻略长图同步（2026-12-26）**：
  - `js/data-dex.js` 已同步超级大嘴娃攻击 `105→147`、超级恰雷姆攻击 `100→140`，`PC_MOVE_ZH` 补充 `hyperspace-fury`（异次元猛攻）与 `dark-void`（暗黑洞）。
  - `js/data-weights.js` 已同步卡洛斯传说专属招式威力上调（归天之翼 150、千箭/千波/大地神力 110、核心惩罚者/钻石风暴/异次元洞 130、解放胡帕新增 Lv.65 异次元猛攻 105）及波克基斯（波导弹）、艾路雷朵/超级艾路雷朵（叶刃）、巨钳蟹（臂锤）、双弹瓦斯（热风）、土台龟（木槌 + 飞叶风暴 Lv.70）、大剑鬼（超级角击）、人造细胞卵（预知未来 Lv.60）新招式与等级。
  - `js/data-engine.js` 已同步达克莱伊异常状态招式（暗黑洞 `dark` 60% 催眠取代催眠术）及卡洛斯传说 Boss 专属大招威力。
  - `js/data-guides.js`、`js/app.js`、`index.html` 与 `assets/` 已同步 5 份 v0.6.33（12/25 满配 Lv.100 ★5 异色+20% 最佳口味）攻略图：`legendary-rank-tiers-v0633.png`（66 项传说满阶优先榜）、`mega-top20-v0633.png`（地下/精英 V Top 5 + 双模式 S/A/B Top 20）、`arceus-guide-v0633.png`（首轮破盾最强 6 只 + 3 套满配 100% 胜率 24–26s 速刷队，明确「异色升阶不增强阿尔宙斯」机制）、`rare-uncommon-tiers-v0633.png`（罕见 Top 10 & 稀有含准神 Top 10）与 `mega-raids-guide-v0633.png`（呆壳兽/巨牙鲨/冰鬼护天气常驻特例 + 嘉珍果延长 1 小时 + 异色石 10 胜起保底约 15 胜出货）。
  - **v0.6.35 地下通道 12 主题 & 新凿岩速度全站同步（2026-12-27）**：
    - `js/data-engine.js`、`js/scoring.js`、`js/box-dispatch.js`、`js/app.js` 与 `index.html` 全面扩展至全部 12 主题（原 6 区 + 新增繁茂/工业/冰封/骸骨/巢穴/陨石，保留 `shadowy`/`tunnels` 内部键兼容历史本地存档），覆盖 12 主题野怪与神奥守卫池、12 主题评分与 120 席匈牙利配队、宝可梦档案 12 主题面板、4 探险位自由选 12 主题协同派遣与 12 主题电脑实力榜。
    - `js/data-guides.js` 同步按 v0.6.35 新凿岩速度（基础 30s / 25–150 层 28s–10s / 250 层起 5s）重算「🚀 起始层数选择指南」全 25 格耗时与每小时效率（缩短 16%–38%）。
    - 基于 v0.6.35 本体 `Underground.simulate()` + `lootSum()` 累计 ~40,000 场模拟与 50,000 天槽位马尔可夫分析，将「⛏️ 地下探险 → 🗺️ 挖矿一图流（v0.6.35 终局 10 队）」升级为 **「留 2 槽卡住最弱的幽暗+骸骨、其余 2 槽循环前 10 大主题」的 10 主题各 1 队不重复三超级巨金怪体系（10 队均值 3,645.5 F，较 v0.6.332 旧 6 主题解 3,580.0 F 暴涨 +65.5 层、达成前 10 主题无限复用天花板 3,676.0 F 的 99.2%，2 槽卡位加权日均期望 3,655.3 F；仅需借 2 只超级巨金怪★且 0 未实装传说超级；若 8 支含常规超级队全借满级好友享 +15% 掉落，日均碎片 1,398→1,565）**，并同步内置 0 借用（3,636.4 F）、零阿尔宙斯 3 队无冲突轮换（3,610.3 F）、繁茂二刷替补与全混刀神兽 40 轮口味验证。
  - **v0.6.354 地区开荒渐进配队 v2 重构（2026-12-29）**：
    - `js/data-story.js` 升级至 `v0.6.354`：新增 `learnMoves`（全 879 形态分等级真实进攻招式解锁前沿表，彻底杜绝 Lv.100 空气技能幻觉）、补全所有主线 `eggs` 免费送蛋（如神奥第 7 章钢铁岛亚玄送利欧路蛋、百代市波克比蛋、城都波克比/奇异蛋）并提取全 102 章 `gauntlet`（最长无回血连战步数、道中常见敌方属性、必打干部/劲敌小 Boss）；优化神奥候选池（加入钢铁岛路卡利欧、迷幻洞窟青铜钟、大湿地毒骷蛙与百代过渡猫头夜鹰，将象牙猪延至第 9 章入队避免卡死 217 路）；全量核查 17 处定点/任务宝可梦（双斧战龙 10 断牙、花岩怪 108 灵魂+16 幽灵、5 形态洛托姆前置/天气/25% 刷新、城都红暴鲤龙限雷雨 rate 3、不可捕获超级 Boss/宝可梦塔幽灵 Boss、丰缘大吾之家铁哑铃限击败冠军后回访），清零不存在的「高级球」文案改标「金色蔓莓果 ×1.5」，明确卡洛斯坚盾剑怪暗之石(盾牌)/觉醒之石(刀剑)独立分支。
    - `js/story-guide.js` & `css/styles.css` 全面升级：按章节等级上限 `ch.cap` + 当前进化形态读取真实招式（全站 2,697 条克制标注 0 幻觉），并新增地区世代进化锁（严禁前几世代越权进化出后续世代的跨世代进化型，如前三代自爆磁怪→三合一磁怪、城都象牙猪→长毛猪、神奥仙子伊布→皮可西/青铜钟），与「禁用高级球」一并写入 `scripts/verify.js` 永久防回归；评分综合馆主、道中连战抗压、本系滞后惩罚与全队共同弱点漏洞补强；章节情报卡新增「🔥 高压道中连战预警 / 🥚 免费送蛋 / 📜 任务解锁定点 / ⚡ 剧情 Boss / 🏆 通关后回访赠宠」，宝可梦卡片新增「⚡ 当前等级主力招（含滞后本系提示）」与「🛡️ ×4 高危弱点联防提醒」。神奥草苗龟线实机引擎验算：第 2 章 70%→90%、第 6 章 25%→93%、第 8 章切锋雪原 18%→93%。
  - **v0.6.401 图鉴/招式/Boss 实机评分引擎 v3 与地下探险全量升级（2026-12-31）**：
    - **图鉴与招式同步**（`js/data-dex.js`、`js/data-weights.js`、`js/data-story.js`）：同步 4 只种族值变动（玛力露丽攻 50→90、请假王 670→535[攻100/特攻60/速60]、恰雷姆攻 60→100、掘地兔攻 56→95）、20 条稀有度变动（18 形态阿尔宙斯 `legendary→supreme`、懒人獭/过动猿 `rare→uncommon`）、42 形态 Lv.100 进攻招式变动（14 只进化补招、6 只升级补招、大地掌控 130 妖精特攻、捏碎 120、高温重压 80，以及未写进日志的玛力露丽删水炮/恰雷姆删精神强念）、丰缘千里道馆 `power 0.84→1.05`；`PC_MOVE_ZH` 增至 430 招式（补 `geomancy` / `heat-crash`）。
    - **实机评分引擎 v3**（`js/data-engine.js`、`js/scoring.js`、`js/app.js`）：64 只精英 V Boss 写入独立 `e5Hp` / `e5Power` / `chromaHp` / `chromaPower` 与最新 `burst`，`evaluateBossReal` 升级为单槽对 Boss 总血量贡献占比模型（与本体内置 `ELITE_WORTH` 527 形态 Spearman 相关达 **`0.9179`**）；实装 `POWER_HP`（喷火/喷水/捏碎/抓狂/起死回生）与 `POWER_IF`（盐水/祸不单行/毒液冲击/硬撑）动态威力规则；对战塔敌池按新种族值重排并计入 201+ 层异色 `+15%` 强化；至尊宝石梯度表放开全 18 属性显示。
    - **地下探险引擎 v3 & 终局 10 队重构**（`js/box-dispatch.js`、`js/data-guides.js`、`scripts/verify.js`）：`box-dispatch.js` 实装阿尔宙斯每日按普通/异色各限 1 次、每队限 1 只、进洞自动切同色最优石板形态及神格加成 `godStat`（+1%/★5 形态，满 18 形态 +20%）；基于 v0.6.401 `Underground.simulate()` 40 种子复验升级终局 10 队——工业区改用新获火焰牙的自备超级烈咬陆鲨★（`362.9 F`，反超借用巨金怪 `+6.2 F`）、陨石区改用新获三色牙的自备超级班基拉斯★（`357.4 F`，`+9.4 F`），全 10 队必借好友从 2 只锐减至 **1 只**（最优解 `3,619.3 F` / 满 18 普阿★5 `3,631.5 F` / 满 18 闪阿★5 自动切 `3,645.4 F` / 纯自备 0 借用 `3,615.1 F` / 零阿 `3,583.6 F`），请假王移出坑道平替；起始层数 25 格与晶洞/糖果表按 v0.6.401 无树果增产 + 250F+ 至尊晶洞提权（日均 `6.29–6.39` 颗）全部重算。
    - **⏳ 下次对话待续的 v0.6.401 剩余模块**（根目录保留本地未跟踪的 `app.95b6422fe0.json` 与 `changelog.txt` 供直接续做，完成后再清理）：
      1. **树果刷取指南 + 新版培育屋（Day Care）全辅助速查**：同步地下树果清零现状，整理培育屋 16 只定点采果辅助间隔表、20+ 辅助与 7 只幻兽数值、吉拉祈许愿池权重，以及源码实锤的未公告暗改（异色亲代生蛋闪率 `1/10 → 1/16`，异色寄养经验 `10× → 5×`，基础孵蛋 `4h → 4.5h`，仅 2 辅助槽 + 6h 锁）。
      2. **阿尔宙斯团战（二阶段 3 属性护盾 + 精英 I–V 6 周轮换）+ 周二传说超级团战（自由选怪 + 250 球保底 `+0.1%/球`）指南更新**。
  - **v0.6.35 挂机刷取全 77 循环实机重算（2026-12-28）**：
    - 验证 `v0.6.35` 源码已修复「联盟训练家重复对战仍给首次通关 2.0×–2.4× 经验」与联盟重刷赏金倍率 Bug（`!regionDone(region)` 拦截，通关后联盟重刷回落 1.0× 经验与 `moneyWon=0.5` / `LEADER_REPLAY_MONEY=0.1`），拉起本体 `Adventure` 战斗引擎重跑全 77 循环并对前 25 核心循环做「在线 4×（40 圈 + `townOdds` 120s 冷却精确期望）+ 离线 8h（`Adventure.offline()` 16h 均值）」双模式高精度复验。
    - 全面更新 `js/data-guides.js`（`farmingGuide`）、`js/app.js` 与 `index.html`：刷钱冠军易主为 **闪焰队**（在线 ₱1.09M/h · 离线 ₱1.07M/h，离线备选银河队总部 ₱1.04M/h）；总经验 / 三修 / 糖果冠军全面归属 **巨人洞窟**（在线 46.4M/h、焰白带队 51.1M/h、含买糖 50.8M/h，离线 38.4M/h 含买糖 42.2M/h）；六大联盟在线回落至 36.0–38.7M/h（关都联盟 73M→36.0M/h 垫底，离线跳过四天王后城都/神奥联盟 38.1–38.3M/h、产钱涨至 ₱664–695K/h）；Top 18 排行新增「🌐 在线 4× / 🌙 离线 8h」一键切换对比。
- **异色交换市场情绪与需求度体系（v0.6.28 → v0.6.332 重构）**：
  - v0.6.332 起异色价值由独立历史热度表 `WORLD_SHINY`（基于真实在线交换搜索热度，62 档指数映射 `0.165–6.050`）× 最新地区时效倍率 `1 + 2 × 0.5^(天数/18)` 计算；需求档位按 `提供/需求` 比值分为 `<0.45`（无）/ `0.45–0.8`（低）/ `0.8–2.5`（中）/ `≥2.5`（高，**高需求 100% 必成且最长 2 小时**）。
- **升阶吃糖策略（12/18）**：
  - 「💰 挂机刷取 → 🍬 升阶吃糖策略」已内置大号经验糖果 vs 神奇糖果切点进度条、等价大糖矩阵及 10 档个人产出比阈值计算器。
- **形态招式表修复（v0.6.252）**：
  - `js/data-weights.js` 已同步修复花蓓蓓/花叶蒂/花洁夫人全花色、彩粉蝶全 19 种花纹、雌性高傲雉鸡与火炎狮及晴天樱花儿共 34 个形态的 100 级进攻招式池。
- **宝可梦电脑、动态闪光加成 & 地下探险**：
  - 全员（含传说、幻之、洛托姆、超级进化）均已开放异色形态与独立普通/异色录入、独立 Rank（★0–★5）；**评分器、深度档案弹窗与宝可梦电脑已全面打通 6 地区异色图鉴动态加成**（每满 10% 提供 +2%，最高 +20%；超级进化按原形态所属地区计算，与游戏源码 `shinyStat` 一致），并在评分器顶部提供「按地区异色图鉴 / 统一 +20% / 统一 +10% / 无闪光」四档即时切换。
  - **远古区（Ancient）敌池已同步为 `龙 / 格斗 / 妖精`**（覆盖 `data-engine.js`、`scoring.js`、`box-dispatch.js`、`undergroundGuideRank5` 与 `undergroundOneMap`）。
  - 地下智能派遣已由旧版线性匈牙利升级为 **v2 3人小队 `autoSwitch` 协同优化器**（贪心构建 + 替补/跨队 2-opt 调优 + 确定性实机蒙特卡洛预期层数估算，默认软优先拆分同物种并支持「严禁同物种同队」开关、一键排除 4 队 / 排除本队 / 逐步撤销）；「⛏️ 地下探险」页签包含 4 个子视图：协同派遣 & Rank 5 满阶榜、🗺️ 挖矿一图流（终局 10 队）、🚀 起始层数选择指南、Rank 0 历史榜。
  - **自定义精灵图源（适配朋友自建私服镜像）**：`js/app.js` 精灵图按 `window.PC_SPRITE_BASE` → URL `?sprites=...`（写入 `localStorage` `pokecatch-zh-sprite-base`，`?sprites=reset` 清除）→ `pokecatch-online.pages.dev` → PokeAPI → 离线属性色徽标 依次降级。

---

## 4. 后续版本标准更新流程（给后续 Agent 的速查指南）

### A. 解析游戏最新本体源码（`app.<hash>.js` 或 `.json`）
用户可在游戏页 Chrome F12 → `源代码/来源` → `pokecatch-online.app/bundle/` 右键另存 `app.<hash>.js` 到工作区。
- **查看最新更新日志**：在源码中搜索 `CHANGELOG = [` 截取上次同步版本之前的内容即可获取全部中/英/法更新日志。
- **提取全量精确数据 & 实机引擎模拟**：在 Node.js（Windows 沙箱中 Python 不可用，统一用 `node`）中截取源码从开头到 `a.Sfx = new Proxy({` 之前（覆盖 `Game`、`Mega`、`Adventure`、`Underground`、`Tower`、`LegendZones`、`MegaRaid` 全部玩法模块），末尾拼接 `window.__POKE = a; })();`，配极简 DOM（含 `createTreeWalker`、`MutationObserver`）/localStorage/Fetch/AbortController/NodeFilter/`LANG_PICK: { pref:'en', lang:'en', LANGS:['fr','en','es'] }` stub，并将 `setInterval: () => 0`、`setTimeout(fn, 0) -> setImmediate(fn)`，放进 `vm.runInNewContext`，即可直接读取并生成 `js/data-dex.js`、`js/data-weights.js` 与 `js/data-engine.js`：
  - `POKE.Game.DEX`（全形态、种族值、属性、`mega` 标记）、`POKE.Game.tierIndex(id)`（精确稀有度：`0:common, 1:uncommon, 2:rare, 3:legendary, 4:unique, 5:supreme`）
  - `POKE.MOVES`、`POKE.Game.movePower` / `moveAcc`、`POKE.STATUS.MOVES`（307 只非伤害状态招式）
  - `POKE.Underground.guardsOf(theme)` & 1–6 世代最终进化野怪池、`POKE.LegendZones.ZONES` + `POKE.MegaRaid.BOSSES`（64 Boss + `burst` + `eliteKnobs`）、332 对战塔敌池、`POKE.FORMS.single(id)` 与 `POKE.CONFIG.TEAM_APART`
  - 甚至可直接调用 `POKE.Underground.simulate(team, theme, startFloor)` 进行原版实机蒙特卡洛验算（记得初始化 `G.load()` 并把 `G.S.dex[id] = { caught: 1, shiny: 1 }` 以开启 100% 异色图鉴 `+20%`）。
- 注意过滤掉无需入库的 27 个未知图腾字母形态（`20101–20127`）及特殊活动皮卡丘（`90025 / 90225`）。

### B. 高清读取新版长图攻略
长图直接整图读取会被压缩导致文字模糊，必须先用 Windows PowerShell `System.Drawing` 按高度每 **1000px** 切成高清分段图存到临时目录（如对话 `scratch/`），再逐段 `read_file` 提取精确数据；完成后将规范命名的原图放入 `assets/`，同步更新 `js/data-guides.js`、`js/app.js` 的 `LIGHTBOX_MAP` 及对应页面渲染器。

### C. 清理与全量校验
1. 删除根目录临时源码与散落原图，删除 `assets/` 中被替代的旧图。
2. 同步更新 [index.html](index.html) 中 `css/styles.css?v=...` 与 `js/*.js?v=...` 的版本号参数（防浏览器/CDN 缓存旧脚本）。
3. 运行全量离线校验：
   ```powershell
   node C:\Users\41670\.gemini\antigravity\scratch\pokecatch-guide-zh\scripts\verify.js
   ```
   确认语法、全部 DOM ID、灯箱键、全部宝可梦 ID、无孤立图片、评分引擎计算全部通过。
4. 提交并推送到 GitHub `main` 分支，`.github/workflows/deploy.yml` 会自动执行校验并发布至 GitHub Pages。

---

## 5. 环境注意事项（Windows）
- 终端为 **Windows PowerShell 5.1**：不要使用 `&&` / `||` 连接命令（改用 `;`）；复杂 Node 脚本请写成临时 `.js` 文件再执行，避免引号转义报错。
- 沙箱中 `python` 不可用：数据处理统一用 `node`，图片裁剪切片统一用 PowerShell `System.Drawing`。
- 若需从 `C:\Users\41670\Downloads` 复制文件，沙箱内会 `Access is denied`，仅对纯 `Copy-Item` 命令申请 `BypassSandbox: true`，其余切片与脚本全部在沙箱内执行。
- **GitHub 推送说明**：推送需 `BypassSandbox: true`，推荐使用 `git -c http.sslBackend=openssl -c http.version=HTTP/1.1 push`（避开 Windows Schannel 握手异常）。用户日常使用 TUN + 规则模式，若推送时出现 `TLS connect error: unexpected eof while reading`，提示用户临时切到代理全局模式后再推即可；推送至 `main` 后 GitHub Actions 会自动跑 `verify.js` 并在 ~30 秒内发布至 `https://ze7tz.github.io/pokecatch-guide-zh/`。
