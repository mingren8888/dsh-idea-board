# 发布到 GitHub、npm 与 DSH 社区插件市场

这份清单给仓库维护者使用。发布于 2026-12-17 核对，依据是 DSH 社区插件目录 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 的贡献指南；提交前请再以仓库里的最新指南为准。

**一句话路线图：** 建公开 GitHub 仓库并 push → 发布 npm 包 → 安装验证 → 让仓库满 1 天并加上 `dsh-plugin` topic → 向 `awesome-dsh-plugin` 提一个只新增 YAML 文件的 PR。

社区市场条目**必须**有一个公开的 GitHub 仓库；npm 发布是可选的，但推荐：它会带来下载统计和更省事的安装体验。仓库里已经准备好了 `dsh.bundle` 清单、`screenshots.json` 和 npm 元数据。

> **账号名请先确认**：本仓库暂按 `https://github.com/mingren8888/dsh-idea-board` 预填，依据是本机 Git 配置 `MRLi <mingren8888@126.com>`。检查时 GitHub 用户 `mingren8888` 存在、该仓库和 npm 包名都还不存在。若这不是你的 GitHub 账号，请先全局替换 `mingren8888` 后再发布：`package.json` 的 `author`/`homepage`/`repository`/`bugs`，`docs/marketplace/` 下的两个文件，以及条目文件名。

## 已经准备好

- [x] 版本 `dsh-idea-board@0.3.0`，`package.json` 含 `dsh.bundle`（`cordis.patch.yml`）和 `dsh.client`。
- [x] `npm test`：13 个测试通过；`node --check` 通过。
- [x] MIT [LICENSE](../LICENSE)、[README](../README.md)、[CHANGELOG](../CHANGELOG.md)。
- [x] 4 张 1800×1125 的界面预览图位于 [assets/screenshots](../assets/screenshots)，根目录 [screenshots.json](../screenshots.json) 已按市场规范声明。
- [x] 512×512 的 GitHub 托管位图目标 [assets/icon-512.png](../assets/icon-512.png) 已就位（YAML 里使用它的 `raw.githubusercontent.com` 地址；源矢量 `icon.svg` 不上架）。
- [x] 本地 bundle 已用新包名安装进 DSH `desktop` profile，旧名字的本地链接已清理。
- [x] 市场条目草稿：[docs/marketplace/mingren8888__dsh-idea-board.yml](marketplace/mingren8888__dsh-idea-board.yml)。
- [x] PR 描述草稿：[docs/marketplace/PR-BODY.md](marketplace/PR-BODY.md)。

> 截图是使用插件真实客户端组件、在示例数据下渲染的预览；外层标题、背景和标注是展示排版，不是 DSH 桌面窗口的完整截屏。README 已如实说明。市场会在仓库公开后读取 `screenshots.json`，把图片展示在你的插件详情页。

## 1. 公开 GitHub 仓库

`gh` CLI 未安装，下面用网页 + Git 即可：

1. 打开 <https://github.com/new>，Owner 选 `mingren8888`，仓库名填 `dsh-idea-board`，选择 **Public**。**不要**勾选 Add a README / .gitignore / license（本地已有，避免首次 push 冲突）。
2. 在本目录初始化并推送（在 PowerShell 中执行）：

   ```powershell
   cd I:\3-DSH\0-dsh-idea-board
   npm test
   git init -b main
   git add .
   git status --short
   git commit -m "release: dsh-idea-board 0.3.0"
   git tag -a v0.3.0 -m "dsh-idea-board 0.3.0"
   git remote add origin https://github.com/mingren8888/dsh-idea-board.git
   git push -u origin main
   git push origin v0.3.0
   ```

   首次 push 时 Git Credential Manager 会弹出浏览器登录 GitHub；令牌和密码不要发到聊天里。
