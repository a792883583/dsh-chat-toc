# Changelog

All notable changes to `dsh-chat-toc` will be documented in this file.

## [0.5.7] - 2026-12-30

### Changed

- **适配 DSH 0.4**：`peerDependencies` 上界由 `<0.4.0` 放宽为 `<0.5.0`（package-lock 同步），三语 README 支持范围/已验证版本更新为 `0.4.0-rc.1`；实现未改动。
- 隔离 DSH `0.4.0-rc.1` 实测：client bundle 正常加载并注入 `dsh-chat-toc-native` 样式，页面无未捕获异常；纯前端 DOM/contextMenus 契约沿用，继续兼容 0.1.5-rc.2 ～ 0.3.x。

## [0.5.6] - 2026-12-18

### Changed

- **三语 README「环境要求」更新到 DSH 0.3.0-rc.4**：移除「0.2.0-rc.1 当前最新」「peerDependencies <0.3.0」等过时表述，写明支持范围 `>=0.1.5-rc.2 <0.4.0`、已在 0.3.0-rc.4（WorkBench 内置版）实测；补充 0.3 的 contextMenus「更多操作」菜单、TurnRail 左侧布局与多 `*_frame`、仅对话页生效、热重载单实例等适配说明，并保留仍在使用的 DOM 契约（`data-chat-*`、aria-label 轮次号、`*_bubble` / `*_preview*`）。
- `peerDependencies` 放宽为 `>=0.1.5-rc.2 <0.4.0`（package.json 与 package-lock 同步），避免在 DSH 0.3 上被 peer 范围拦截。
## [0.5.5] - 2026-12-18

### Added

- **DSH 0.3+ 原生「更多操作」菜单集成**：通过可选 `ctx.inject(['contextMenus'])` 向官方 `sessionHeader` 菜单注册 4 个动作——搜索对话内容… / 仅高亮已收藏轮次 / 仅高亮代码或工具轮次 / 复制对话大纲为 Markdown；菜单实时显示过滤是否已开启。旧版 DSH 没有该服务时自动回退原来的内联工具栏。
- 新增按需搜索条（顶部居中、自动聚焦、Esc 关闭），Enter 仍触发官方「加载更早」深度回溯；三语菜单与搜索文案。
- 仅代码 / 工具过滤改为真实的轮次内容检测（`tool-call` 行、`pre`/`code` 代码块），不再用 `searchQuery='```'` 占位。
- 测试 27 → 31：新增原生菜单注册/状态切换/释放、旧版仅槽位注入的回退路径、`cardPlacementForRail` 左右轨位置回归测试。

### Fixed

- **插件页 / 连接器页顶栏不再出现操作胶囊**：只在真正的对话页注入；有原生菜单时彻底不建胶囊，旧版胶囊也增加对话页判定。
- **DSH 0.3.0-rc.4 TurnRail 移到左侧后的预览卡错位**：按轨道中心所在视口半区决定卡片位置（左轨放在右侧 `rail.right + 10`，旧右轨放在左侧 `innerWidth - rail.left + 12`），提取为纯函数 `cardPlacementForRail` 并加测试。
- `updateRailMarks` 改为从刻度按钮向上找真正的轨道 `frame`，不再被新版多个 `*_frame` 布局容器干扰。
- **热重载出现两张内容重复的预览卡**：`window.__dshChatTocDispose` 单实例接管，新实例释放旧实例；每次刷新清理不属于当前实例的孤立预览卡；旧实例的胶囊/搜索条/菜单注册同步清理。

## [0.5.4] - 2026-12-16

### Added

- 新增 27 个测试（Node 内置 test runner）：`tests/logic.test.mjs`、`toc-model.test.mjs`、`i18n.test.mjs`、`build-smoke.test.mjs`（纯函数、三语词典、目录模型、bundle 装载与最小 fake DOM 的 apply 生命周期）。`npm test` 一键构建 + 运行。
- `src/client/logic.ts`：把 aria-label 轮次解析、会话日志 → 轮次、预览合并、Markdown 大纲、TOC 过滤等纯函数抽出（行为不变），供测试直接 import 真实实现。
- 三语 README 新增「开发与测试」章节；新增 `.github/workflows/test.yml`（Node 22：npm ci → typecheck → npm test）。

## [0.5.3] - 2026-11-23

### Added

