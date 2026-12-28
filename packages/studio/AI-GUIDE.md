# @steady-ui/studio · AI / Agent 使用指南

这份文档随 `@steady-ui/studio` 独立发行包发布，专门给**在业务项目中组装界面的 AI / Agent** 阅读。

**核心原则**：不要自己临时做审美决定（选灰阶、配圆角、造阴影、修饰原生控件）。直接用 `PageShell`、`PageHeader`、`FilterBar`、`StatGrid`、`StatCard`、`Card` 和对应功能组件拼装，保持 **零业务样式手写** 即可稳定输出一致的 `Steady UI Studio` 专业工作台质感。

---

## 表单、筛选与页面状态

有全局配置时，在根部使用 `Provider`。它包含主题能力，支持 `locale`、`timeZone`、`currency`、`density="compact"`、`motion="reduced"` 和 `portalContainer`。用 `useFormat()` 读取 `date`、`number`、`percent` 和 `currency`，用 `useConfig()` 读取原始配置。

默认使用中文，`locale="en-US"` 等英文语言标记启用英文内置消息。支持表单、表格、日期、上传、反馈、Agent、图表、投研区块和模板。语言切换保留选择值、标识和业务回调参数。业务数据、用户消息、传入的标签、错误与图表系列名由宿主提供对应语言。未注册的其他语言按 Intl 格式化，内置文案回退中文，`messages` 可覆盖已公开的消息键。

```tsx
import { Provider, Pagination } from '@steady-ui/studio'
import { defineLocale, jaJP } from '@steady-ui/studio/locales'
import '@steady-ui/studio/styles/Pagination'

const fr = defineLocale({
  locale: 'fr', fallback: 'en-US',
  messages: { nextPage: 'Suivante', previousPage: 'Précédente', pageNumber: 'Page {page}' },
  labels: { 'Task description': 'Description de la tâche' },
})
const frCA = defineLocale({ locale: 'fr-CA', messages: { nextPage: 'Continuer' } })
const packs = [fr, frCA, jaJP]

export function Pages({ locale }: { locale: string }) {
  return <Provider locale={locale} locales={packs}><Pagination total={5} /></Provider>
}
```

`locales` 随 Provider 作用域继承，可在不同组件树独立配置。传 `fr-CA` 会先取 `fr` 再叠加地区词条，同一标签后注册的词条优先，当前 Provider 的 `messages` 优先级最高。Intl 仍使用请求的地区。未注册时沿用原行为，英文标签用英文，其他标签回退中文。已注册的非中文语言包默认回退英文，可用 `fallback` 指向 `zh-CN` 或 `en-US`。

`/locales` 提供 `zhCN`、`enUS` 和按需导入的 `jaJP`。日语包包含所有控件消息和部分界面短语。翻译控件用 `messages`，保留每个模板的变量。扩展图表、Agent、编辑器和模板文案用 `labels`，以英文原文为键。开发时查看 `@steady-ui/studio/labels.json` 中的英文原文和中文对照，只有所用词条需要打包。占位符可调换顺序，`defineLocale` 会检查遗漏或多余的变量。日期和数量的格式化、示例数据与宿主传入的内容应单独处理。

可传 `messages={{ nextPage: '下一组', pageNumber: '跳到第 {page} 页' }}` 定制分页。保留默认模板中的占位符。可选消息键见 `components.json` 中的 `components['codex-provider'].props.messages.keys`，默认模板可从 `useConfig().messages` 查看。日历按 `timeZone` 确定今天，业务日期仍按日历字符串传入，不做 UTC 偏移。

```tsx
import { Provider, Button, Form, FormField, useForm } from '@steady-ui/studio/core'
import '@steady-ui/studio/core/styles.css'

export function Rename({ save }: { save: (title: string) => Promise<void> }) {
  const form = useForm({ defaultValues: { title: '' } })
  return <Provider theme="light" locale="zh-CN" timeZone="Asia/Shanghai" currency="CNY">
    <Form form={form} warnOnExit onSubmit={async values => {
      await save(values.title)
      form.reset(values)
    }}>
      <FormField control={form.control} name="title" label="名称" required
        rules={{ validate: text => Boolean(text.trim()) || '请填写名称' }} />
      <Button type="submit" disabled={form.formState.isSubmitting}>保存</Button>
    </Form>
  </Provider>
}
```

