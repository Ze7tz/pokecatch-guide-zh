# PokéCatch 简体中文全攻略整合站

攻略、图鉴和配队工具共 14 个板块，收录 880 个形态、430 条招式译名和 16 份攻略原图。

[打开 GitHub Pages](https://ze7tz.github.io/pokecatch-guide-zh/) · [查看版本依据和维护记录](HANDOFF.md)

下载仓库 ZIP 并解压，直接打开 `index.html` 即可使用。评分、配队和查表在浏览器本地运行。精灵图默认尝试联网加载，离线时以属性徽标代替。首次进入板块时才生成相应列表和表格。

## 版本与功能

| 板块 | 核对版本 | 使用范围 |
| --- | --- | --- |
| 宝石评分、稀有与罕见 | v0.6.41 | 5 档宝石、71 个精英配置、332 个塔对手。可切换精英 V 与异色、塔层、闪光模式和个人权重。评分是模型估计。 |
| 地区开荒、电脑、每日活动 | v0.6.41 | 6 地区 102 章。普通与异色个体分别录入，保留等级、口味和禁招。支持糖果工厂和方块首领配队。 |
| 地下探险 | v0.6.41 | 12 主题满阶和零阶榜、4 个派遣位、终局 10 队和 6 档起始层。静态榜与个人电脑配队的条件不同。 |
| 传说、Boss、超级进化 | v0.6.41 | 阿尔宙斯两阶段与 816 种属性组合、周二 8 只传说超级团战。普通超级石和常规团战资料仍标注各自的历史版本。 |
| 树果与培育屋 | v0.6.41 | 获取路线、辅助、许愿、孵蛋概率与异色百变怪。蛋闪试算对应本体本地分支。 |
| 属性表、打击面、全图鉴 | v0.6.41 | 18 × 18 属性矩阵、4 种打击面统计口径、形态编号与等级招式筛选。 |
| 挂机刷取、升阶与口味 | v0.6.401 | 77 条循环、1,386 组在线与离线样本、库存和口味试算。 |

### 基格尔德细胞

在“传说/Boss → 基格尔德细胞”填写实测胜场、用时和已有数量。v0.6.41 要求同时持有哲尔尼亚斯和伊裴尔塔尔，卡洛斯剧情野战每个有效胜场掉落概率为 5%，上限 100 个。群战按整场胜利计一次。每小时 600 场对应平均 30 个，实际速度取决于队伍和路线。六条旧路线及原图保留 v0.6.22 的测算条件。

### 本地存档

- 电脑和已保存的设置保存在当前浏览器的 `localStorage` 中。更换浏览器、站点地址或清理站点数据前，请分别导出电脑和评分器配置。网页存档与游戏存档分开。
- 导入非空电脑前会保存一份可恢复的快照。手动编辑和清空不会更新这份快照。清空前请自行导出备份。
- 若提示写入和回滚都失败，请先在电脑页导出并复制保存当前数据，再刷新或继续编辑。请避免多个标签页同时修改同一存档。

## 自定义精灵图源（适合自建私服镜像）

默认精灵图按以下顺序自动加载与降级：

1. 自定义源（若配置）
2. `https://pokecatch-online.pages.dev/assets/pokemon/<id>.png`
3. `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/<baseId>.png`
4. 离线属性色徽标（绝无裂图）

如果你将本攻略镜像部署在自建 PokéCatch 服务器同域名下，可以复用自己服务器的精灵图资源（加快国内加载速度，且不怕原站变更）：

- **通过 URL 参数指定（一次生效并自动记住）**：
  - 同域名路径：`https://你的域名/guide/?sprites=/assets/pokemon`
  - 独立域名：`https://你的域名/guide/?sprites=https://游戏域名/assets/pokemon`
- **恢复默认精灵图源**：
  - 访问：`https://你的域名/guide/?sprites=reset`

---

## 朋友服务器镜像部署指南（免打包自动同步）

本站为纯静态 HTML/CSS/JS（零构建步骤、全相对路径），推荐以下任一方式部署：

### 方案 A：Linux 服务器 `git clone` + Nginx + 定时自动同步（国内小群最推荐）

1. 在服务器上拉取仓库：
   ```bash
   sudo mkdir -p /var/www
   sudo git clone https://github.com/Ze7tz/pokecatch-guide-zh.git /var/www/pokecatch-guide
   ```
2. 在 Nginx 站点配置中挂载子路径（例如 `https://你的游戏域名/guide/`）：
   ```nginx
   location /guide/ {
       alias /var/www/pokecatch-guide/;
       index index.html;
       try_files $uri $uri/ =404;

       # 禁止访问仓库维护文件与脚本
       location ~ ^/guide/(\.git|\.github|scripts/|HANDOFF\.md|README\.md) {
           deny all;
       }
   }
   ```
   重载 Nginx：
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```
   > 若希望群友直接复用你游戏服的精灵图，在游戏页面或群公告中把入口链接写成 `https://你的游戏域名/guide/?sprites=/assets/pokemon` 即可。

3. 配置 `crontab` 自动同步更新（每 30 分钟检查一次，无更新几乎零开销）：
   ```bash
   crontab -e
   ```
   加入一行：
   ```cron
   */30 * * * * cd /var/www/pokecatch-guide && git pull --ff-only >/dev/null 2>&1
   ```

### 方案 B：Nginx 反向代理到 GitHub Pages（零磁盘占用）

```nginx
location /guide/ {
    proxy_pass https://ze7tz.github.io/pokecatch-guide-zh/;
    proxy_ssl_server_name on;
    proxy_set_header Host ze7tz.github.io;
}
```

### 方案 C：Cloudflare Pages 自动部署

在 Cloudflare Dashboard → `Workers & Pages` → `Create` → 连接 GitHub 仓库 `Ze7tz/pokecatch-guide-zh`（无需填写 Build command，输出目录留空 `/`），每次仓库更新会自动同步发布。

---

## 日常维护与发布

建议使用 Node.js 24 和 Chrome。浏览器回归使用临时配置并拦截网页的外部 HTTP 请求。若 Chrome 不在默认位置，设置 `CHROME_PATH` 指向浏览器可执行文件。

```powershell
node scripts/verify.js
node scripts/verify-browser.js
git status --short
git diff --check
```

发布前核对 `js/`、`scripts/` 中的新增文件及工作流，检查 `git diff --cached --stat`，在干净检出中复跑两项测试。游戏源码、个人存档和模拟日志无需随站点发布。

针对 `main` 的拉取请求只执行校验。推送至 `main` 或手动触发工作流时，GitHub Actions 校验站点，并在临时 Chrome 中测试组装后的 `_site` 静态目录。两项校验均通过后才部署至 GitHub Pages。
