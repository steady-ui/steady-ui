# @steady-ui/studio（Steady UI Studio）

组件图鉴与独立包共用 **`packages/studio/src` 一份源码**。`dist/` 为生成产物，修改组件时请编辑 `packages/studio/src/`。下游 AI / Agent 消费请直接阅读同目录的 [AI-GUIDE.md](AI-GUIDE.md)。

## 按需加载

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

### 路由与分组

生产构建保留 ES 模块边界。用具名导入选择组件，配套引入所用入口的样式。单一业务页可选 `button`、`core`、`charts`、`finance`、`editor` 或 `agent`。跨多个入口组合时可直接引入一次 `@steady-ui/studio/styles.css`。分入口 CSS 依赖同包的 `dist/base.css`，请让打包工具解析相对路径。

```tsx
import { lazy, Suspense } from 'react'
import type { AgentChatProps } from '@steady-ui/studio/agent'

const Chat = lazy(async () => {
  const [agent] = await Promise.all([
    import('@steady-ui/studio/agent'),
    import('@steady-ui/studio/agent/styles.css'),
  ])
  return { default: agent.AgentChat }
})

export function ChatPane(props: AgentChatProps) {
  return <Suspense fallback={null}><Chat {...props} /></Suspense>
}
```

将 `ChatPane` 放在实际使用时才挂载的路由或面板中。Agent 内部只使用固定图标，差异视图在展示补丁时加载。动态 `Icon` 和 `icons` 含完整图标库，图标浏览器等低频功能可通过 `import('@steady-ui/studio/icons')` 延迟加载，并使用全量样式。

### 单个按钮和常用图标

```tsx
import { Theme, IconButton } from '@steady-ui/studio/button'
import { SearchIcon } from '@steady-ui/studio/icons/common'
import '@steady-ui/studio/button/styles.css'

export function Find({ open }: { open: () => void }) {
  return <Theme><IconButton label="搜索" icon={<SearchIcon size={16} />} onClick={open} /></Theme>
}
```

`/button/styles.css` 已包含图标样式。单独使用图标时引入 `@steady-ui/studio/icons/styles.css`。固定图标名可在 `components.json` 的 `modules["./icons/common"]` 中查询。需要运行时按名称选择任意图标时使用 `/icons`。

### 代码差异

```tsx
import { DiffView, parsePatch } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export function Patch({ open, patch }: { open: boolean; patch: string }) {
  if (!open || !patch.trim()) return null
  const file = parsePatch(patch, { maxFiles: 1 })[0]?.metadata
  return file ? <DiffView fileDiff={file} mode="unified" wrap /> : <pre>{patch}</pre>
}
```

`parsePatch` 是同步解析函数。`DiffView` 和 `Review` 在首次挂载时加载渲染引擎，面板关闭时请避免仅用 CSS 隐藏已挂载的组件。服务端首屏可能先显示加载提示。部署时让旧页面引用的异步分块在更新后仍可访问。

## 构建与安装

在 `workbench` 执行：

```sh
npm ci
npm run build:steady-ui
npm run pack:steady-ui
```

生成 `packages/studio/steady-ui-studio-0.44.0.tgz`。在 React 19.2 或更高的 19.x 项目安装它：

```sh
npm install /path/to/steady-ui-studio-0.44.0.tgz
```

React 与 ReactDOM 由消费项目提供；其余运行依赖由包声明。消费项目不依赖本仓库图鉴、技能目录或任何本机路径。

```tsx
import { useState } from 'react'
import { Theme, Badge, Composer } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export function App() {
  const [text, setText] = useState('')
  return <Theme theme="light">
    <Badge tone="success">原有用法</Badge>
    <Badge variant="catalog">新增原版变体</Badge>
    <Composer value={text} onChange={setText}
      model="one" models={[{ id: 'one', label: '我的模型' }]}
      onModelChange={() => {}} onStop={() => {}}
      onSend={submission => console.log(text, submission.gesture)} />
  </Theme>
}
```

## 扩展语言包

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

## 选择入口

完整工作台可继续用根入口及 `@steady-ui/studio/styles.css`。独立页面可按下表选取一个入口，配套样式从相同路径的 `/styles.css` 导入。多入口混用时可只加载一次完整样式。

| 路径 | 适用内容 |
| --- | --- |
| `@steady-ui/studio/core` | 按钮、常用输入、选择、表单、数字输入与分段控件 |
| `@steady-ui/studio/charts` | 通用图表。行情与投研组件仍支持 `/finance` |
| `@steady-ui/studio/editor` | 编辑器、输入区与附件 |
| `@steady-ui/studio/agent` | 会话、工具调用、网页检索、额度卡和模型选择 |

这四个入口均导出 `Theme` 和 `Provider`。可用 `@steady-ui/studio/components.json` 查询具体导出、Props 和示例。元数据供开发期查阅，无需打进客户端。

## 表格选择

通过 `Provider locale="en-US"` 切换内置的表格、列管理、分页、日期和上传等提示。切换时保持组件挂载，保留输入、筛选和勾选状态。自定义列名、内容与校验消息由业务项目传入。

分组、可变行高和服务端分页用 `Table` 与 `Pagination`。对已经加载到客户端的长列表，`DataTable` 按 40px 单行显示，只挂载可见行及缓冲区。它固定表头和首列，通过管理列菜单调整显隐与顺序。宿主提供稳定的 `rowKey`，负责排序、筛选和选中状态。列配置、快捷键与跨会话保存见 [AI-GUIDE](AI-GUIDE.md)。

## 折叠组

新增的通用组件可直接从 `@steady-ui/studio` 导入，并加载 `@steady-ui/studio/styles.css`。