- `useForm` 复用 React Hook Form。优先传 `control` 保留字段路径和类型推断。简单字段用 `kind="text" | "select" | "checkbox"`，复杂控件用子函数绑定值、事件、引用和无障碍属性。使用 `useFormWatch` 做字段联动，`rules.deps` 触发依赖校验，`FormList` 用 `field.id` 作键。页面离开提醒依赖浏览器的 `beforeunload`，应用内路由拦截由宿主根据 `isDirty` 处理。
- 后续组件从根入口导入。单字段原地编辑用 `EditableField`，短表单用 `ModalForm`，需要保留列表上下文用 `DrawerForm`。提交失败时抛出错误或调用 `form.setError`，成功后自动关闭。分步收集用 `Wizard` 的 `validate` 配合 `form.trigger`。
- 只读详情用 `Descriptions` 或带抽屉的 `DetailPanel`。数据加载、空值、失败重试和正常内容使用 `AsyncBoundary`，请求的生命周期由宿主管理。
- 简单搜索用 `SearchFilterBar`。需要 AND / OR 组合时用 `FilterBuilder`，用 `matchesFilter(row, group)` 本地匹配或将条件传给服务端。空条件会忽略。`SavedViews` 可保存搜索、筛选树、排序和列配置的可克隆快照，宿主在 `onViewsChange` 持久化，在 `onApply` 恢复状态。
- 开发期可读取 `@steady-ui/studio/components.json`，按 `modules` 确认入口，按 `components` 检索场景、参数和示例。各图鉴条目均附有 `avoidWhen`、`alternatives` 和 `recommendedWith`，`recipes` 提供页面组合。参数中的 `defaultValue` 记录可确定的字面量，`defaultExpression` 仅供阅读，请勿执行。缺失时查阅源码及 Provider 配置。联合类型的组合约束以随包的 TypeScript 声明为准。

- 只使用按钮时可选 `@steady-ui/studio/button` 和 `@steady-ui/studio/button/styles.css`，搭配 `@steady-ui/studio/icons/common` 中的 `SearchIcon` 等命名组件。工具栏图标显式设置 `size={16}`。
- `DiffView`、`Review` 在挂载时加载渲染器。按需挂载面板，未展开时避免提前解析文件。
- DataGrid 未指定初始密度时继承 Provider，用户在当前网格切换密度后优先采用本地选择。浮层可通过 Provider 的 `portalContainer` 统一挂载，Toaster 的 `embedded` 和设置弹层的显式容器优先。

## 1. 最小起步（必做两件事）

只用少数组件时，按公开组件名加载样式。下例会带上主题和组件内部依赖。对外部传入的子组件也要声明样式，例如传入 Button 的图标。

```tsx
import { Provider, Button, Pagination } from '@steady-ui/studio'
import '@steady-ui/studio/styles/Button'
import '@steady-ui/studio/styles/Pagination'

export function Toolbar() {
  return <Provider><Button>保存</Button><Pagination total={4} /></Provider>
}
```

在同一页面优先使用无扩展名的副作用入口，构建工具能合并公共样式。支持 `styles/SteadyButton` 等别名。纯 CSS 可用 `@import "@steady-ui/studio/styles/Button.css";`。避免同时加载全量或分组样式。可从 `components.json` 的 `styles` 读取组件名与相对入口的对应关系，图鉴条目也提供 `style` 字段。

完整工作台也可以使用全量样式。

1. 导入样式入口 `import '@steady-ui/studio/styles.css'`
2. 用 `<Theme>` 包裹应用根部，显式指定明暗与预设（默认 `preset="studio"`）：

```tsx
import { Theme, PageShell, PageHeader, Button } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export function App() {
  return (
    <Theme theme="dark" preset="studio">
      <PageShell
        header={
          <PageHeader
            title="运行概览"
            description="使用统一页面骨架，无需手写外层背景与间距。"
            actions={<Button tone="solid" size="compact">新建任务</Button>}
          />
        }
      >
        {/* 业务区块 */}
      </PageShell>
    </Theme>
  )
}
```

---

## 2. 场景 → 唯一组件映射（直接查表，不要猜测）

