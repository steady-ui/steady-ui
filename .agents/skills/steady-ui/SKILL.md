---
name: steady-ui
description: "在任意 React 项目中安装、选型并正确使用独立 UI 体系 Steady UI（@steady-ui/studio 高密度工具台/AI 桌面/数据投研看板，@steady-ui/notes Swiss Crisp 收藏画廊/Markdown 阅读器/AI 伴读/写作空间）。当用户提到 Steady UI、steady-ui、Studio、Notes，或要求用这套组件库搭建/改造界面时必须使用。不要在 Steady UI 源码仓库内部开发组件源码本身时替代仓库 AGENTS.md，也不要在未获明确要求时替换已有企业框架（如 Bigfish/AntD）。"
---

# 使用 Steady UI 构建 React 界面

`Steady UI`（`steady-ui`）包含两套风格隔离、可独立安装也可安全混用的 React UI 包：

| 包名 | 适用场景 | 视觉气质 | 样式前缀 & 根容器 |
| :--- | :--- | :--- | :--- |
| **`@steady-ui/studio`** | 高密度专业工具、AI 桌面、设置中心、数据与投研看板、表单表格、22 类图表 | 冷静、克制、中性三层平面、发丝描边 | `--cx-*` / `.cx-theme`<br>`<Theme theme="light\|dark" preset="studio">` |
| **`@steady-ui/notes`** | 全媒介收藏画廊、Markdown 长文阅读器、AI 伴读、个人写作空间 | **Swiss Crisp** 现代极简（冷浅灰底 + 纯白发丝卡 + 锐利 `10px` 几何，无复古纸感）；可选 `preset="pure"` | `--jn-*` / `.jn-theme`<br>`<NotesTheme theme="light\|dark" preset="swiss\|pure">` |

两套包 CSS 变量彻底隔离。同一项目既有操作工作台又有内容阅读/写作时，按路由或独立区域分别包裹各自主题容器即可，互不污染。

---

## 标准执行流（4 步）

### 1. 检查并安装 / 同步包依赖

先检查项目和锁文件。Studio 及混用项目需要 React、ReactDOM `>=19.2.0 <20`，Notes 单独安装支持 `>=18.3.0 <20`。

- **公共 npm 安装（推荐）**：

```bash
npm install @steady-ui/studio
npm install @steady-ui/notes
```

- **从本地源码仓库同步、离线交付或私有镜像安装**时，调用本 skill 同目录的 `scripts/install-steady-ui.mjs`（自动识别 `npm` / `pnpm` / `yarn`，支持 `--dry-run` 预览）：

```bash
# 离线 / 外网 / 无镜像的协作仓库（--vendor：拷贝进 <project>/vendor/ 并写入相对路径 file:vendor/*.tgz）
node scripts/install-steady-ui.mjs studio --target /abs/path/to/project --vendor --repack

# 私有镜像源安装（通过环境变量 STEADY_MIRROR_REGISTRY / STEADY_MIRROR_SCOPE 或本地 .env.mirror 配置）
node scripts/install-steady-ui.mjs both --target /abs/path/to/project --mirror

# 个人本机快速试跑（直接安装本地 .tgz）
node scripts/install-steady-ui.mjs studio --target /abs/path/to/project
```

- 若目标项目处于本地联动调试阶段，可传 `--mode file` 安装本地目录依赖（需确认 `packages/<pkg>/dist` 已构建）。注意：**禁止把本机绝对路径 `file:/...` 提交到多人/CI 仓库**，务必用公共 npm、`--mirror` 或 `--vendor`。

### 2. 写代码前先读随包 `AI-GUIDE.md`（严禁凭感觉猜 Props）

安装完成后，**必须在写任何 JSX 之前读取目标项目内的契约文档**：
- Studio：`node_modules/@steady-ui/studio/AI-GUIDE.md`
- Notes：`node_modules/@steady-ui/notes/AI-GUIDE.md`

遇到复杂组件（如金融图表、富文本 `Composer`、`MarkdownReader`、`MarkdownEditor`），直接查 `node_modules/@steady-ui/<pkg>/dist/**/*.d.ts` 核对精确类型，禁止猜 Prop 名。

### 3. 正确引入与组装（守住默认审美红线）

**入口样式（全局引入一次，或按组件从 `@steady-ui/studio/styles/<Component>` 按需引入）**：
```tsx
import '@steady-ui/studio/styles.css' // 使用 Studio 时
import '@steady-ui/notes/styles.css'  // 使用 Notes 时
```