| 组件 | 常用参数 |
| --- | --- |
| `TagsInput` | `suggestions` 提供建议，`value` 和 `onChange` 管理标签。Enter 添加，支持粘贴逗号、分号、顿号或换行分隔的多个标签。 |
| `Progress` | `value` 和 `max` 表示已完成数量和总量，`value={null}` 表示进度未知。 |
| `RingProgress` | `sections` 按顺序拼成一圈，每段为 0–100 的百分数，累计最多 100。省略 `color` 时沿用 Studio 分类色板，`tooltip` 可用鼠标或键盘查看，`label` 放在圆心。 |
| `SemiCircleProgress` | `value` 为 0–100 的百分数。用 `orientation` 控制弧线朝向、`fillDirection` 控制起点，`labelPosition` 控制数值位置。 |
| `Spoiler` | 内容超过 `maxHeight` 才出现展开按钮。用 `initialState` 初始化，或传 `expanded` 和 `onExpandedChange` 管理状态。 |
| `ActionBar` | 用 `open` 和 `count` 反映列表选择。将批量按钮传给 `actions`，关闭按钮与 Esc 共用 `onClear`。默认固定在视口底部，`embedded` 放入内容流。 |
| `LoadingOverlay` | `visible` 控制显示状态，`label` 描述当前操作。显示期间内容保持原位并暂停交互。 |
| `Breadcrumbs` | `items` 由有序的 `{ label, href? }` 项组成，最后一项是当前页。 |
| `TreeSelect`、`Cascader` | `options` 接收有 `value`、`label` 和可选 `children` 的数据。所有节点的 `value` 需唯一。选择末级项时回调收到该节点的值，清空后收到 `null`。 |
| `Splitter` | `first`、`second` 传入两块内容，`value` 是第一块内容的百分比，`min`、`max` 限制调整范围。垂直分栏需给容器设置高度。 |
| `ScrollArea` | 给容器传 `height` 或 `maxHeight`，用 `axis` 指定滚动方向。通过 `ref` 获取原生滚动节点，也可监听 `onScrollPositionChange`。 |
| `Scroller` | 用 `children` 传入一排内容。横向滚动可用方向按钮或原生滚动，`scrollAmount` 可指定每次按钮移动的像素数。 |
| `DataList` | `items` 接收含 `label` 和 `value` 的对象，可传文本、数值或 React 元素。用 `orientation` 切换排列方式。 |

本版的流程、查阅和紧凑输入组件也从根入口导出。

| 组件 | 接入方式 |
| --- | --- |
| `Timeline`、`Stepper`、`TableOfContents` | 使用业务数据传入阶段或标题。目录用标题的 DOM ID 建立跳转，可用 `scrollRoot` 绑定内部滚动区域。 |
| `HoverCard`、`OverflowList`、`NumberFormatter` | 用 `trigger` 和内容组装说明浮层。列表根据可用宽度折叠。数字格式使用 `Intl.NumberFormat` 的 locale 和 options。 |
| `Chip`、`Toolbar`、`Fieldset` | Chip 可作复选或单选。Toolbar 集中相关操作并支持方向键。Fieldset 使用原生字段分组。 |
| `Pill`、`PillsInput`、`ComboboxPopover` | Pill 可提供移除动作。PillsInput 把标签与标准输入事件组合。ComboboxPopover 从紧凑按钮打开搜索选择。 |

| 组件 | 文件与凭据字段 |
| --- | --- |
| `FileInput` | 单选用 `File \| null`，多选设置 `multiple` 并传 `File[]`。支持 `value`、`defaultValue` 和 `onChange`。用 `name` 和 `required` 参与原生表单及 `FormData`。 |
| `FileButton` | 把渲染函数收到的触发属性应用到按钮。选中文件后回调收到文件或文件列表，取消选择保留调用方已有的附件。 |
| `PasswordInput` | 沿用 `Input` 的 `value`、`name`、`help`、`error` 和 `autoComplete`。用 `visible` 和 `onVisibilityChange` 控制显隐，也可使用内置状态。 |
| `Dropzone` | 文件选择和拖放共用校验。`accept` 接收扩展名或 MIME 类型，`maxSize` 以字节为单位。默认单选，设置 `multiple` 后可同时接收多个文件。`onDrop` 收到通过校验的文件，`onReject` 收到拒绝记录。 |
| `JsonInput` | 使用 `value` 和 `onChange` 受控，或用 `defaultValue` 初始化。失焦检查语法，`formatOnBlur` 可同时整理缩进。格式化保留键和值的原始内容。用 `autosize`、`minRows`、`maxRows` 控制编辑区高度。 |
| `PinInput` | 默认 6 位字母或数字。仅数字用 `type="number"`，用 `mask` 隐藏字符。首格默认启用系统验证码自动填充，可用 `oneTimeCode={false}` 关闭。支持粘贴和方向键，填满并改动时触发 `onComplete`。 |
| `Rating` | 默认 5 颗星，用 `fractions={2}` 开启半星选择。用 `value` 和 `onChange` 受控，或用 `defaultValue` 初始化。编辑时用方向键更改评分，展示评分用 `readOnly`。 |
| `JsonViewer` | `data` 接收对象、数组或标量。默认展开两层，支持逐节点展开、全部折叠和复制。 |
| `Highlight`、`Mark`、`Kbd` | 用 `Highlight` 忽略大小写匹配关键词，用 `Mark` 标记指定文段，用 `Kbd` 展示快捷键。 |

`Accordion` 和 `AccordionItem` 从 `@steady-ui/studio` 导入。默认单开，设置 `multiple` 后可以同时展开多项。用 `defaultValue` 初始化，或用 `value` 和 `onChange` 控制展开项。标题支持方向键和 Home、End 导航，Enter 或空格展开。折叠时会保留面板中的表单输入。

```tsx
import { Accordion, AccordionItem, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Accordion label="回测说明" defaultValue="cost">
      <AccordionItem value="cost" title="成交成本">按单边费用计入回测。</AccordionItem>
      <AccordionItem value="benchmark" title="对照基准">采用沪深 300。</AccordionItem>
    </Accordion>
  </Theme>
}
```

## 自动补全