3. 打开仓库的 About 设置，添加 topics：`dsh-plugin`（**市场自动检查要求**）、`deepseek-harness`、`todo`、`productivity`、`idea`；Description 可直接用 package 里的英文一句话。
4. 浏览器打开仓库首页，确认 README 的图片能加载。再点击 GitHub 自带的 **Create a release** 选择标签 `v0.3.0` 发布（可选，但便于用户跟踪版本）。
5. 把仓库 **Star** 一下不必要，但请确认仓库是 Public；**社区目录要求仓库创建至少满 24 小时**，所以刚推送完先做下一步的 npm 发布和验证，满一天后再提市场 PR。

## 2. 发布 npm 包

本机 `npm whoami` 当前未登录（`ENEEDAUTH`），也没有 `NPM_TOKEN` 等环境变量。请先在终端交互登录，不要把 token 贴进对话：

```powershell
npm login
npm whoami
npm publish --access public
```

- `prepublishOnly` 会自动先跑 `npm test`。建议发布前再跑 `npm pack --dry-run` 看包内容（约 3.4 MB，21 个文件）。
- 包名 `dsh-idea-board` 在 2026-12-17 检查时未被占用。若发布时提示名称冲突，需要换一个包名，并同步修改 `package.json`、README、市场 YAML 的 `name`/`url` 与文件名。
- **新包发布后不要只看 `npm publish` 的成功提示。** 官方指南记录过新包先出现 `0.0.0-stage` 占位或 tarball 延迟的情况。确认下面结果：

  ```powershell
  npm view dsh-idea-board version dist-tags.latest dist.tarball repository.url
  Invoke-WebRequest -Method Head (npm view dsh-idea-board dist.tarball)
  ```

  `version` 与 `dist-tags.latest` 都必须等于 `0.3.0`，tarball 能下载；若国内镜像还是 `0.0.0-stage` 或校验失败，可以让镜像同步后稍等重试。
- 发布后的 `repository` 字段指向本条目 URL，市场会**自动**从 registry 关联 npm 和下载量。**不要**在市场 YAML 里写 `npm:` 字段，CI 会拒绝。
- 刚发布 24 小时内的版本，`dsh plugin add dsh-idea-board` 可能被 pnpm 自动跳过而装旧版；尝鲜请明确写 `@0.3.0`。
- 可选：执行 `npm pack` 生成 `dsh-idea-board-0.3.0.tgz` 并上传到 GitHub Release 附件；市场条目无需填写 `tarball`（我们走 npm），这个附件只是方便手动下载。

## 3. 从干净环境安装验证

当前本机 `desktop` profile 装的是本地 link，不是 npm 发布物；不要拿它代替发布验证。在另一个干净 profile 或另一台机器上：

```powershell
dsh plugin --profile web add dsh-idea-board@0.3.0
```

安装后重启 DSH，确认标题栏灯泡 **灵感**、右侧面板与 4 个项目选择/快捷记录/复制功能。等版本发布满 24 小时后，再用不带版本号的命令确认 `latest` 能解析。确认 npm 页面与 GitHub 仓库互链正常。

## 4. 提交 DSH 社区插件市场

数据源仓库：<https://github.com/awesome-dsh-plugin/awesome-dsh-plugin>。中文贡献说明见其主目录的贡献指南。

### 硬性规则

- PR **只新增一个文件**：`data/plugins/<owner>__<repo>.yml`。我们的是 `data/plugins/mingren8888__dsh-idea-board.yml`。不要手工改生成的 README，也不要改 `data/screenshots.json`（截图从我们仓库自己的 `screenshots.json` 读）。
- 新条目的 `name` 要写成 `owner/repo`，即 `mingren8888/dsh-idea-board`；`url` 指向仓库首页。
- `category` 选 `ui`（DSH 界面增强）；`description.en` 必填、单行、以句号结尾；`description.zh` 可选但已提供。描述不要夸张。
- `icon` 必须是 GitHub 托管的位图（png/jpg/jpeg/webp），我们填 `raw.githubusercontent.com/.../main/assets/icon-512.png`。不要写注释。
- 仓库须公开、真实可用代码、满 1 天，带 `dsh-plugin` topic；条目最多 3 条/PR（我们 1 条）。
- **本地草稿要和官方 schema 一致**：`url`、`name`、`category`、`description.en/zh`、可选 `icon`；没有 `npm` 或 `screenshots` 字段。草稿文件已按此写好。