**Studio 黄金骨架**：
- 页面骨架优先用 `PageShell` + `PageHeader` + `FilterBar` + `StatGrid`/`StatCard` + `Card` + `Table`/`Pagination`
- 大量固定行用 `DataTable`，首列标识记录，受控 `columnKeys` 管可见列和顺序。给 `onRowClick` 传业务回调后，方向键可定位，Enter 或空格选行。分组或可变行高用 `Table`。
- `Segmented` 与面板放在同一父级，跨工具栏时给共同容器加 `data-steady-switch-region=""`。滚到底后用鼠标和键盘分别切换长短面板，检查外层滚动与焦点。
- 少量视角切换用 `Segmented`，独立长分区用 `Tabs`；页内提示用 `Alert`，瞬时提示用 `Toast` 或队列 `Toaster` + `notify`
- 紧凑工作台说明/AI 回复用 Studio `Markdown`（支持直接传 `content={mdString}`，也兼容 `children`）
- 金融图表按需可用子路径 `@steady-ui/studio/finance` + `@steady-ui/studio/finance/styles.css`；整页模板用 `@steady-ui/studio/templates`

**Notes 黄金骨架**：
- 收藏画廊用 `GalleryShell` + `MediaFilterBar` + `MasonryGrid` + `ArticleCard`/`VisualNoteCard`/`VideoCard`/`QuoteCard`/`CollectionCard`
- 深度阅读用 `ReaderShell` + `MarkdownReader`（直接传 `content={mdString}`，自带 GFM 表格/Callout/代码复制/灯箱/目录）+ `AiBriefCard` + `CompanionPanel` + `NoteCard`
- 个人写作空间用 `WritingHeader` + `MarkdownEditor`（受控 `value` + `onChange`，支持 `write`/`split`/`preview` 三态）；整页模板直接用 `@steady-ui/notes/templates`（`NotesGalleryTemplate` / `NotesReaderTemplate` / `NotesWritingTemplate`）

**硬性红线（绝不违背）**：
1. **禁止手写 CSS 或内联样式魔改组件内部外观**（字号、圆角、描边、阴影、状态色）；页面 CSS 只负责业务模块之间的布局间距，禁止选择器侵入 `.cx-*` / `.jn-*`。
2. **禁止绕开已有组件手写裸 `<div>` 卡片/页头/提示框或原生 `<select>`/`<input type="checkbox">` 表单控件**。
3. **禁止使用“浅色圆角框 + 左侧彩色粗竖线”的模板化 AI 装饰**（Notes 引文与提示块统一使用四边一致 `1px` 发丝描边 + 极淡底色）。
4. **Studio 排版防粗糙五原则**：
   - 同屏不堆多层 `Segmented` 灰胶囊：顶层视图用下划线 `Tabs`，范围切换最多 1 组 `Segmented`，多维筛选用轻量选项或带 `hideLabel` 的 `Combobox`/`DateInput`；单组简单筛选条不加 `framed`。
   - **紧凑单行表头 & 拒绝稀疏短行**：卡片短元信息（日期、口径、条数、现金比例）走 `Card` 的 `meta` 与标题同行，不要塞进 `description` 另起一行；表内搜索/下拉筛选优先并入 `Card actions` 或 `DataTable toolbar` 同排展示，禁止「标题 + 副标题 + 筛选栏 + 列头」层层叠高；短表（默认 ≤ 10 行且无维度筛选）不硬加搜索栏，也不让寥寥几个字的说明或单个控件独自占一整行。
   - `SeriesChart` / `CompositeChart` / `MatrixChart` / `RankedChart` 自带卡片外框，直接传 `title`/`subtitle`，**不要再套 `<Card>`**。
   - `PageShell` 仅用于独立整页，**嵌入已有白底/深底宿主容器时不要外包 `PageShell`**。
   - 多系列按日柱图优先 `SeriesChart stacked middle`，稀疏热力图优先 `MatrixChart sequential showValues={false} zeroNeutral`，表内进度条用 `Progress hideLabel`。
5. **高频 Props 避坑**：
   - Studio `TableColumn.align` 用 `'start' | 'center' | 'end'`（**不是** `'right'`）
   - Studio `Alert` 内容传 `children`（**不是** `description`）
   - Studio `Toast` 用 `text` + `onDismiss`（通知队列用 `Toaster` + `notify`）
   - Notes `MarkdownEditor` 为受控组件，必传 `value` 与 `onChange`

### 4. 交付前最小验收

1. 运行目标项目的严格类型检查（`tsc --noEmit`）与构建，确认包入口、`/templates` 子路径与 `styles.css` 均正常解析。
2. 在**桌面宽屏 + 窄屏、浅色 + 深色主题**下核对真实渲染：无横向溢出、卡片与表格无错位、浮层与弹窗层级正常、标签页切换无跳动。

---

## 补充参考

- 双包跨项目接入与起步代码：`docs/USE-IN-NEW-PROJECT.md`
- 可直接粘贴进新项目 `AGENTS.md` 的规则模板：`docs/AGENTS-TEMPLATE.md`
- 本地组件图鉴启动：`cd workbench && npm run dev`
