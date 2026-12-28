# 新项目界面规则

## 选包

- 高密度的专业工具、AI 桌面、数据看板、配置中心选 `@steady-ui/studio`。
- Swiss Crisp 全媒介收藏画廊、Markdown 阅读、AI 伴读、写作空间选 `@steady-ui/notes`。
- 同项目既有操作工作台又有收藏或阅读时，按路由或独立区域选包。
- 同时使用两个包时，各区域用各自的主题容器，Studio 使用 `--cx-*`，Notes 使用 `--jn-*`。

## 动手前

- 从项目的 `package.json` 和锁文件确认实际安装的包及版本。
- 读已安装包的 `node_modules/@steady-ui/studio/AI-GUIDE.md` 或 `node_modules/@steady-ui/notes/AI-GUIDE.md`。
- 在包内指南找场景和组件。需要补充查证时，读该版本的公开类型声明和用法。
- 包尚未安装时，按项目既有的依赖管理方式接入，并向维护者确认可用的归档来源。
- 从包根和公开子路径导入。整页模板用各包的 `/templates` 入口。
- 在入口各导入一次需要的 `@steady-ui/studio/styles.css`、`@steady-ui/notes/styles.css`。
- Studio 区域用 `<Theme theme="light" preset="studio">`，Notes 区域用 `<NotesTheme theme="light" preset="swiss">`。主题接入项目的浅色或深色设置。

## 组件选择

- Studio 常规工作台用 `PageShell`、`PageHeader` 和 `Card` 组成页面。卡片短元信息（日期、口径、条数）优先传 `Card` 的 `meta` 与标题同行，不要用 `description` 另起稀疏短行；轻量搜索与下拉筛选直接放进 `Card` 的 `actions` 或 `DataTable` 的 `toolbar`，避免「标题 + 副标题 + 筛选栏 + 列头」层层堆高表头；短表（≤ 10 行且无维度筛选）不额外塞搜索框。
- 页面级多维搜索和筛选放进 `FilterBar`，指标用 `StatGrid` 和 `StatCard`，数据用 `Table` 和 `Pagination`。
- 同一区域的少量视角用 `Segmented`，独立内容分区用 `Tabs`。
- 明细量大且行高固定时用 `DataTable`。保留稳定行键，排序与筛选由宿主管理，轻量筛选控件直接传给 `toolbar` 插槽与条数/列管理同行，列显隐和顺序可用 `columnKeys` 受控保存。
- 把 `Segmented` 与切换内容放进同一父级。工具栏和面板跨层时，给共同容器加 `data-steady-switch-region=""`。
- 页内提示用 `Alert` 的 `children`。临时通知用 `Toast` 的 `text` 和 `onDismiss`，通知队列用 `Toaster` 和 `notify`。
- 表单按任务用 `Input`、`Textarea`、`Select`、`Checkbox`、`Switch` 或日期组件。
- 任务说明用 Studio `Markdown`，字符串传 `content`，已有 JSX 放进 `children`。
- Notes 收藏首页用 `GalleryShell`、`MediaFilterBar`、`MasonryGrid` 和相应的媒介卡片。
- Notes 阅读用 `ReaderShell` 和 `MarkdownReader`，伴读用 `CompanionPanel`，要点用 `AiBriefCard`。
- 业务层负责数据、状态、路由、文案和事件，优先通过 Props 和插槽接入。

## 保持包的默认视觉

- 禁止手写 CSS、任意值工具类或内联样式覆盖组件的字号、字重、边距、圆角、背景、阴影和交互状态。
- 禁止用裸 `div` 重做卡片、页头、提示框或通用表格。
- 已有包内组件时，禁止用裸 `select`、`input[type=checkbox]`、`input[type=range]` 等重做表单控件。
- 用包公开的 `tone`、`size`、`padding`、`preset` 等选项表达语义和密度。
- 页面 CSS 只负责组件之间必须由业务决定的布局。优先用包内布局原语和当前主题的语义变量。
- 样式规则只作用于业务区自身，不匹配或覆写库的 `.cx-*`、`.jn-*` 内部选择器。
- 组件缺口先查公开原语能否组合，确有缺口时说明所需能力并沿用对应包的语义变量。
- 拒绝稀疏短行：不要让只有寥寥几个字的副标题、日期摘要、口径说明、单个筛选框或辅助按钮独自占据一整行，相关短信息与轻量控件优先合并到同一行内联排布。
- 保留组件的语义、可访问名称、焦点和键盘行为。

## 交付前

- 对照已安装版本的类型声明核对 Props，数值列用 `TableColumn.align` 的 `'end'`。
- 运行项目的 TypeScript 检查和适用测试，确认包入口和样式入口可以解析。
- 在桌面、窄屏、浅色和深色主题下检查长文本、列表、表格、浮层和空状态。
- 切换同页标签时检查标签栏位置、外层滚动和键盘焦点，内容溢出留在对应区域内。
- 列表页测试空结果、键盘选行和行内按钮。AI 会话测试发送、停止、重新发送。写作页测试编辑与预览切换保留内容。
- 汇报用到的包和关键组件、通过的验证及待验收项。