`Autocomplete` 从 `@steady-ui/studio` 导入。传入字符串建议或 `{ value, label?, disabled? }`。筛选建议时会匹配标签和提交值。输入任意文本都会触发 `onChange`，选择建议时提交它的 `value`。Esc 关闭建议并保留文本。

```tsx
import { useState } from 'react'
import { Autocomplete, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [query, setQuery] = useState('')
  return <Theme windowType="browser">
    <Autocomplete label="筛选标的" placeholder="名称或代码" value={query} onChange={setQuery}
      options={[{ value: 'XH', label: '星河科技 · XH' }, { value: 'SL', label: '松岭能源 · SL' }]} />
  </Theme>
}
```

## 桑基图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `SankeyChart`。传入 `data.nodes` 和 `data.links`。节点用唯一的 `id` 和显示名 `label` 定义，连线用 `source`、`target` 引用节点 ID，`value` 表示流量。节点层级自动计算，连线宽度使用同一流量刻度。`color` 可配置节点或连线颜色。

明细列出每条连线的数值，以及它在来源节点全部有效流出中的比例。零值保留在明细中，累计流出为零时比例显示「—」。负数、缺失和非有限值按缺失处理。图形布局适用于有向无环数据，检测到循环时仍可查看明细。引用未知节点的连线会跳过。

```tsx
import { SankeyChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = {
  nodes: [{ id: 'visit', label: '访问' }, { id: 'signup', label: '注册' }, { id: 'exit', label: '未注册' }],
  links: [
    { source: 'visit', target: 'signup', value: 400 },
    { source: 'visit', target: 'exit', value: 600 },
  ],
}

export default function Example() {
  return <Theme windowType="browser">
    <SankeyChart title="产品转化" valueLabel="用户数" data={data} />
  </Theme>
}
```

## 旭日图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `SunburstChart`。用 `children` 描述层级，在叶子节点填写 `value`。分支节点汇总其子节点。顶层占比以全图总值为分母，其他节点以直属父节点为分母。外环在父节点的扇区内细分，可用 `color` 为任意节点配置颜色。表格保留零值和缺失值，也支持用键盘选中可绘制的节点。

```tsx
import { SunburstChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
  { label: '权益类', children: [
    { label: '沪深300ETF', value: 36 },
    { label: '中证500ETF', value: 24 },
  ] },
  { label: '固定收益类', children: [
    { label: '国债ETF', value: 21 },
    { label: '信用债ETF', value: 9 },
  ] },
]

export default function Example() {
  return <Theme windowType="browser">
    <SunburstChart title="持仓分布" valueLabel="市值（万元）" data={data} />
  </Theme>
}
```

## 华夫图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `WaffleChart`，传入 `{ label, value, color? }`。默认网格为 10 行 × 10 列，可用 `rows`、`columns` 分别设置 1–40。先按占比分配完整方格，再按小数余量分配剩余方格。图例保留原始数量，百分比由原始数值计算。

零值保留在表格里。缺失、负数和非有限值以「—」显示。没有正数时，网格显示为空，百分比也显示「—」。

```tsx
import { WaffleChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
  { label: '盈利', value: 137, color: '#c56861' },
  { label: '持平', value: 18, color: '#8c94a2' },
  { label: '亏损', value: 95, color: '#399789' },
]

export default function Example() {
  return <Theme windowType="browser">
    <WaffleChart title="策略交易结果分布" valueLabel="交易笔数" data={data} />
  </Theme>
}
```

## 仪表盘

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `GaugeChart`。`min` 和 `max` 定义固定刻度，默认 0–100，也可用 `ticks` 指定刻度位置。每个 `sections` 条目包含上界 `value`、名称 `label` 和可选的 `color`。指针与中央读数显示当前值，区间名称在读数下方。

分界值归入右侧区间，刻度最大值归入覆盖它的最后一段。刻度内的未覆盖部分使用背景色。超出刻度时保留原始读数并显示「超出刻度」，缺失或非有限值显示「—」。

```tsx
import { GaugeChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const sections = [
  { value: 95, label: '异常', color: '#cb6964' },
  { value: 98, label: '需关注', color: '#c88c3f' },
  { value: 100, label: '健康', color: '#3b9c89' },
]

export default function Example() {
  return <Theme windowType="browser">
    <GaugeChart title="产品服务健康度" value={99.3} min={90} max={100} unit="%"
      ticks={[90, 95, 98, 100]} sections={sections} />
  </Theme>
}
```

## 子弹图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `BulletChart`。`value` 指定实际值，`target` 指定目标线，`ranges` 中的 `value` 指定每段上界。区间按上界从小到大排列，后一段从前一段上界开始。每段可设置 `label` 和 `color`。刻度涵盖零、实际值、目标和所有区间边界。可用 `min`、`max` 留出更多空间。实际值可为负，缺失或非有限的读数显示「—」。

```tsx
import { BulletChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const ranges = [
  { value: 0, label: '亏损' },
  { value: 10, label: '未达标' },
  { value: 15, label: '达标' },
]

export default function Example() {
  return <Theme windowType="browser">
    <BulletChart title="策略收益达标" value={11.4} target={10} min={-5} unit="%" ranges={ranges} />
  </Theme>
}
```

## 径向柱图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `RadialBarChart`。默认 `variant="rings"`，传入 `{ label, value, color? }`，各环从顶部起步，由外向内排列。共用上限取 `max` 与有效值中的较大值，全零时使用 1。单项指定的 `max` 或 `target` 优先。原 `semiCircle` 改为 `variant="semi"`。

用 `variant="segmented"` 将同单位指标放在一条半环上。各段按正目标值分配弧长，超额时图形封顶，明细保留真实值。缺失或负数显示「—」，目标无效的项不进入合计。悬停或聚焦预览，点击或按回车、空格锁定，再次选择或按 Esc 解除。可用 `selectedIndex` 和 `onSelectionChange` 控制锁定项，索引从 0 开始，`null` 表示无锁定。