| 业务场景 | 唯一选用组件 | 常见误区 / 禁止替代 |
| --- | --- | --- |
| 整页容器（底布 + 留白 + 最大宽度） | `PageShell` | 不要手写 `div style={{ background, padding }}` |
| 页头（面包屑 + 标题 + 徽标 + 主操作） | `PageHeader` | 不要手拼 `h1` + flex 操作栏 |
| 常规内容面板 / 数据容器 | `Card` | 不要手写裸 `div` 卡片，不要误用 `ResourceCard` 代替普通卡片 |
| 顶部搜索 + 筛选 + 周期切换 | `FilterBar` | 不要手拼未对齐的 flex 行 |
| KPI / 核心数字指标卡 | `StatGrid` + `StatCard`（可配 `Sparkline`） | 不要手写大数字 div，保证等宽数字对齐 |
| 少量互斥视角/周期切换（2–5 项） | `Segmented` | 不要裸放几个文字按钮，不要与 `Tabs` 混用 |
| 长内容分区切换（含面板内容） | `Tabs` | 面板切换用 `Tabs`，顶部视角切换用 `Segmented` |
| 瞬时操作反馈（可关闭浮层） | `Toast` | 不要用 `InlineAlert` 冒充浮层通知 |
| 多条通知与异步操作结果 | `Toaster` + `notify` | 在应用根挂载一个通知队列，从操作回调发通知 |
| 可回看通知收件箱（分类、未读数、动作） | `NotificationCenter` | 瞬时提示用 `Toaster`，可回看列表用 `NotificationCenter`（支持 `embedded` 放入 `Popover`/`Drawer`） |
| 头像、成员组与状态角标 | `Avatar` / `AvatarGroup` / `Indicator` | 提供姓名或替代文字，状态圆点配合可访问名称 |
| 路由切换或全局加载进度 | `NavigationProgress` | 命令式模式用 `navigationProgress`，受控模式传百分数 `value` |
| 页面内容流里的错误 / 警告提示 | `Alert`（图鉴名 `InlineAlert`） | 不要手写红框 `div` |
| 空结果 / 首次无数据 | `EmptyState` | 不要只写一句居中纯文本 |
| 通用表格 + 分页 | `Table` + `Pagination`（可包进 `<Card padding="none">`） | 不要手写裸 `<table>` 样式 |
| 大量记录、固定行高和列管理 | `DataTable` | 只挂载可见行和少量缓冲行，筛选、排序与分页由宿主处理。需要分组或换行时选 `Table` |
| 电子表格级编辑网格（选区、粘贴校验、撤销、列汇总） | `DataGrid` | 浏览型大表用 `DataTable`，需要单元格二维选区、内联编辑、TSV 复制粘贴、撤销重做或列汇总时才选 `DataGrid` |
| 表格或列表的批量操作 | `ActionBar` | 宿主管理选择，把选中数交给 `count`，用 `onClear` 清空 |
| 环形进度 | `RingProgress` / `SemiCircleProgress` | 传 0–100 的百分数，用 `aria-label` 指明任务，用 `label` 显示读数 |
| 容量标尺 / 阈值使用率 / 多段线性条 | `Meter` | 异步任务完成度用 `Progress`，有上下限与阈值语义色或多段线性占比时用 `Meter` |
| 通用业务层级树（含图标、导引线、行尾操作） | `TreeView` | 纯代码文件路径树用 `FileTree`，下拉树选择用 `TreeSelect`，内嵌业务树用 `TreeView` |
| 按页吸附轮播 / 媒体画廊工作区 | `Carousel` / `MediaGallery` | 自由横滚用 `Scroller`，页吸附+圆点用 `Carousel`；内联主图+缩略图+放大看图用 `MediaGallery` |
| 任务分列看板 / 月视图事件排期日历 | `KanbanBoard` / `EventCalendar` | 看板支持拖拽与菜单移动回退；日期选择器用 `Calendar`，排期事件月视图用 `EventCalendar` |
| 预览长说明 / 轻量折叠块 | `Spoiler` / `Disclosure` | 长文本截断用 `Spoiler`；单行标题展开收起用 `Disclosure`，**不要手写原生 `<details>`** |
| 市场涨跌 / 模型评分增量 | `SemanticDelta` | 收益/回撤用 `mode="market"`（红涨绿跌），模型分/Sharpe 用 `mode="score"`（绿升灰降，不与晋级徽标冲突） |
| 完整 AI Agent 对话工作台 / 窄栏伴随对话 | `AgentChat`（子件：`AgentMessageList`、`AgentActivityTimeline`、`AgentToolCard`、`AgentTurnChangeSummary`、`AgentMessageNav`、`AgentComposer`、`AgentTodoFloat`、`AgentQueuedPrompts`） | 需要完整工具轨迹、思考折叠、`@` 引用、`/` 指令、编辑重发与队列控制时**首选 `AgentChat`**；不要手搓消息流或重复拼装 `Transcript` + `Composer` |
| 实时多步 Agent 流水线 | `PipelineSteps` | 后台流式多步状态用 `PipelineSteps`（含单步耗时与修复计数），表单向导用 `Stepper` |
| AI 网页搜索轨迹与来源引用 / 上下文与配额卡 | `AgentWebSearch` / `AgentLimitsCard` | `AgentToolCard` 对 `kind="web"` 且含结构化来源的调用会自动渲染域名叠标与外链；独立卡片用 `AgentWebSearch` 与 `AgentLimitsCard` |
| 文本输入 / 多行 / 密码 / 搜索 | `Input` / `Textarea` / `PasswordInput` / `SearchField` | 不要裸写原生 `<input>` |
| 颜色输入与选色 | `ColorInput` | `value` 使用 `#RRGGBB` 或空字符串，可提供 `swatches` |
| JSON 编辑 / 结构化查阅 | `JsonInput` / `JsonViewer` | 编辑传字符串，查阅传解析后的值 |
| 文件拖放或选择 | `Dropzone` | 用 `accept` 和 `maxSize` 声明限制 |
| 关键词匹配 / 行内标记 / 快捷键 | `Highlight` / `Mark` / `Kbd` | 匹配文本填 `highlight`，固定标记直接包裹内容 |
| 数值 / 区间 / 滑块 | `NumberInput` / `RangeSlider` / `Slider` | 不要裸写 `<input type="number" \| "range">` |
| 单选 / 搜索单选 / 搜索多选 / 自由标签 | `Select` / `Combobox` / `MultiSelect` / `TagsInput` / `Autocomplete` | **严禁裸写原生 `<select>`** |
| 复选 / 单选组 / 开关 | `Checkbox` / `RadioGroup` / `Switch` | **严禁裸写原生 `<input type="checkbox">`** |
| 单日 / 区间 / 内嵌日历 | `DateInput` / `DatePickerInput` / `Calendar` | 单日用 `YYYY-MM-DD`，区间用 `DateRange` |
| 月份 / 年份 | `MonthPickerInput` / `YearPickerInput` | 月份用 `YYYY-MM`；年份用整数 |
| 财报季度 / 周报周期 | `QuarterPickerInput` / `WeekPickerInput` | 分别用 `YYYY-Q1` 至 `YYYY-Q4` 和 ISO 周 `YYYY-Www` |
| 时间 / 日期与时间 | `TimeInput` / `DateTimePicker` | 时间清空为 `''`。日期时间清空为 `null`，输出默认为 `YYYY-MM-DD HH:mm` |
| 验证码 / 安全码 | `PinInput` | 用 `type="number"` 设置数字键盘与字符约束，完成后由宿主验证 |
| 星级评分 | `Rating` | 用 `fractions={2}` 支持半星，展示现有评分用 `readOnly` |
| 模态详情 / 表单 / 确认 / 侧边筛选 / 下拉菜单 | `Dialog` / `Drawer` / `Menu` / `Popover` | 需要保留主表或页面上下文的详情查阅与筛选优先用 `Drawer`；聚焦型详情、表单与强确认用 `Dialog` |
| 查看原图或切换图片 | `Lightbox` | 传 `images`、`open`、`onClose`。索引从 0 开始 |
| 代码 / 命令审批 / Markdown | `CodeBlock` / `Approval` / `Markdown` / `DiffView` | 审批命令优先用 `Approval` |
| 通用数据图表（22 类全内置） | `SeriesChart`、`CompositeChart`、`PieChart`、`DonutChart`、`ScatterChart`、`FunnelChart`、`RadarChart`、`GaugeChart`、`BulletChart`、`CalendarHeatmap`、`SankeyChart`、`SunburstChart`、`WaffleChart`、`RadialBarChart`、`Sparkline` 等 | 不要引入第三方图表库或手绘裸 SVG |

