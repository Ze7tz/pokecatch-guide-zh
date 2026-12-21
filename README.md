# PokéCatch 简体中文全攻略整合站

> 当前同步版本：**v0.6.292** · **实机引擎评分与联防派遣 v2** · **880 形态**（1–6 世代 + 50 超级进化 + 妖精石板阿尔宙斯）· **426 招式** · **16 份攻略与高清原图**

- **在线访问（GitHub Pages）**：https://ze7tz.github.io/pokecatch-guide-zh/
- **离线使用**：点击仓库右上角 `Code → Download ZIP` 解压后，直接双击 `index.html` 即可 100% 离线使用（无需安装任何环境）。

---

## 功能特性

- **💎 实机引擎宝石梯队评分器 v2**：基于 v0.6.292 开源本体源码重构（线性 HP 公式 + 64 只真实终局 Boss 乘法输出×生存模型 + 332 只对战塔跨层战损模型 + 地下 6 大区真实野怪与 2× 神奥守卫池），覆盖 5 档宝石与 6 地区异色图鉴动态加成。
- **💻 宝可梦电脑 & 地下 3 人小队协同派遣 v2**：普通 / 异色独立 Rank 养成；复现源码强制 `autoSwitch` 自动换人联防模型与 `TEAM_APART` / `single` / 单超级硬规则，支持一键排除 4 队、单队排除、逐步撤销，并内置实机蒙特卡洛模拟器实时估算每队预期推进层数。
- **📚 16 份结构化简体中文攻略 + 高清原图灯箱**：新增「地下通道挖矿一图流（终局 10 队）」，涵盖传说梯队、超级进化、超级石全渠道保底、周二异色传说超级团战、地下探险与起始层数、挂机刷取、升阶吃糖策略、树果与口味方块、基格尔德细胞等。
- **🛡️ 属性攻防表 & 🎯 打击面计算器 & 📖 880 形态全图鉴**。
- **🎨 5 套主题色切换**（白昼 / 护眼绿 / 暖纸 / 晴空蓝 / 暗夜），所有配置保存在浏览器 `localStorage` 中。

---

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

更新数据或攻略后，先在本地执行全量校验，再推送至 `main` 分支：

```powershell
node scripts/verify.js
git add .
git commit -m "同步游戏 v0.6.xx 更新"
git push
```

推送后，GitHub Actions（`.github/workflows/deploy.yml`）会自动运行 `node scripts/verify.js`，校验通过即自动发布到 GitHub Pages。