```tsx
<RadialBarChart title="任务进度" variant="segmented" unit="项"
  data={[{ label: '复核', value: 12, target: 16 }, { label: '归档', value: 6, target: 8 }]} />
```

```tsx
import { RadialBarChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
  { label: '趋势动量', value: 92.5 },
  { label: '质量低波', value: 81 },
  { label: '均衡配置', value: 100 },
]

export default function Example() {
  return <Theme windowType="browser">
    <RadialBarChart title="策略目标达成率" data={data} max={100} unit="%" valueLabel="达成率" />
  </Theme>
}
```

## 雷达图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `RadarChart`。每一行是一个维度，按原顺序从顶部顺时针排列。`dimensionKey` 指定维度字段，`series` 指定各组的数值字段和图例。各维度共用零起点与上限。未指定 `max` 时以当前数据的最大值为上限，全零数据使用 1。实际值超过 `max` 时刻度会扩大。负值、缺失和非有限值留空，相邻有效值之间才连线。

```tsx
import { RadarChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
  { metric: '收益潜力', growth: 92, steady: 68 },
  { metric: '抗回撤', growth: 55, steady: 88 },
  { metric: '收益稳定', growth: 63, steady: 91 },
]

export default function Example() {
  return <Theme windowType="browser">
    <RadarChart title="策略评分" data={data} dimensionKey="metric" max={100} unit="分"
      series={[{ key: 'growth', label: '趋势动量' }, { key: 'steady', label: '质量低波' }]} />
  </Theme>
}
```

## 柱线组合图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `CompositeChart`。横轴按业务数据的行顺序排列。每个序列用 `key` 选择数值字段，用 `mark` 指定柱或线。序列默认共用左轴，指定 `axis: 'right'` 后单独计算右轴。含柱形的轴总是包含零，折线遇到缺失值会断开。

```tsx
import { CompositeChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
  { quarter: 'Q1', revenue: 62, growth: -4 },
  { quarter: 'Q2', revenue: 78, growth: 8 },
]

export default function Example() {
  return <Theme windowType="browser">
    <CompositeChart title="营收与同比增速" data={data} xKey="quarter" series={[
      { key: 'revenue', label: '营收', mark: 'bar', unit: '亿元' },
      { key: 'growth', label: '同比增速', mark: 'line', axis: 'right', unit: '%' },
    ]} />
  </Theme>
}
```

## 漏斗图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `FunnelChart`。按流程顺序传入 `{ label, value, color? }`。每行列出数量及「本步 ÷ 上一步」的转化率，阶段增加时可以超过 100%。首步、上一步为零或相邻任一步缺数时，转化率显示「—」。负数和非有限值按缺失处理，阶段保留在原位。

```tsx
import { FunnelChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const stages = [
  { label: '访问', value: 1000 },
  { label: '注册', value: 400 },
  { label: '激活', value: 300 },
]

export function Conversion() {
  return <Theme windowType="browser">
    <FunnelChart data={stages} label="用户转化" valueLabel="用户数" />
  </Theme>
}
```

## 日历热图

`CalendarHeatmap` 可从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入。用 `month="YYYY-MM"` 查看自然月。传 `startDate` 和 `endDate` 可按周列展示两端均包含的跨月或全年区间。如果同时指定 `month`，省略的端点采用该月边界。日期和数据键都使用 `YYYY-MM-DD`。颜色深浅按可见日期中数值的最大绝对值计算，可用 `color` 和 `negativeColor` 区分正负。已记录的 0 可以选中。区间内的缺失日期可通过方向键查看「未记录」状态。

`variant="rings"` 将日期按月分组，支持连续滚动。用 `target` 设置每日默认目标，也可以在记录中单独指定。达标天数只统计实际值有效且目标大于零的日期。零值绘制空轨道，缺失记录不画环，超额完成时读数保留真实百分比。方向键可跨月查值，回车或点击选日。`day` 与 `onDayChange` 可联动外部明细。

```tsx
<CalendarHeatmap variant="rings" label="每日复核目标" startDate="2028-02-28" endDate="2028-03-01"
  weekStartsOn={1} target={8} data={{ '2028-02-28': 0, '2028-02-29': 6, '2028-03-01': { value: 12, target: 10 } }} />
```

```tsx
import { CalendarHeatmap, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const activity = { '2026-02-02': 3, '2026-02-03': 8, '2026-02-04': 0, '2026-02-05': null }

export function Activity() {
  return <Theme windowType="browser">
    <CalendarHeatmap month="2026-02" data={activity} label="每日活动次数" formatValue={v => v + ' 次'} />
  </Theme>
}
```

独立使用时组件维护选中日期。传 `day`、`onDayChange` 可将选日交给宿主，传 `withMonthLabel={false}` 可共用外部月份标题。若某天确有记录、数值仍待补，可传 `{ value: null, fields: [{ label: '记录', value: '待补充' }] }`，保留选日和查看详情的能力。收益日历使用此形式表示统计起点和待补记录。

## 饼图和环形图

从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入 `PieChart` 和 `DonutChart`。两者共用 `{ label, value, color? }` 数据，百分比按有限正值之和计算。零值、负数和缺失值不参与占比，全部无效时显示「暂无占比数据」。默认显示类别、数值和占比明细。需要共用图例时设置 `withLegend={false}`。环形图可用 `thickness` 调整环宽，`chartLabel` 指定中心文字。

```tsx
import { DonutChart, PieChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const holdings = [{ label: '股票', value: 60 }, { label: '国债', value: 40 }]

export function Holdings() {
  return <Theme windowType="browser">
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
      <PieChart data={holdings} label="持仓占比饼图" />
      <DonutChart data={holdings} label="持仓占比环形图" chartLabel="2 类资产" />
    </div>
  </Theme>
}
```

## 迷你走势图