---

## 3. 高频 Props 速查（避免猜错属性名）

- **日期时间控件**支持 `value` / `onChange` 或 `defaultValue`，用 `clearable` 提供清空操作。`DateInput` 和 `MonthPickerInput` 用同格式的 `min` / `max`，`YearPickerInput` 用 `minYear` / `maxYear`。`TimeInput` 用 `minTime` / `maxTime`，可用 `withSeconds` 编辑秒。`DateTimePicker` 接受空格或 `T` 分隔输入，通过「确定」提交，使用 `valueFormat="iso"` 输出 `T` 分隔的本地值。
- **`Button`**：`tone="solid" | "outline" | "ghost" | "danger" | "danger-soft"`，`size="compact" | "default" | "medium" | "large"`，`loading?: boolean`。**没有 `variant="primary"` 或 `size="sm"`**。
- **`Badge`**：语义色用 `tone="neutral" | "success" | "warning" | "danger" | "info"`（可加 `outline`），特殊样式用 `variant`。
- **`Segmented`**：必传 `label`（无障碍名）、`value`、`onChange`、`options: { value: string; label: string }[]`。
- **`Card`**：`title?`、`meta?`（**短元信息同行内联**：日期、条数、口径、现金比例优先传 `meta`，不要塞进 `description` 另起短行）、`description?`（仅用于独立成段的长说明）、`actions?`（可直接放紧凑 `SearchField` / `OptionMenu` / `Button size="compact"`，自动单行齐平且不拉高表头）、`footer?`、`padding="none" | "compact" | "default" | "relaxed"`、`tone="default" | "muted" | "elevated"`、`interactive?`、`selected?`、`dashed?`、`onPress?`（可点击多行卡片用 `Card onPress`，不要拿 `<Button size="compact">` 包多行内容）。内嵌全宽 `Table` 时传 `padding="none"`。
- **`Dialog` / `Drawer` / `Popover`**：`Dialog` 默认采用左对齐桌面工作台布局（固定顶栏/底栏、内容区限高滚动、自然宽度右对齐按钮，并自动重映射内部 `Card`/`Alert` 表面层级），支持 `variant="default" | "compact" | "confirmation"`、`size="sm" | "md" | "lg" | "xl" | "full"` 及 `description`、`headerMeta`、`footerStart` 槽位；短确认框可用 `variant="compact"` 或 `size="sm"`。`Drawer` 支持 `size="sm" | "md" | "lg"`，表格行详情若需对照主表上下文优先使用 `Drawer` / `DetailPanel`；`Popover` 支持自定义 `trigger?: ReactElement`、`size="sm" | "md" | "lg" | "content"`、`side`、`align`（无需借壳 `SettingsPopover`）。全局层叠由 `--cx-z-sticky < --cx-z-action-bar < --cx-z-drawer < --cx-z-dialog < --cx-z-popover < --cx-z-toast` 统一保证。
- **`Checkbox`**：在表格多选列等不需要重复文案的场景，传 `hideLabel` 仅保留无障碍名与完整焦点环。
- **`PageShell`**：`maxWidth="narrow" | "default" | "wide" | "full"`（默认 `wide` = 1280px）、`gap="compact" | "default" | "relaxed"`、`header?`、`footer?`。
- **`StatCard`**：`label`、`value`、`delta?`、`deltaTone="positive" | "negative" | "neutral"`、`caption?`、`footer?`（适合放 `<Sparkline />`）。
- **`Table`**：`caption`、`data`、`columns: TableColumn<Row>[]`（对齐用 `align="start" | "center" | "end"`，**不是 `right`**；列支持 `width`、`truncate`、`title`）、`rowKey: (row) => string`、`selectedRowKey?`、`onRowClick?`、`stickyHeader?`、`maxHeight?`。
- **`Alert`**：`tone="info" | "success" | "warning" | "danger"`、`title?`、正文直接放 `children`（**没有 `description` 属性**）。
- **`Toast`**：`text: string`、`onDismiss: () => void`（**用 `text` 和 `onDismiss`，不是 `children` / `onClose`**）。
- **`Toaster`** 默认右下角显示最多 4 条通知，其他位置可用 `position` 指定。`notify.show` 接收含 `title`、可选 `description`、`tone`、`duration` 和 `action` 的对象。快捷方法接收 `(title, options?)`，返回可交给 `dismiss` 的 ID。`duration` 以毫秒计，0 表示常驻。用 `clear()` 清空队列。
- **`QuarterPickerInput` / `WeekPickerInput`** 的 `min`、`max` 与值使用相同格式，开启 `clearable` 后清空提交 `null`。
- **`Lightbox`** 的图片项为 `{ src, alt?, caption? }`。通过 `index` 和 `onIndexChange` 受控切图，或用 `defaultIndex` 指定初始索引。
- **`SeriesChart` & `LinkedCharts`**：`data`、`xKey`、`series: ChartSeries<Row>[]`（`mark?: 'line' | 'area' | 'bar'`），支持 `yUnit`（未传且全序列同 `unit` 时自动显示在 Y 轴刻度）、`zeroLine`（0 值虚线基准）、`reference`（参考线）、`highlightRange`（区间高亮带）、`onPointClick`（点选回调）、`stacked`、`middle`；多张图用 `<LinkedCharts value={cursor}>` 包裹即可同步十字准线。
  - `stacked` 按图形类型分别累加柱与面积，同一横坐标内独立累加正负值。`null` 断开面积及折线。`curve="linear" | "smooth" | "step"` 可为全图设置，单序列可覆盖。`showDots` 标记折线或面积数据点，`height` 设绘图区高度，`domain` 设固定 Y 轴范围。
