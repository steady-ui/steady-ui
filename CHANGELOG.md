# Steady UI 版本记录

## Studio 0.44.0 · 本地候选

- 新增 `@jia-ui/studio/styles/Button` 等单组件样式入口，支持短名、Jia 前缀与 CSS 文件。原有全量和分组入口保留。拆分时请为组合中每个独立导入的组件加载对应样式。
- 新增 `defineLocale`、`Provider.locales`、`/locales` 和 `/labels.json`。支持按语言及地区补充词条、校验占位符和运行时切换。日语包按需加载，未覆盖的界面短语使用英文。
- 图鉴示例逐一比较全量与组件样式，覆盖两档宽度与明暗主题。发布前运行 `npm run check:studio-catalog`，原有重点交互与视觉检查保留。
- 修复 Chromium 中切换密码可见性后选区被重置的问题，键盘操作时保留切换按钮的焦点。

## Studio 0.43.0 · 本地候选

- `DiffView` 和 `Review` 使用原有导入方式，渲染器和文件比较逻辑按需加载。首次挂载可以短暂显示本地化加载状态。部署时须同时保留异步分块。
- 新增按钮入口 `/button`、配套样式及按名称导入的常用图标 `/icons/common`。完整的动态 `/icons` 保留原有名称和行为。
- 组件清单补齐选型、替代和组合建议，增加页面组合及可静态读取的参数默认值。修正策略配置编辑器的清单映射，保留 `StrategyConfig` 类型和 `StrategyConfigEditor` 组件。
- DataGrid 默认跟随 Provider 密度，列宽手柄向辅助技术报告尺寸。Toaster 与设置弹层支持全局挂载容器。改善小字对比度和目标图表的窄屏布局。
- 扩展到 14 组视觉与无障碍样本，增加延迟加载请求检查。真实项目副本分别记录打开帮助前和打开后的构建资源大小。

## Studio 0.42.0 · 本地候选

- 公开入口保持不变。构建保留模块边界，Agent 内部图标使用按名称校验的子集，首次展示补丁时才加载差异视图。动态 `Icon` 继续支持全部图标。
- 源码映射指向随包源码，图标目录复用同一份 JSON。分入口样式复用 `dist/base.css`，需要按原目录保留 CSS 依赖。
- 补齐 Agent、工作流、图表、投资组件、桌面和投研模板的内置中英文文案，包括默认标题、辅助技术标签和示例。业务数据及回调值由宿主控制。
- 增加 Agent 首屏依赖与包大小预算，记录 Quant Evo 打开帮助时请求的 JS 与 CSS 的 gzip 大小。

## Studio 0.41.0 · 本地候选

- 修复使用 Vite 分块的消费项目可能在启动时访问未初始化的差异主题表。差异主题在首次挂载时注册，内部共享代码置于 `dist/chunks`，公开导入路径保持不变。
- `Provider` 的中英文消息覆盖表格与网格、分页、日期与时间、组合输入、文件上传、命令面板和常用反馈控件。增加日期弹层挂载配置与日历时区处理，补充可查询的消息键列表。
- 修复居中对话框切换到较短标签页时标签栏移动的问题，避免窄列中的英文汇总文案被截断。
- 增加六组控件的 Chromium 视觉基线、三浏览器语言切换测试和可选的 Quant Evo 独立副本回归。

## Studio 0.40.0 · 本地候选

- 新增 `Form`、`FormField`、`FormList` 和表单 hooks。复用现有控件，支持异步校验、联动、提交防重和未保存提醒。选择控件支持原生表单取值。
- 新增 `FilterBuilder`、`SavedViews`、`SearchFilterBar`、`DetailPanel`、`Descriptions`、`EditableField`、`ModalForm`、`DrawerForm`、`Wizard` 和 `AsyncBoundary`。修复 DataGrid 延迟聚焦打断单元格编辑的问题。
- 新增 `Provider`、`useConfig`、`useFormat`，提供语言、时区、货币、紧凑密度、减少动效和弹层挂载配置。
- 增加 `/core`、`/charts`、`/editor`、`/agent` 及配套样式入口。轻量 Agent 卡片独立分块。
- 随包提供 `components.json`。工作台新增组件选型和 JSX 规则检查、API 基线、首屏体积预算、跨浏览器渲染对照和无障碍检查。

## Studio 0.39.2 · 本地候选