- **流式预览**：DSH 0.2 的助手增量只走 `remote.session.follow` 的 `assistant-stream` 帧，
  不写会话日志。插件现在单独维持一条带 `assistantStream: true` 的 follow 连接，
  按 `attemptId → turn` 聚合 `text-delta`，悬停该轮次时预览卡实时补上正在生成的回答；
  日志落库后自动以正式回复为准，放弃的 attempt 会清掉临时文本。

## [0.5.2] - 2026-11-21

### Fixed

- **DSH 0.2 兼容性**：0.2 移除了 `sessions.selection`，原逻辑取不到当前会话 id，
  导致会话日志回填失效、预览卡只能依赖 DOM/官方预览。现在通过会话作用域插槽
  `conversation.input.dock` 的零尺寸探针读取标准 props `sessionId`，并保留列表首项兜底。
- 收藏/书签的 session key 也改用上面的当前会话 id，不再因 0.2 路由不带 session 而全部落到 `default-session`。
- 移除 0.2 已不存在的 `@deepseek-ai/dsh-client-runtime` 注入与 peer 声明，devDependencies 升到 0.2.2-rc.5。

## [0.5.1] - 2026-09-29

### Fixed

- **部分预览卡片只有提问、没有 AI 回复**。该问题有**三层原因**，本版逐层修复：
  1. **数据源短路（主因）**：`showFromData` 只要 `prompt` 非空就返回 `true` 并 `return`，
     而**提问先落库、回答要等该轮结束才写入日志**，于是「日志有提问、DOM 已有回答」时
     回答永远取不到。现改为**三源合并**，每个字段独立取第一个非空值：
     提问 = 会话日志 → DOM 气泡 → 官方预览卡；回答 = 会话日志 → DOM 正文 → 官方预览卡
  2. **同 key 卡片不更新内容**：`showCard` 在 key 相同时只挪位置就 `return`，导致卡片
     以「仅有提问」创建后回答永远补不上。现在同 key 会同步刷新内容（缺回答则补上，
     回答消失则移除该行）
  3. **历史缓存永不刷新**：`historyCache` 首次填充后无 TTL，若首次回填发生在回答写入日志
     之前，该轮就永久只有提问（除非刷新页面）。新增 `refreshSnapshot()`：当目标轮次的
     `response` 为空时限频（3 秒）重拉快照，按 `seq` 去重合并后重建轮次表并回调

- **修正上一版引入的错误判据（会导致回答完全取不到）**：0.5.0 曾用
  `data-chat-flow-kind === 'text'` 筛选回答正文，但该属性的取值是**节点种类**
  （`assistant-step` / `tool-call` / `turn-process` / `user` …），**根本没有 `text`** ——
  `text` / `reasoning` 是 `assistant-step` **内部的内容块**类型。现改用**渲染类名**判定，
  与官方 `ChatView` 的 block 渲染分支一致：
  - `block.kind === "text"` → 渲染为 `MarkdownText`（类名含 `markdown`）← 回答正文
  - `block.kind === "reasoning"` → 渲染为 `ReasoningRow`（类名含 `thinkBody`）← 思考，跳过

## [0.5.0] - 2026-09-29

### ⚠️ 最低版本要求

本版**要求 DSH 宿主 ≥ `0.1.5-rc.2`**（`@deepseek-ai/dsh-client-runtime` / `dsh-client-locale`
及 `dsh-client-ui-chat` ≥ `0.1.5-rc.2`），`peerDependencies` 已同步收紧为
`>=0.1.5-rc.2 <0.3.0`。原因：本版依赖下列官方 DOM 契约，它们自 `0.1.5-rc.2` 起才齐备：

| 依赖 | 用途 |
| --- | --- |
| `data-chat-flow-kind` / `data-chat-turn` / `data-chat-anchor-key` | 轮次与行的权威判据 |
| `data-chat-flow-kind="text"` vs `"reasoning"` | 区分回答正文与思考过程 |
| 刻度按钮 `aria-label` 内的轮次号（`chat.turnNavigation.jump`） | 刻度 → 轮次映射 |
| `*_bubble` / `*_previewPrompt` / `*_previewResponse` | 提问文本与官方预览兜底 |

同时**兼容 `0.2.0-rc.1`**：官方在该版删除了 `markPosition` 类名并将刻度改为虚拟化渲染，
本版已改为以**刻度按钮自身**为锚点，新旧两代通用。

### Fixed