### 网页提交（最省事）

1. 登录 GitHub，打开 <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin>，点 **Fork**。
2. 在你的 fork 中进入 `data/plugins/`，点 **Add file → Create new file**，文件名填 `mingren8888__dsh-idea-board.yml`。
3. 把本仓库 [docs/marketplace/mingren8888__dsh-idea-board.yml](marketplace/mingren8888__dsh-idea-board.yml) 的全部内容粘进去，提交到新分支（例如 `add-dsh-idea-board`）。
4. 点 **Compare & pull request**，目标分支为上游 `main`。PR 标题参考 `Add plugin: dsh-idea-board`，正文复制 [docs/marketplace/PR-BODY.md](marketplace/PR-BODY.md)，按实际确认情况勾选。
5. 等待 CI（提交门槛）与维护者 review。被要求修改就在同一分支继续 push，不需要另提 PR。若出现 `held: author`，推修复后留一条说明即可；标签只会在维护者复审后摘掉。

### 可选的本地复核

如果想把条目文件放进上游仓库目录跑校验：

```powershell
git clone https://github.com/<你的 GitHub 账号>/awesome-dsh-plugin.git
cd awesome-dsh-plugin
git checkout -b add-dsh-idea-board
New-Item -ItemType Directory -Force data/plugins | Out-Null
Copy-Item I:\3-DSH\0-dsh-idea-board\docs\marketplace\mingren8888__dsh-idea-board.yml data\plugins\
npm ci
node scripts/generate-readme.mjs
git status --short
```

上游说明：`node scripts/generate-readme.mjs` 会跑与 CI 相同的条目校验并生成 README。只把新增的 `data/plugins/mingren8888__dsh-idea-board.yml` 提交到 PR；生成器若顺带改了 README，通常不要手工提交或随 PR 带入（维护者在主分支自动生成）。

### 合并之后

- 网站会在合并后自动重建；截图由商店在下一次夜间构建读取我们自己仓库的 `screenshots.json`，之后改截图只需 push 自己的仓库。
- 市场会根据 `package.json.repository` 自动关联 npm 下载量，无需额外字段。
- 后续发新版：改 `package.json` 版本与 CHANGELOG → push GitHub → `npm publish`。市场条目无需变更；若描述、图标或分类要改，再向上游提更新 PR（只改自己的条目）。npm 新版本同样要等 24 小时后才会被不带版本号的安装自动选中。
- 若来源信息变化（换 GitHub 用户名、仓库迁移、换包名），要同步更新 package metadata、本仓库截图/文档与市场 YAML 的 `name`/`url`/`icon`，否则 CI 可能红叉或关联断开。

## 提交前 60 秒核对

- [ ] Public GitHub 仓库可访问、README 图片显示正常、`dsh-plugin` topic 已加、创建已满 24 小时。
- [ ] `npm view dsh-idea-board version`、`dist-tags.latest` 均为 `0.3.0`，`dist.tarball` 能下载，`repository.url` 指向公开仓库。
- [ ] 在干净 DSH profile 用 `dsh plugin --profile web add dsh-idea-board@0.3.0` 装过并实际打开过面板。
- [ ] `icon` 与 `screenshots.json` 的 4 个 raw URL 都能打开；YAML 字段符合上游最新指南。
- [ ] 上游 PR 只新增一个 `data/plugins/mingren8888__dsh-idea-board.yml`，正文如实填写。