- **`RadialBarChart`** 默认 `variant="rings"`，同心半环用 `variant="semi"`。单环可覆盖 `max`、`target` 和 `unit`，上限优先取该项的 `max`，其次取该项的 `target`。用 `roundCaps`、`centerLabel` 调整端点和中心读数。
- **分段目标半环** 用 `RadialBarChart variant="segmented"`，各项传 `{ label, value, target }`，使用相同计量单位。弧长按正目标值分配，各段独立填充，中心自动显示合计或当前项。用 `selectedIndex` 和 `onSelectionChange` 联动外部选中项，`null` 表示解除锁定。
- **`DonutChart`** 支持 `variant="semi"`、以度数指定的 `padAngle`、`roundCaps` 和 `formatValue`。聚焦或悬停扇区与明细可查看读数，点击或按 Enter 锁定，再点或按 Esc 清除。`SemiCircleProgress` 可传单值 `value`，也可传按百分比计算的 `sections` 和 `roundCaps`。
- **`FunnelChart`** 支持 `conversionMode="step" | "baseline" | "both"`，默认展示上步转化率。`orientation="horizontal"` 横向排列图形，保留数值表。阶段支持键盘聚焦与点击锁定。
- **`MatrixChart`**：`data`、`metric`、`sequential`；稀疏活动热力图建议传 `showValues={false}` 和 `zeroNeutral`，隐藏格内数字并让零值保持中性浅灰。
- **`Progress`**：`label`、`value`、`max`、`formatValue`；用于表格或排行行内时可传 `hideLabel` 隐藏重复标签文案（保留读屏无障碍名）。
- **`Combobox` / `MultiSelect` / `DateInput`**：放入 `FilterBar` 单行筛选条时传 `hideLabel` 隐藏顶置标题，与 32px 按钮/分段器严格对齐。
- **`CalendarHeatmap`** 使用 `month="YYYY-MM"` 展示自然月，或用 `startDate` 与 `endDate`（`YYYY-MM-DD`）按周列展示跨月或全年区间，支持 `weekStartsOn={0 | 1}` 指定周日或周一起始。
- **逐日目标环** 用 `CalendarHeatmap variant="rings"`。数字记录使用共用 `target`，单日可用 `{ value, target }` 覆盖。日期范围按月分组滚动，`day` 和 `onDayChange` 控制选日。空轨道表示已记录的零，缺失值不画环。
- **`Meter`**：`label`、`value`、`min`、`max`、`tone`（或通过 `low`/`high`/`optimum` 自动映射语义色）、`size="sm" | "md" | "lg"`、`description`、`sections`（多段线性构成条）。
- **`TreeView`**：`label`、`items: readonly TreeViewNode[]`（支持 `icon`/`expandedIcon`/`description`/`badge`/`trailing`/`disabled`/`children`）、`selectionMode="none" | "single" | "multiple"`、`selectedKeys`/`expandedKeys`、`showGuides`、`size="sm" | "md"`。
- **`NotificationCenter`**：`notifications: readonly NotificationCenterItem[]`（支持 `category`、`group`、`unread`、`status`、`avatar`、`actions`）、`categories`、`onMarkRead`/`onMarkAllRead`/`onItemClick`/`onAction`、`embedded`、`maxHeight`。
- **`AgentWebSearch` & `AgentLimitsCard`**：`AgentWebSearch` 接收 `entries`（自动按 URL 去重并过滤非 `http(s)` 链接）；`AgentLimitsCard` 接收 `capacity`、`segments`（`deferred` 不计入已用，支持 `members` 子明细）和 `limits`（含 `resetsAt`）。
- **`DataGrid`**：`label`、`data`、`columns: readonly DataGridColumn<T>[]`（`type: 'text' | 'number' | 'select'`、`options`、`min`/`max`、`validate`、`filterable`、`summary: 'sum' | 'average' | 'count'`）、`getRowId`、`onDataChange`（省略即只读）、`height`、`density`、`exportFileName`。
- **`KanbanBoard` & `EventCalendar`**：`KanbanBoard` 接收 `lanes`（支持 `limit` WIP 计数）、`tickets`、`onOpen`/`onMove`/`onAdd`/`renderCard`，内置无障碍菜单移动回退；`EventCalendar` 接收 `events`（`date` 支持 `YYYY-MM-DD` 或 `CalendarDate`）、`month`/`initialMonth`、`todayDate`、`weekStartsOn`，窄容器自动折叠为计数胶囊。
- **`Carousel` & `MediaGallery`**：`Carousel` 配合 `CarouselItem` 提供 `scroll-snap` 吸附、`showArrows`、`showDots`、`align` 与键盘切页；`MediaGallery` 接收 `items`（含 `src`/`title`/`detail`/`downloadName`），内置缩略图条并默认点击主图拉起 `Lightbox`。
- **`AgentChat`**：顶层全功能 Agent 对话容器，支持 `density="full" | "compact"`（侧边窄栏用 `compact`）、`sessions` / `activeSessionId` / `onSelectSession` / `onCreateSession` / `onDeleteSession` / `headerActions` / `pinnedBanner`、`messages: readonly AgentChatMessage[]`（含 `blocks?: AgentActivityBlock[]` 与 `fileChanges?: AgentFileChange[]`）、`collapseActivityOnComplete`、`onCopy` / `onEdit` / `onInspectFile` / `onFeedback`、`renderMessageExtras`、`composer`（`mentions`、`slashCommands`、`todos`、`queuedPrompts`、`leadingTools`、`trailingTools`、`draftKey`）。独立展示执行过程时可直接复用 `AgentActivityTimeline` 和 `AgentToolCard`。
  - `surface="canvas" | "flat"` 控制圆角画布，`headerStyle="minimal" | "default"` 控制顶栏。`full` 默认使用 `canvas` 和 `minimal`，`compact` 默认使用 `flat` 和 `default`。用 `headerMenuActions` 和 `onHeaderMenuAction(id)` 添加更多菜单项。`minimal` 会把删除操作收纳到更多菜单，选择后仍需确认；`default` 保留独立删除按钮。
  - `emptyLayout="centered-composer" | "bottom-composer"` 在 `full` 下默认居中，在 `compact` 下默认停靠底部。`emptyContextLine` 可自定义居中输入框上方的内容，默认取 `emptyIcon` 和 `emptyTitle`。`suggestions` 在居中输入框下方显示，点击后默认填入草稿，可用 `onSelectSuggestion` 接管。
  - `composer.metaLeft` 和 `composer.metaRight` 支持在输入框下方放分支或工作区等信息，单独使用 `AgentComposer` 时直接传入 `metaLeft` 和 `metaRight`。用户和系统消息可通过 `senderName` 自定义可见署名，用户消息也可用 `userDisplayName` 统一署名。
  - `composer.agentPicker` 接收受控的 `{ value, options, onChange, label?, disabled? }`，位于左下角添加按钮之后。每个 `AgentComposerProviderOption` 可传入品牌 `icon`、`detail`、`badge` 和 `disabled`。宿主根据引擎切换对应的模型、推理与速度数据。
  - `composer.models`、`model` 与 `onModelChange` 配置模型选择器。用 `models[].label` 提供工具栏短名，用 `detail` 提供菜单说明。传入 `effort: { value, onChange }` 且当前模型提供 `efforts` 时显示推理列表。传入 `speed: { value, options, onChange }` 时显示速度子菜单，其中 `options[].fast` 控制闪电标记。只有模型时直接显示模型列表。
  - 模型选择器默认位于发送按钮左侧，使用紧凑组合菜单（`modelMenuVariant="afk"`）。用 `modelPickerPlacement="leading"` 恢复左侧位置，用 `modelMenuVariant="slider"` 启用推理滑块。速度子菜单由默认组合菜单样式提供。独立使用 `AgentComposer` 时可直接传入同名属性。