`Sparkline` 可以从 `@steady-ui/studio` 或 `@steady-ui/studio/finance` 导入。按时间顺序传入数值，缺失的位置保留为 `null` 或 `undefined`。孤立的观测显示为点，空数组或全部缺失时显示横杠。默认尺寸为 56 × 26，可用 `width`、`height`、`color` 和 `strokeWidth` 调整。用 `label` 为有信息含义的走势图提供读屏说明。

```tsx
import { Sparkline } from '@steady-ui/studio'

export function VisitsTrend() {
  return <Sparkline data={[24, 28, null, 32, 37]} label="近五日访问量，从 24 升至 37，第三日缺数" />
}
```

## 单独使用金融组件

金融图表、股票行情、投资分析组件和 `Theme` 都可以从 `@steady-ui/studio/finance` 导入。只用这些组件的页面加载 `steady-ui/finance/styles.css` 即可。已经全局加载 `@steady-ui/studio/styles.css` 的应用可以共用全库样式。

已计算好累计收益率与基准收益率的页面可从 `@steady-ui/studio/return-curve` 导入 `ReturnCurve`，并加载 `@steady-ui/studio/return-curve/styles.css`。组件按输入顺序绘制百分比，空值断线，查值索引由宿主管理。

```tsx
import { CashFlow, Theme } from '@steady-ui/studio/finance'
import '@steady-ui/studio/finance/styles.css'

export default function App() {
  const data = [{ label: 'Q1', operating: 5, investing: -2, financing: 1 }]
  return <Theme theme="light" windowType="browser"><CashFlow data={data} /></Theme>
}
```

在 `workbench` 运行 `npm run pack:steady-ui` 和 `npm run measure:steady-ui-finance`，可以在同一个独立 React 项目里比较两个入口的生产构建 gzip 字节数。

## 组件层级

| 图鉴层级 | 何时使用 | 导入 |
| --- | --- | --- |
| 基础控件 | 自己组合输入、按钮、弹窗与内容展示 | `import { Button, Input } from '@steady-ui/studio'` |
| 通用图表 | 自定义数据、指标、单位与图形 | `import { SeriesChart, MatrixChart } from '@steady-ui/studio'` |
| 业务组件 | 已有持仓、回测、会话等业务数据和交互 | `import { RiskReturn, Drawdown } from '@steady-ui/studio'` |
| 页面模板 | 直接接入完整工作台 | `import { StockWorkspaceTemplate } from '@steady-ui/studio/templates'` |

在应用入口加载一次 `@steady-ui/studio/styles.css`，用 `Theme` 包住图表。序列图按输入顺序排列横轴，序列按字段名取值，支持 `line`、`bar`、`area` 和空值断点。

```tsx
import { SeriesChart } from '@steady-ui/studio'

export function Orders() {
  return <SeriesChart title="订单与发货" xKey="week"
    data={[{ week: '第 1 周', orders: 54, shipped: 48 }, { week: '第 2 周', orders: 81, shipped: 72 }]}
    series={[{ key: 'orders', label: '下单', mark: 'bar', unit: '单' },
             { key: 'shipped', label: '发货', mark: 'line', unit: '单' }]} />
}
```

| 通用组件 | 数据契约 | 已有业务用例 |
| --- | --- | --- |
| `SeriesChart` | 记录数组、横轴字段、数值序列 | 净值、回撤、现金流 |
| `RankedChart` | 有序的标签与数值，可显示占比 | 持仓配置、板块涨跌 |
| `MatrixChart` | 列标签与逐行数值，支持连续或正负色阶 | 相关性、月度收益 |
| `ScatterChart` | 数值 x、y，可选分组和气泡大小 | 风险收益 |
| `HistogramChart` | 原始数值、箱数和单位 | 收益分布 |
| `WaterfallChart` | 顺序排列的总量或增减项 | 利润瀑布 |
| `TreemapChart` | 标识、分组、面积权重、着色数值和选择回调 | 市场热力图 |

## 可搜索的单选与多选

从 `@steady-ui/studio` 导入 `Combobox` 或 `MultiSelect`，加载 `@steady-ui/studio/styles.css`。两者接收 `label` 和 `options`。每个选项提供唯一的字符串 `value`、显示用的 `label` 和可选的 `disabled`。输入文字按标签搜索，方向键移动，Enter 选择，Esc 关闭列表。

`Combobox` 的 `value` 是选项值或 `null`，`MultiSelect` 的 `value` 是选项值数组。用 `value` 和 `onChange` 让宿主控制结果，也可用 `defaultValue` 设置初值。清空搜索只恢复候选列表，已选标签继续参与筛选。选中同一项或点击标签的移除按钮可取消多选。

## 表格与分页

从 `@steady-ui/studio` 导入 `Table`、`Pagination` 和可选的 `TableColumn<Row>` 类型，加载 `@steady-ui/studio/styles.css`。两者可单独使用。

`Table` 接收 `caption`、`data`、`rowKey` 和 `columns`。每列用稳定的 `key`、表头 `header` 和 `render(row)` 定义内容，首列是行标题。可用 `groupBy(row)` 分组，`emptyText` 自定义空状态。需要排序时，宿主传入已排序的行，并给相应列设置 `onSort` 和 `sortDirection`。

`Pagination` 的 `total` 是总页数，页码从 1 开始。受控用法传 `value` 和 `onChange`，非受控用法可传 `defaultValue`。总页数为 0 时隐藏控件。换页回调只由用户操作触发。宿主负责切片或请求数据，筛选时应同步重置或收拢自己的页码。

## 散点图与命名

主入口、`@steady-ui/studio/icons` 和 `@steady-ui/studio/templates` 都提供无前缀名称。比如 `Button`、`Icon` 和 `StockWorkspaceTemplate`。已有 `SteadyButton`、`SteadyIcon` 和 `SteadyStockWorkspaceTemplate` 等导入仍指向相同的组件。业务项目与其他库出现重名时，可以在导入处用 `as` 命名。