- `RadialBarChart` 新增 `variant="segmented"` 分段目标半环，支持选中项与明细联动。原同心半环参数 `semiCircle` 迁移为 `variant="semi"`。
- `CalendarHeatmap` 新增 `variant="rings"` 逐日目标环，支持逐日覆盖目标、按月滚动与跨月选日。

- `Card` 新增 `meta` 属性，短元信息（日期、口径、现金比例、条数）默认与 `title` 单行内联排布，无 `description` 时头部自动垂直居中；`padding="none"` 数据卡片头部与 `Table` 表头行一并收紧（列头约 28–29px），可排序列内置等宽图标槽（未排/升序/降序切换时列宽 0 抖动），当前排序列以紧贴文字与图标的圆角矩形底色和主墨色突出显示，直接放入 `actions` 的 `SearchField` 自动收束为紧凑宽度。
- `DataTable` 新增 `toolbar` 插槽，可将搜索、下拉筛选与重置按钮直接并入顶部条数与列管理同一行，放入 `Card padding="none"` 时贴齐边界并消除多层表头堆叠。
- 补齐 `board-ui` 对照中的核心工作台能力：
  - **图表原语增强**：`SeriesChart` 修复正负堆叠面积图并新增 `curve="linear" | "smooth" | "step"`、`showDots`、`domain`/`height`；`RadialBarChart` 支持逐项 `max`/`target`/`unit`、`centerLabel`、`roundCaps` 与半环模式；`DonutChart` 与 `SemiCircleProgress` 支持多段 180° 半环与明细联动；`FunnelChart` 新增 `conversionMode="step" | "baseline" | "both"` 与交互高亮；`CalendarHeatmap` 支持 `weekStartsOn={0 | 1}`。
  - **表格、抽屉、附件与基础打磨**：`Table`/`DataTable` 新增受控跨页多行勾选与 `density`/`footer`；`Drawer` 新增 `description`/`footer` 支撑暂存筛选抽屉范式；统一 `AttachmentItem` 升级 `AttachmentBar`/`Composer`/`AgentComposer` 并新增 `FileUploadList`；打磨 `Divider`（标签）、`Breadcrumbs`（`onClick`/`maxItems` 折叠）、`Textarea`（通用 `footer`/`showCount`/修复 `autoResize` 回缩）。
  - **核心原语与 AI 桌面区块**：新增 `Meter`、`TreeView`、`NotificationCenter`、`AgentWebSearch`（同步增强 `AgentToolCard` 的 `kind="web"` 来源渲染）与 `AgentLimitsCard`。
  - **独立编辑网格与工作区组件**：新增 `DataGrid`（2D 单元格选区、编辑校验、TSV 复制粘贴、100 步撤销重做、列宽调整、列汇总、CSV 导出）、`KanbanBoard`、`EventCalendar`、`Carousel` 与 `MediaGallery`。
- 同步更新 `AI-GUIDE.md`、`AGENTS-TEMPLATE.md` 与全局 `jia-ui` Skill，补充单行紧凑表头与拒绝稀疏短行规范。

## Studio 0.39.1 · 本地候选

- 桌面会话、审查和设置模板的左侧导航图标统一为 18px，窄屏为 16px。标题栏工具图标统一为 16px。保留原有点击范围，缩小未读标记并去掉常驻的工具按钮悬停底色。

## Studio 0.39.0 · 本地候选

- 新增 DataTable，支持固定表头、固定首列、窗口化渲染、列显隐与列顺序。原有 Table 继续支持可变行高、分组和分页组合。两个入口都支持通过键盘聚焦和激活业务行。
- Segmented 在与内容同级时自动保留切换所需空间。跨层工具栏仍可标记共同容器。窄屏审查文件栏会优先保留文件名末尾和增删统计。
- [策略分析页](workbench/examples/jia-ui-usage/data-table.tsx)、[分段列表](workbench/examples/jia-ui-usage/segmented-panels.tsx)、[AgentChat](workbench/examples/jia-ui-usage/agent-chat.tsx) 已加入浏览器验收。

## Notes 0.1.1 · 本地候选

- 支持 React 和 ReactDOM 18.3 至 19.x。统一 MarkdownEditor 的 ref 契约。编辑器、划词工具和画廊在服务端延迟布局副作用。
- 从旧的 0.1.0 归档升级时更换文件名和依赖锁，避免复用不同内容的同版本文件。

## 发布与验证

普通构建和消费者验证可脱离原版应用归档运行。新增本地压缩包校验、锁定版本安装、最终镜像压缩包验证，以及双主题和大小屏 CI。详见[验证与发布](docs/RELEASE.md)。