- **`Dropzone`** 的 `onDrop` 接收 `File[]`，`onReject` 接收含 `file` 和 `errors` 的拒绝记录。用 `loading` 暂停接收文件。
- **`FileUploadList`** 接收 `items: readonly AttachmentItem[]`。宿主处理传输并更新 `status`（`uploading`、`ready`、`error`）、0–100 的 `progress` 与 `error`。上传中无进度值时显示不定进度。`onRetry` 和 `onRemove` 回传附件及索引。
- **`AttachmentBar`、`Composer` 和 `AgentComposer`** 的 `attachments` 可混用附件文件名和 `AttachmentItem`，`onRetry(item, index)` 由宿主处理。图片可通过 `previewUrl` 提供预览。移除回调继续接收索引。
- **`Textarea`** 的 `footer` 也可用于默认变体。`showCount` 支持受控与非受控值，有 `maxLength` 时同时显示上限。`autoResize` 可配合 `maxRows` 限高。
- **`Breadcrumbs`** 项可提供 `href`、`onClick` 或 `icon`。`maxItems` 限制可见项数，含溢出菜单和当前项，最少为 2。**`Divider`** 可传 `label` 或 `children`，通过 `labelPosition` 对齐文字。

---

## 4. 四种标准页型拼装范式

**交互约定**