```tsx
import { RiskReturn, ScatterChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const stocks = [
  { name: '星河软件', sector: '软件', pe: 38, growth: 26, marketCap: 420 },
  { name: '北辰装备', sector: '制造', pe: 12, growth: -5, marketCap: 85 },
]

export function Analysis() {
  return <Theme theme="light" windowType="browser">
    <ScatterChart title="估值与营收增长" data={stocks} labelKey="name" groupKey="sector"
      xAxis={{ key: 'pe', label: '市盈率', unit: '倍' }}
      yAxis={{ key: 'growth', label: '营收增长率', unit: '%' }}
      size={{ key: 'marketCap', label: '市值', unit: '亿元' }} />
    <RiskReturn data={[{ label: '组合 A', volatility: 14, annualReturn: 8 }]} />
  </Theme>
}
```

`labelKey` 指定点名，`groupKey` 可省略。两轴及气泡的 `key` 从数值字段中选择，允许字段为 `null` 或缺省。气泡按非负数值缩放面积，省略 `size` 时使用固定圆点。坐标缺失的观测保留在数据表中。已有的 `{ label, x, y, group?, size? }` 标准点继续配合原有轴配置及可选的 `sizeLabel`、`sizeUnit` 使用。

## 在看板中使用 K 线联动图

在应用入口导入一次样式，在看板外层设置主题。每个 `StockChart` 接收一只股票，跟随所在分栏宽度。传入新股票时保留已选技术指标，并清除上一个标的的查值位置。

```tsx
import { StockChart, Theme, type StockHistory } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export function QuotePanel({ stock }: { stock: StockHistory }) {
  return <Theme theme="dark"><StockChart stock={stock} /></Theme>
}
```

`stock` 包含 `symbol`、`name` 和三组按交易所当地日期（YYYY-MM-DD）标记的数据。每根 `candles` 提供 `day/open/high/low/close/volume`，每个 `macd` 提供 `day/dif/dea`，每个 `rsi` 提供 `day/value`。指标由宿主提供，暂缺时传空数组或空值，图表会按日期对齐。通过 `currency` 和 `volumeUnit` 指定价格、成交量单位。

与成交明细联动时，宿主用一个交易日驱动图表和列表。记录按钮调用 `setDay(trade.day)`，图表通过 `onDayChange` 回传点选或键盘选中的日期。

```tsx
import { useState } from 'react'
import { StockChart, Theme, type StockHistory } from '@steady-ui/studio/finance'
import '@steady-ui/studio/finance/styles.css'

export function TradePanel({ stock, trades }: {
  stock: StockHistory
  trades: { id: string; day: string; time: string; shares: number }[]
}) {
  const [day, setDay] = useState(trades[0]?.day)
  return <Theme windowType="browser">
    <StockChart stock={stock} day={day} onDayChange={setDay} />
    {trades.map(trade => <button key={trade.id} onClick={() => setDay(trade.day)}>
      {trade.day} {trade.time}
    </button>)}
    <ul>{trades.filter(trade => trade.day === day).map(trade =>
      <li key={trade.id}>{trade.time} · {trade.shares} 股</li>
    )}</ul>
  </Theme>
}
```

鼠标悬停只临时查值，移开后标线回到选中日。方向键逐日选择，Home / End 选择首末交易日。仅传 `onDayChange` 时，图表自行保存选择。传入的 `day` 若不在当前标的的交易日序列内，图表不显示选中标线。

需要整页自选工作台时，从 `@steady-ui/studio/templates` 导入 `StockWorkspaceTemplate`，传入 `stocks={histories}`。省略 `stocks` 可直接体验内置模拟行情。

所有公开入口均提供无前缀短名（如 `Button`、`Theme`），并保持 `Steady*` 前缀导出兼容。

新增共享部件仍从同一入口导入：`DialogHeader/Body/Section/Footer/FormRow/FieldStack`、`Collapsible`、`SidebarSection/SectionFooter`。通用弹窗通过 `headerProps` 提供源码头部的图标、加载态、标题/副标题尺寸和色调；正文布局部件也可用于调用方的表单与弹窗组合。

`DeleteDialog` 保留原 `onConfirm` 用法，并支持批量、异步删除：

```tsx
<DeleteDialog open={open} onOpenChange={setOpen}
  threads={selectedThreads}
  deleteConversation={thread => host.deleteConversation(thread.hostId, thread.threadId)}
  onDeleted={refreshThreads}
  onNotice={notice => host.showNotice(notice)} />
```

删除请求按顺序执行；等待期间阻止重复提交和关闭，部分失败后只重试失败项。`onNotice` 交给宿主呈现通知，`restoreActiveComposer` 可恢复宿主编辑器焦点。旧 `title` 参数继续接受，但确认文案按原版源码使用通用聊天警告。侧栏分组的原生上下文菜单通过 `wrapContextMenuHeader` 接入。

`Collapsible` 保留源码的 Activity 与 keepMounted 两条分支，支持内容尺寸变化、内容 key、间距和动态效果。`reducedMotion` 可接入宿主偏好，省略时跟随系统。当前已有结束状态和生命周期的原版对照；动画中间帧的完整时序验收仍在缺口清单中。

图标和整页模板有独立入口，避免普通组件加载整份图标表：

```tsx
import { Icon, getIconSvg } from '@steady-ui/studio/icons'
import { SessionTemplate, DesktopSessionTemplate, ReviewTemplate, SettingsTemplate } from '@steady-ui/studio/templates'
```

模板包含原有合成数据和演示行为。生产项目通常使用组件入口并提供自己的状态与服务。

`<DesktopSessionTemplate initialTheme="dark" />` 是桌面会话工作台示例，提供侧栏、输入框、模型选择、审批、变更摘要与上下文面板；也可传 `initialTheme="light"`。业务回调和数据的接入位置可参考源码目录 `packages/studio/src/templates/desktop-session.tsx`，不需要另一套组件实现。