- **适配官方 `0.2.0-rc.1` 破坏性改版（悬停完全无反应）**：官方删除了 `markPosition` 类名
  （改为 `div.marks > button.mark`）并将刻度改为**虚拟化渲染**。此前依赖 `markPosition`
  的选择器在新版下恒为空，导致悬停刻度无任何反应。现以**刻度按钮自身**
  `button[class*="_mark"][aria-label]` 为锚点，新旧两代通用；并因虚拟化改为每次重新读取，
  绝不缓存刻度元素引用
- **预览卡高频误触发**：命中判定曾用裸子串 `[class*="mark"]` / `[class*="frame"]`，会误命中
  生态内的 `.markCatalogParentExpandable` / `.markDirty`（目录树）、`.marker` / `.yAWgPa_marker`
  （消息标记）等小写类名，鼠标划过正文即弹卡。现一律要求下划线前缀 `_mark` / `_frame`
- **最新消息被误报「尚未加载」**：轮次号曾用「刻度在容器中的顺序号」推算，但官方 turn 号
  **并不保证从 1 连续**（历史分页 / 会话压缩会产生空洞），序号错位即把最新一轮判成未加载。
  现以官方 `aria-label` 内的 `{turn}` 数字为唯一权威来源（该数字与界面语言无关）
- **收藏最后一个节点却高亮别的节点**：`updateRailMarks` 的收藏/搜索高亮曾用
  `candidates[i]`（刻度下标）取消息行，而**刻度数与用户消息行数并不一一对应**
  （一轮可能产生多个刻度），下标必然错位。现统一改用轮次号绑定
- **卡片抓到思考内容而非回答**：回复提取曾只判断「文本长度 > 15」，而官方把
  `reasoning`（思考）也渲染为独立行，于是抓到英文思考过程。现改用官方
  `data-chat-flow-kind` 精确筛选：只取 `text`（回答正文），跳过
  `reasoning` / `tool-call` / `tool-result` / `turn-process` 等过程内容
- **提问文本混入时间戳**：用户行（`*_userRow`）是 flex 纵向容器，除气泡外还含时间戳等旁支
  元素。现优先取官方气泡 `*_bubble` 内文本
- **卡片与工具条发灰 / 深色模式不协调**：预览卡曾用 `--dsw-alias-bg-overlay`（浅色为
  `#e9ecf2`，明显偏灰）并额外写死深色覆盖 `#1f2937`。现**完全对齐官方原生预览卡**：
  背景 `--dsw-alias-bg-layer-1`（浅色纯白）、阴影 `--dsw-elevation-panel`、
  圆角 `--dsw-radius-lg`、副文 `--dsw-alias-label-caption`；顶层工具条改用
  `--dsw-alias-bg-layer-2`。所有颜色一律走官方 token，不再硬编码，由主题自动适配
- **移除已失效的官方标识符依赖**：`[class*="UserStyleBubble"]`（新版是组件函数名而非类名，
  真实类名为 `Sixlwa_bubble`）与 `[class*="messageContent"]`（新版不存在）。
  改用官方稳定数据属性 `data-chat-flow-kind === 'user'`

## [0.4.11] - 2026-09-16

### Fixed
- **悬停轨道刻度时连续多个预览内容相同 + 点击刻度跳转后内容会变 + 部分轮次显示"未加载"**
  （同一根因链，彻底修复）：
  - **根因 1（内容重复/漂移）**：预览内容从**虚拟化 DOM** 抓取，未滚动到的轮次根本不在
    DOM 里；旧代码拿不到内容就按 y 坐标 / 序号去"猜"附近已加载的行，多个刻度命中同一行
    → 连续预览相同；滚动后同一刻度又算出不同的行 → 跳转后内容变。实测刻度的
    `getBoundingClientRect()` 恒为 `0`（绝对定位且尺寸为 0）、滚动发生在内部容器而非
    `window`，任何基于坐标的方案都必然失败。
  - **根因 2（"未加载"）**：中途曾改用官方刻度 `aria-label` 解析轮次号，但 **`aria-label`
    是本地化文案**（中文界面为「跳转到第 381 轮」、英文 "Jump to turn N"、西语/繁体/法语
    各不相同），界面语言一换正则即失效 → 所有刻度都显示"未加载"。
- **最终方案（语言无关 + 数据完整）**：
  - **轮次号**：取刻度在 marks 容器中的 **DOM 顺序号**（第 N 个刻度 = 第 N 轮）。
    实测刻度总数与会话日志最大 turn 号一致（381 ↔ 381），与界面语言完全无关。
  - **内容来源**：改用**官方会话日志** —— `remote.session.follow()` 首帧快照 +
    `page()` 向前翻页，解析 `turn/start` / `user/message` / `assistant/message` 事件，
    还原每一轮的提问与回复；未加载轮次按需后台回填，数据到位且鼠标仍停在原刻度时自动
    换成正确内容。
  - 新增依赖注入：`remote`、`remote.session`、`sessions`（读取会话 id 与历史）。
