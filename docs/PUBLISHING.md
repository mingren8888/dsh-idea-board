# 发布到 GitHub、npm 与 DSH 社区插件市场

> 最后更新：2026-12-29（v0.5.3 已发布）。**版本号以 `package.json` 为准**；每次发版先同步 [README](../README.md)、[CHANGELOG](../CHANGELOG.md) 与本文件中的版本示例。
> 路线图：更新文档与版本号 → push GitHub / tag → 发布 npm → 在干净环境验证 → 按需更新市场条目。

## 发布前核对（仓库根目录）

- [ ] `package.json` 的 `version`、README 顶部的 **vX.Y.Z**、CHANGELOG 顶部一节三者一致。
- [ ] `npm test` 全部通过（**v0.5.3 为 36 个测试**），并对 `index.js`、`client.js`、`lib/*.js` 逐个执行 `node --check` 通过。
- [ ] `npm pack --dry-run` 检查包内容：**v0.5.3 为 23 个文件**，包含 `index.js`、`client.js`、`lib`、`cordis.patch.yml`、`locale`、`docs`、`assets`、`README.md`、`CHANGELOG.md`、`LICENSE`（约 4.3 MB 打包体积）。
- [ ] `git status` 干净，`git diff --check` 无输出；确认没有临时探针、日志或 `.pack-dry-run.json` 之类的未提交文件。
- [ ] 已写 CHANGELOG、README 的新功能和已知边界；若数据格式有变，先确认旧 `board.json` 的兼容路径与测试覆盖。

## 1. GitHub

```powershell
cd I:\3-DSH\0-dsh-idea-board
npm test
git status --short
git add -A
git commit -m "release: dsh-idea-board 0.5.3"
git tag v0.5.3
git push origin main
git push origin v0.5.3
```

- 仓库是 <https://github.com/mingren8888/dsh-idea-board>（Public），已带 `dsh-plugin` topic。
- 可在 GitHub 的 Releases 页面为 `vX.Y.Z` 建一个 Release，正文直接引用该版本 CHANGELOG 一节（可选，但方便订阅版本）。
- 访问 GitHub 失败时本机曾用代理 `http://127.0.0.1:7897`（`$env:HTTPS_PROXY`）。不要把 token 贴进聊天或写进仓库。

## 2. npm

发布前先确认 npm 登录有效（运行 `npm whoami`）。若返回 `E401 Unauthorized`，请在交互终端重新登录，不要把 token 贴进对话：

```powershell
npm login
npm whoami
npm publish --access public
```

- `prepublishOnly` 会先跑 `npm test`。
- 包名 `dsh-idea-board` 已存在。**2026-12-29 已发布 0.5.3：`dist-tags.latest` 为 0.5.3，23 个文件的 tarball 可下载（sha1 `7a87a79468b8496a4342f69bcd082e5a27361a7e`）**。遇到 401 先确认 `npm whoami`；遇到 403/授权问题不要反复重试。
- 发布成功不等于立刻可读：本次从终端输出 `+ dsh-idea-board@0.5.3` 到 `dist-tags.latest` 变为 0.5.3 约等了 10 分钟，再到 tarball 返回 HTTP 200 又过了约 3 分钟；期间 `npm view` 仍显示 0.4.2、tarball 返回 404 是正常的传播延迟。可先查 `https://registry.npmjs.org/dsh-idea-board/-/dsh-idea-board-0.5.3.tgz` 是否 200，再用 `npm pack dsh-idea-board@0.5.3` 下载核对，**不要急着重复 publish**。
- 发布后确认版本与 tarball 真的可用：

  ```powershell
  npm view dsh-idea-board version dist-tags.latest dist.tarball repository.url
  ```

  `version` 与 `dist-tags.latest` 都应为刚发布的版本，`dist.tarball` 可下载。刚发布 24 小时内，不带版本的安装可能被 pnpm 跳过，尝鲜请明确写 `dsh-idea-board@0.5.3`。
- 可选：`npm pack` 生成 `dsh-idea-board-0.5.3.tgz` 上传到 GitHub Release 附件。

## 3. 从干净环境安装验证

本机 `desktop` profile 指向本地仓库（开发 link），不能代替发布物验证。在另一个干净 profile 或机器上：

```powershell
dsh plugin --profile web add dsh-idea-board@0.5.3
```

安装后重启 DSH，确认标题栏灯泡 **灵感**、右侧 **灵感待办** 面板、本项目和全局视图可用；再验证「聊一聊」和选区「记到灵感 / 记到原灵感」（需要 DSH 侧边对话插件）。确认 npm 页面、GitHub 仓库与文档互链正常。

## 4. DSH 社区插件市场

数据源：<https://github.com/awesome-dsh-plugin/awesome-dsh-plugin>。条目草稿在 [docs/marketplace/mingren8888__dsh-idea-board.yml](marketplace/mingren8888__dsh-idea-board.yml)，首次提交 PR 的正文快照在 [docs/marketplace/PR-BODY.md](marketplace/PR-BODY.md)。

- 市场 PR **只新增一个文件**：`data/plugins/mingren8888__dsh-idea-board.yml`。不要手改生成的 README 或 `data/screenshots.json`。
- `name` 写 `mingren8888/dsh-idea-board`，`url` 指向仓库首页，`category: ui`，描述以句号结尾，`icon` 用 GitHub 托管位图（`assets/icon-512.png` 的 raw URL），不写 `npm` 或 `screenshots` 字段。
- 新版本通常无需改市场条目；只有描述、图标或分类要改时再向上游提更新 PR。
- 截图由 [screenshots.json](../screenshots.json) 声明（v0.5.3 共 5 张，位于 `assets/screenshots/`），市场夜间构建读取仓库中的图片。替换预览图后 push 即可。

## 结束前 60 秒核对

- [ ] GitHub main 与新的 `vX.Y.Z` tag 一致，Release 可访问。
- [ ] `npm view dsh-idea-board version` 与 `dist-tags.latest` 等于新版本，tarball 可下载。
- [ ] 干净 profile 安装成功并打开过面板；新增能力有测试或人工验收记录。
- [ ] README、CHANGELOG、`docs/DESIGN.md` 的版本号 / 测试数 / 已知边界与实际一致；无敏感 token 或临时文件入库。