- `Table` 和 `DataTable` 都需要稳定的 `rowKey`。传入 `onRowClick` 后，用 Tab 进入数据行，用上下、Home、End、PageUp、PageDown 定位，Enter 或空格触发回调。焦点与业务选择相互独立，选中态由 `selectedRowKey` 控制。操作列用紧凑 `Button`，保留独立的无障碍名。
- 传 `selectedRowKeys` 和 `onSelectedRowKeysChange` 启用受控勾选。`selectionLabel` 提供行复选框的无障碍名称。表头全选和清空仅改当前 `data` 页，保留其他页的键。`density="compact"` 使用 32px 行高，默认 `comfortable` 为 40px。
- 业务筛选用 `Drawer description footer`。打开时从已应用筛选复制草稿，重置仅清理草稿，应用后更新结果并返回第一页。`DataTable footer` 可组合 `Pagination` 和选择统计，`ActionBar` 提供批量操作。
- `DataTableColumn<Row>` 的 `header` 是字符串，`width` 为像素数，默认 144、最小 80。首列标识记录、始终可见，`freezeFirstColumn={false}` 允许它随横向滚动移出。表头固定，行高 40px，`maxHeight` 默认 400、最小 120。单元格内放单行文本或紧凑操作，详情用 `Drawer`。默认内置列管理；用 `defaultColumnKeys` 指定初始顺序和可见列，跨会话持久化时传 `columnKeys` 与 `onColumnKeysChange`。只传受控值会隐藏管理入口。轻量搜索与下拉筛选直接传给 `toolbar` 插槽，与条数和「管理列」并入同一行，放入 `Card padding="none"` 时贴齐边界且不叠出双工具栏。
- `Segmented` 和切换内容作为同级放在同一容器。控件在工具栏里、内容跨层时，在最近的共同容器上加 `data-steady-switch-region=""`。为每个选项提供不同的 `value`。长分区直接用 `Tabs`。交付时在桌面和窄屏滚到底，用鼠标和键盘分别切换长短面板再切回，核对外层滚动、控件位置和焦点。