- 验证：真实 CDP 鼠标事件逐一悬停 5 个刻度，每个都显示各自独有的提问 + 回复，互不重复。

## [0.4.10] - 2026-09-12

### Docs
- **截图改用真实浏览器渲染**（Chrome headless，纯文档版本）：
  - 上一版 0.4.9 的图由 GDI+ 程序化绘制；本次改用 Chrome 加载插件**真实 CSS 与图标 SVG** 渲染，字体、间距、圆角、阴影与真实 UI 完全一致；
  - 图片内容仍为脱敏示例（通用分页问题），**不含任何真实对话或业务内容**；
  - 过滤示意图中未收藏刻度不透明度由实际的 `0.08` 提高到 `0.18`，仅为让静态图里轨道结构可辨。
- 记录一处排查经验：在 Windows 服务会话里**直接调用** `chrome`/`msedge` 并捕获 stdio 会静默无产出；改用 `Start-Process`（不接管 stdio）后即可正常渲染。
## [0.4.9] - 2026-09-12

### Docs
- **重新生成全部文档截图**（纯文档版本，无代码改动）：
  - `docs/toc-pop.png` 此前是一张**普通对话截图，根本没有拍到悬停卡片**，且包含真实聊天文本；现替换为按插件**真实 CSS 尺寸与配色**绘制的脱敏示意图（卡片标题/回复/操作栏 + 右上角四按钮工具条 + 右侧轨道）；
  - `docs/toc-bar.png` 此前仍是 0.4.3 时期的工具条位置（0.4.6 已把按钮移到模型选择器与 `···` 之间），现按当前 UI 重绘；
  - 三语 README 的图片缓存参数同步升级为 `?v=0.4.9`，确保 GitHub Camo 代理不再返回旧图。
- 说明：截图在无浏览器环境下由 GDI+ 程序化绘制（图标全部矢量绘制，未使用 emoji 字体），**不含任何真实对话或业务内容**。

## [0.4.8] - 2026-09-12

### Fixed
- **修复「官方预览卡与插件卡片同屏显示两张」的回归**：
  - 根因：0.4.7 为了不误伤右侧栏「文档预览」面板，把隐藏规则收窄成了
    `[class*="rail"] [class*="_preview"]` / `[data-slot*="rail"] ...`。
    但官方 turn rail 的 CSS Module 类名形如 `eGxaPq_frame` / `eGxaPq_preview`，
    **完全不含 `rail` 字样**，且官方包内**不存在任何 `data-slot` 属性**，
    导致该规则一个都匹配不到 —— 官方悬浮卡从未被隐藏，与插件卡片同屏。
  - 修复：改用官方卡片的**结构特征**精确定位 ——
    `[class*="_preview"]:has([class*="previewPrompt"])`。
    官方预览卡内部必定包含 `previewPrompt` 子节点，因此该选择器
    **既不受 CSS Module hash 变化影响，也绝不会误伤文档预览面板**。
  - 另加一层**不依赖 `:has()` 的 JS 兜底**（同样按 `previewPrompt` 识别），
    在不支持 `:has()` 的浏览器上也能正确隐藏官方卡片。
  - 刻意保持单条选择器而非逗号列表：旧浏览器遇到无法解析的选择器会让整条规则失效。

## [0.4.6] - 2026-09-09

### Changed
- **顶栏原生操作栏定位重构（适配 DSH 0.1.5-alpha.2+）**：
  - 彻底清理旧版向「Session 日志」更多下拉菜单内部强插挤占的逻辑，恢复官方 `···` 菜单的纯净原生布局
  - 将搜索 🔍、收藏 ⭐、代码块 ⟨/⟩、复制大纲 ⎘ 四大功能按钮精准挂载到右上角操作栏黄金位置（紧邻模型选择器与 `···` 菜单之间），视觉完美融为一体
- **大纲面板与搜索回溯增强**：
  - 支持原地平滑展开搜索框，按 `Enter` 键自动触发历史深度回溯加载
  - 完善暗色模式与明色模式的按钮自适应圆角胶囊视觉

## [0.4.5] - 2026-09-08
- 初始多维过滤胶囊与深度历史回溯支持