`Settings` 的 `platform` 默认为 `macOS`；`openTargets` 由宿主提供 `{ value, label }[]`，为空时显示不可用状态。Windows 的 `terminalShells` 用于提供已发现的 Shell。`host.fonts` 提供字体家族及真实的 `family/fullName/postscriptName` 样式；`host.onCommit` 串行保存并在失败后恢复已保存快照。系统目录、许可、声音等通过对应宿主回调提供。`sections` 支持账户、连接等宿主设置页面，组件不伪造后端服务。

设置子件也可独立组合：`SettingsValueRow` 提供默认/紧凑值布局，`SettingsHint` 和 `SettingsPlaceholder` 提供原版文字角色；`SettingsActionRow` 提供按钮或 `href` 链接、独立 `actions` 与 `trailing` 槽，路由由可选 `renderLink` 接入。`SettingsRadio` 保留原生 `input[type=radio]`，支持 `default/form/inline`、`radio/checkmark` 和受控选中状态；同一组应传相同 `name` 和不同 `id`。这些子件和完整设置面板使用同一份维护源码。

主题编辑包含明暗模式、29 套内置预设数据、颜色、字体、高级对比度和窗口透明度、主题字符串导入导出。`Theme` 可传 `chromeTheme`；自定义变量也会传到菜单和弹窗的 Portal。高级重置保留视觉主题和界面字体。所有图标（Lucide ISC）、配色和 token 数据均随包独立分发，无外部私有依赖。

`Review` 和 `DiffView` 共用 `@pierre/diffs`，支持完整文件、patch metadata，以及旧的 `lines` 输入适配。可使用 `parsePatch` 解析带引号路径、多 hunk、重命名、二进制和子模块；评论回调保留原参数并补充 side/endLine。`DesktopShell` 和 `ChangeSummary` 是模板复用的外壳与变更卡片，也可从主入口直接使用。

## 架构说明

- `Badge` 提供 25 个语义 `variant`；不传 `variant` 时，`tone`/`outline` 行为保持兼容。类型为 `BadgeVariant`，列表为 `badgeVariants`。
- `Sidebar` 复用 `SidebarItem` 行组件，支持分组、折叠、未读/状态标记、禁用项与删除回调。
- 富文本编辑器内置 IME 组合输入守卫和卸载清理，支持代码块、列表、mention、插件、选区、历史及提交回调。
- `Theme` 为独立接入提供主题边界，并将显式主题传给菜单、对话框、模型列表等 Portal。`.cx-theme` / `.dark` 用法继续兼容。

## 验证

```sh
npm test
npm run pack:steady-ui
npm run check:steady-ui-package -- ../packages/studio/steady-ui-studio-0.44.0.tgz
npm run check:steady-ui-usage -- --browser
```

独立消费测试会在临时项目安装 tarball、检查 Bundler / NodeNext 严格 TypeScript 类型、执行 Vite 生产构建，并在浏览器中验证富文本、附件、模型、侧栏、主题和焦点行为。

主题统一由公开的 `Theme` 提供。省略 `chromeTheme` 和传入自定义主题都走同一个解析器，弹层继承相同的颜色、字体、字号与预设。桌面默认 UI 字号 14、代码字号 12、正文字重 430，不随浏览器宽度漂移。

```tsx
import { Theme, Composer } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

<Theme theme="dark" typography={{ uiSize: 14, codeSize: 12 }} accountAccent="blue">
  {/* 现有组件；数据与回调仍由宿主提供。 */}
</Theme>
```

`accountAccent` 用于切换强调色方案，影响用户气泡、发送按钮与焦点色；省略时使用默认主题路径。`chromeTheme` 支持 `presetId`、`palette`、自定义颜色和字体。`DesktopShell` 接受相同参数。原生窗口材质、系统窗口按钮与宿主服务仍由接入方提供。

详情侧栏直接组合公开槽位，桌面模板也消费这些实现：

```tsx
import {
  Theme, SummaryItemGroup, SummaryItemButton,
  SummaryLeading, SummaryLabel, SummaryMeta,
} from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

<Theme theme="dark">
  <SummaryItemGroup density="comfortable">
    <SummaryItemButton unread onClick={() => openSource()}>
      <SummaryLeading variant="glyph"><SourceIcon /></SummaryLeading>
      <SummaryLabel description="项目文件">source.tsx</SummaryLabel>
      <SummaryMeta>+12</SummaryMeta>
    </SummaryItemButton>
  </SummaryItemGroup>
</Theme>
```

`SummaryItem` / `SummaryItemTrigger` / `SummaryItemActions` 用于整行动作和独立尾部动作，避免嵌套按钮；动作槽会隔离点击、按键和 pointerdown。标签默认复用 `MarqueeText`。`SummaryItemLink.contextMenu` 接收应用链接动作，宿主负责导航与实际业务数据。

设置浮层组合 `SettingsPopover`、`SettingsPopoverAnchor`、`SettingsPopoverTrigger`、`SettingsPopoverContent` 和 `SettingsPopoverTitle`；内容支持 9 种宽度、3 种表面和独立 portal。需要上层浮层管理焦点时传入 `returnFocusRef`，可用 `registerOpen` 接入宿主的打开计数。

`ContextMenu` 默认为右键/ContextMenu/Shift+F10，`trigger="click"` 复用同一套菜单子件。使用 `items` 或异步 `getItems`，业务选择放在 `onSelect` / `onSelectWhileOpen`。浏览器可直接使用；原生系统菜单通过 `nativeHost.showContextMenu(items, position)` 接入，返回选中项 ID。没有原生适配器时使用浏览器菜单。主题默认保持 Electron 外观；显式 `windowType="browser"` 使用同一入口下的浏览器宿主变量，portal 会继承该宿主类型。


## 日期与时间

从 `@steady-ui/studio` 导入下表中的组件。用 `value` 和 `onChange` 管理受控值，或用 `defaultValue` 指定初始值。各组件支持 `label`、`description`、`error`、`disabled` 和 `clearable`。