### A. 数据看板页（Dashboard）
`Theme` → `PageShell` → `PageHeader` → `FilterBar` → `StatGrid`（3–4 个 `StatCard`） → 双栏或单栏 `Card`（内嵌 `SeriesChart` / `DonutChart`） → `Card padding="none"`（内嵌 `Table` + `Pagination`）。

### B. 列表与筛选页（List & Detail）
`Theme` → `PageShell` → `PageHeader` → `FilterBar framed`（`SearchField` + `Select`/`Segmented` + `Drawer` 高级筛选） → `Card padding="none"`（`Table` + `Pagination`），空结果时显示 `EmptyState`。

### C. 配置与表单页（Settings / Form）
`Theme` → `PageShell maxWidth="narrow"` → `PageHeader` → 多个 `Card` 或 `Accordion` 分组（内含 `Input`、`NumberInput`、`Select`、`Switch`、`DatePickerInput`），表单提交中用 `LoadingOverlay` 锁定，结果用 `Toast` 或 `Alert` 提示。

### D. AI 对话与审查工作台（AI Workbench）
智能体对话首选 `AgentChat`（全宽或右侧窄栏 `density="compact"`），单独展示任务执行轨迹用 `AgentActivityTimeline` + `AgentToolCard`；完整桌面壳层可直接从 `@steady-ui/studio/templates` 复用 `DesktopSessionTemplate`、`ReviewTemplate`、`SettingsTemplate`，或组合 `DesktopShell`、`Sidebar`、`Approval`、`Review`。

---

## 5. 硬性审美红线（绝对禁止）

1. **禁止手写未定制的原生表单控件**：禁止出现裸 `<select>`、`<input type="checkbox">`、`<input type="range">`、`<input type="date">`。
2. **禁止自造第四种灰阶与硬编码色值**：背景和容器只能由组件或 `--cx-workspace-surface` / `--cx-card-surface` / `--cx-elevated` / `--cx-border` 驱动，禁止写死 `#1a1a1a`、`#222`、`#f5f5f5` 或随意加厚重 `box-shadow`。
3. **禁止给图表或状态条硬塞霓虹高饱和色**：直接使用内置色板与语义 `tone`，让明暗模式自动协调。
4. **禁止遗漏 `<Theme>`**：根部必须包 `<Theme theme="light" | "dark" preset="studio">`，否则深浅色变量、浮层 Portal 与字体平滑不会生效。
5. **禁止用裸 `<div className="card">` 绕开 `Card` / `StatCard`**：避免出现五花八门的圆角、内边距和标题字号。
6. **禁止在同屏堆叠多层 `Segmented` 灰胶囊**：顶层页面导航用下划线 `Tabs`，中层数据范围最多保留 1 组 `Segmented`，筛选条内的多维筛选用轻量无框按钮或 `Combobox` / `OptionMenu`（并传 `hideLabel`），单组简单筛选条不要加 `framed`。
7. **禁止用 `<Card>` 重复包裹自带外框的图表组件**：`SeriesChart`、`CompositeChart`、`MatrixChart`、`RankedChart` 等直接传 `title` / `subtitle` 渲染为顶层卡片，避免卡套卡与双标题。
8. **嵌入宿主白底/深底内容区时不要外包 `PageShell`**：`PageShell` 仅用于独立整页，嵌入已有容器时直接平铺在宿主画布上并保持统一左右留白，避免灰底断层。
9. **保持紧凑单行表头**：数据卡片与表格头部禁止将「卡片标题 + 副标题 + 筛选工具条 + 列头」层层堆叠拉高；短元信息（日期、条数、口径等）走 `Card` 的 `meta` 与标题同行，搜索/下拉筛选优先放进 `Card actions` 或 `DataTable toolbar` 同排展示；短表（默认 ≤ 10 行且无维度筛选）不额外渲染搜索栏。
10. **拒绝稀疏短行**：不要让只有寥寥几个字的副标题、日期摘要、口径说明、单个搜索框或辅助按钮独自占据一整行（显得粗糙且浪费纵向空间）；相关的短信息与轻量控件尽量合并到同一行内联排布，仅在内容超宽时自然换行。
11. **必须同时检验明暗主题与窄屏布局**：窄屏（如 390px）下不出现横向溢出、文字挤压状态点或操作按钮错位。
