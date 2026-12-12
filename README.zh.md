# dsh-session-inbox

[English](README.md) · [Tiếng Việt](README.vi.md) · **中文**

DeepSeek Harness（DSH）的收件箱页面：把所有项目的所有会话放在同一页，按它需要你做什么排序——等你回复、运行中、已完成未读、已查看。

![收件箱演示：列表、按首字母查找项目、项目、表格、看板和全文搜索](docs/inbox-demo.gif)

演示以真实速度播放 `demo/showcase.html`，数据均为虚构（10 个项目，46 个会话）。[MP4 版本](docs/inbox-demo.mp4)。

## 为什么

DSH 侧边栏按项目列出会话，能回答"那个会话在哪"，却回答不了"什么在等我"。一个卡在审批上的运行、另一个项目里还在跑的运行、你忙别的时候刚完成的运行，在你逐个展开分组之前看起来都一样。收件箱把同样的会话按需要的操作重新分组。

## 功能

- **四个状态卡片**：需要你 · 运行中 · 已完成未读 · 已查看。点击任一卡片即可筛选所有视图。最后一轮失败的运行计入*需要你*，并标红 `失败`。
- **四种视图**，按 `1`–`4` 切换：
  - **列表**：按状态分组；每行有项目头像、带颜色的项目标签、agent 的最新回复、状态标签和时间。
  - **项目**：每个项目一张卡片，显示"2 等待 · 1 运行 · 3 新"和最紧急的会话；事情最多的项目排在前面。
  - **表格**：状态、项目、标题及最新回复、模型、最后更新时间。
  - **看板**：每个状态一列；卡片显示项目、标题、回复、状态和模型。
- **查找项目**：按 `P`，输入名称或首字母。`nw` 找到 `northwind-api`，`bs` 找到 `billing-service`；越南语不区分声调，`san pham` 也能找到 `📦 Sản phẩm`。`Enter` 选中最佳匹配。快速切换使用同样的匹配方式。
- **折叠与展开**：点击分组标题、项目卡片或看板列即可折叠；按 `C` 或点击**全部折叠**会折叠当前视图的所有分组。浏览器会记住你的选择。
- **手机**：状态卡片排成一行，每个会话一行、状态显示为图标，表格可横向滚动，看板各列纵向排列。
- **全文搜索**：按 `/` 按标题、项目或 agent 最新回复筛选。
- **键盘**：`J`/`K` 选择，`Enter` 打开，`E` 归档，`C` 折叠，`Esc` 关闭；桌面版 `⌘I`（Web 版 `⌘⌥I`）打开或关闭页面。
- **详情面板**（`J`/`K`）：最后一次请求、agent 最后回复（Markdown 渲染）、待审批工具调用的 `批准` / `拒绝`，以及**继续**输入框，无需打开会话即可发送后续指令。
- **+ 新任务**：输入提示、选择项目和 agent 预设，打开一个已填好提示的新会话。
- **快速切换**（`⌘K` / `Ctrl+K`，或侧边栏底部按钮）：跳转到任意会话，项目标签可缩小范围。在手机上占满全屏。
- 颜色取自 DSH 主题，浅色、深色和自定义主题都能适配。界面文字支持英文、越南语和中文，跟随应用语言。

子 agent 会话和从未输入过的空会话不会出现在收件箱：前者属于父会话，后者没有新内容。

## 安装

需要支持 profile bundle 的 DeepSeek Harness（已在 `0.2.1` 上测试）。

```sh
git clone https://github.com/diginno-net/dsh-session-inbox.git
cd dsh-session-inbox
npm install
npm run build
dsh plugin --profile desktop add link:$(pwd)
```

包内自带 `cordis.patch.yml`，用于插入 `session-inbox` 条目；`plugin add` 也会把包加入 profile 的 bundle 列表。重新加载窗口（`⌘R`）即可看到页面。下文的 Host 路由在安装后或修改 `src/host.js` 后需要重启应用（完全退出再打开）；在此之前页面只显示标题和状态。

卸载：

```sh
dsh plugin --profile desktop remove dsh-session-inbox
```

## 工作原理

页面读取应用已发布的标准客户端 hook：`useSessions`、`useSessionStatus` 和 `useWorkspaces`。agent 最新回复、失败标记、步骤、agent 预设和模型不在这些 hook 里，因此 Host 端提供一个只读路由：

```
GET /api/session-inbox.details?id=<session>&v=<updatedAt>[&id=…&v=…]   →  { items: { <id>: details }, ready }
```

它折叠每个会话日志（`src/inbox/details.js` 中的 `foldDetails`），按浏览器传来的 `updatedAt` 缓存结果，同时最多读取 4 个日志，每次请求最多返回 60 个会话。路由位于应用自身的身份验证之后。运行中的会话最多每 2.5 秒重读一次，其他会话只在 `updatedAt` 变化时重读。

说明：

- "运行中 3 分钟"的计时从页面看到运行开始时算起。DSH 只记录最后一次变化，不记录当前运行的开始时间，所以页面打开前就已开始的运行只显示 `运行中`，不显示时长。
- 运行中的会话不能归档；该行会直接显示拒绝原因，不会假装已移动。
- 较长的分组折叠在**显示更多**后面，一年的会话不会一次渲染几百行。

## 开发

```sh
npm run build   # esbuild → lib/client.js 和 lib/host.js
npm test        # node --test：分组规则、项目查找、Host 日志折叠、已构建页面的浅渲染
```

- `src/inbox/model.js`：以纯函数实现的分组和搜索规则。
- `src/inbox/details.js`：Host 路由背后的会话日志折叠。
- `src/client.jsx`：页面、快速切换和插槽注册。
- `demo/showcase.html`：用虚构数据离线运行页面。在包含本仓库的目录启动服务（`cd .. && python3 -m http.server 8766`），然后打开 `http://127.0.0.1:8766/dsh-session-inbox/demo/showcase.html`。`demo/record-gif.mjs` 由此录制 README 演示。
- `demo/mockup.html`：早期侧边栏模式的独立原型；单个文件，可直接用 `file://` 打开。

本仓库中所有图片和视频均使用虚构数据，不包含任何真实会话、路径或客户名称。

## 许可证

MIT