| 组件 | 值与交互 |
| --- | --- |
| `DateInput` | `YYYY-MM-DD` 或 `null`。完整且有效的键入日期立即提交，`min` 和 `max` 同时约束键入和日历。按 Alt + ↓ 打开日历，按 Esc 关闭并回焦。按 Enter 或失焦校验未完成输入。支持 `readOnly`。 |
| `MonthPickerInput` | `YYYY-MM` 或 `null`。按年浏览，`min`、`max` 为包含边界的月份字符串。 |
| `YearPickerInput` | 整数年份或 `null`。按十年浏览，`minYear`、`maxYear` 为包含边界的整数。 |
| `QuarterPickerInput` | `YYYY-Q1` 至 `YYYY-Q4` 或 `null`。按年浏览，选择季度后立即提交。用同格式的 `min`、`max` 限定可选范围。 |
| `WeekPickerInput` | ISO 周字符串 `YYYY-Www` 或 `null`。按月浏览，点选或按 Enter 提交整周。周一为第一天，`min`、`max` 接受包含边界的 ISO 周。 |
| `TimeInput` | `HH:mm` 或开启 `withSeconds` 时的 `HH:mm:ss`，清空为 `''`。`minTime`、`maxTime` 约束输入和步进。聚焦时间段后用 ↑ / ↓ 调整，右侧按钮按分钟调整。 |
| `DateTimePicker` | 接受空格分隔和 `T` 分隔的本地日期时间字符串，清空为 `null`。默认提交 `YYYY-MM-DD HH:mm`，传 `valueFormat="iso"` 提交 `YYYY-MM-DDTHH:mm`，传 `withSeconds` 保留秒。点「确定」提交所选日期和时间，按 Esc 或点击外部时丢弃浮层内的编辑。默认提供「清空」。 |

日期与时间值为日历日期和墙钟时间，组件按传入值显示，宿主负责所需的时区转换。

### 日期区间

从 `@steady-ui/studio` 导入 `DatePickerInput` 和类型 `DateRange`。用 `value`、`onChange` 控制区间，或用 `defaultValue` 设置初始值。起止日期均为包含当天的 `YYYY-MM-DD`，清空时回调收到 `null`。`min`、`max` 同时约束键入和日历选择。策略报告内置同一控件。

```tsx
<DatePickerInput value={range} onChange={setRange} min="2026-01-01" max="2026-12-31" />
```

## 通知、头像和进度

在应用的 `Theme` 下挂载一个 `Toaster`，再从操作回调调用 `notify.show({ title, tone, description, duration, action })` 或 `notify.success`、`notify.error`、`notify.warning`、`notify.info`。快捷方法接收标题和可选配置，返回通知 ID，可交给 `notify.dismiss(id)`。用 `notify.clear()` 清空当前和排队的通知。默认在右下角同时显示四条，每条显示后计时 4000 毫秒。传 `duration: 0` 保持显示，`action` 接收 `{ label, onClick }`。在局部预览可用 `embedded` 设为流内布局。单条由页面直接控制的通知继续使用 `Toast` 的 `text` 和 `onDismiss`。

`Avatar` 接收 `src`、`alt` 和 `name`。缺少图片或加载失败时显示姓名缩写。用 `size`、`radius`、`tone` 调整外观，`AvatarGroup max={3}` 显示前三个头像和一个计数。用 `Indicator` 在头像或按钮角落显示状态点，带 `label` 时显示数字或文字。仅用圆点表达状态时，在宿主控件的可访问名称或相邻文字中写明状态。

`NavigationProgress` 在窗口顶部显示 2px 进度条。导航开始与结束时调用 `navigationProgress.start()` 和 `navigationProgress.complete()`，用 `set(value)` 或 `increment(step)` 更新，用 `reset()` 立即清零。受控模式用 `value` 传入 0 至 100 的百分数，0 时隐藏。容器内预览可传 `embedded`。

## 颜色与图片

`ColorInput` 支持 `value` / `onChange` 或 `defaultValue`。输入完整十六进制颜色或在浮层选色后提交大写 `#RRGGBB`，清空时提交空字符串。可用 `swatches` 替换预设颜色。字段支持 `label`、`description`、`error`、`disabled` 和 `readOnly`。

`Lightbox` 接收 `images`（每项包含 `src`、可选的 `alt` 和 `caption`）、`open` 和 `onClose`。用 `defaultIndex` 指定初始图片，或用 `index` / `onIndexChange` 控制当前图片。索引从 0 开始。方向键循环切图，Esc 请求关闭。预览提供缩放、重置和图片计数，`src` 支持 data URL。

## 抽屉与标签页

从 `@steady-ui/studio` 导入 `Drawer`、`Tabs`。给 `Drawer` 的 `trigger` 传入一个按钮，并用 `title` 命名抽屉。默认从右侧打开，`position="left"` 可改为左侧。`open` 和 `onOpenChange` 支持由宿主控制开关，关闭后焦点回到触发按钮。

`Tabs` 接受 `label` 和 `items`，每项包含唯一的 `value`、标签 `label` 和面板 `content`。可通过 `defaultValue` 指定初始标签，或用 `value` 与 `onChange` 控制选择。左右方向键切换标签，Home、End 跳至首尾，可用 `disabled` 禁用单项。

## 数值与区间输入

从 `@steady-ui/studio` 导入 `NumberInput`、`RangeSlider` 和类型 `RangeSliderValue`。数值框的 `onChange` 接收 `number | null`，清空为 `null`，输入零为 `0`。用 `required`、`min`、`max` 和 `step` 校验表单。区间滑块接收一对数值，两个手柄可用 Tab 聚焦和方向键调整。传 `withInputs` 可键入上下限，按 Enter 或移开焦点提交有效值。两种组件都支持 `value` 或 `defaultValue`。

```tsx
<NumberInput label="持仓数量" min={1} step={1} value={count} onChange={setCount} />
<RangeSlider label="市盈率" min={0} max={50} unit=" 倍" value={range} onChange={setRange} />
```
