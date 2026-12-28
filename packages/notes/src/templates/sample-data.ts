import sunrise from './media/sunrise.jpg'
import studio from './media/studio.jpg'
import street from './media/street.jpg'
import type { AiBriefPoint } from '../reader/editorial-blocks.js'
import type { NotesCollectionItem } from './gallery-template.js'
import type { NotesReaderDocument } from './reader-template.js'

export const sampleImages = { sunrise, studio, street }

export const samplePoints: AiBriefPoint[] = [
  { label: '保存当下的判断', text: '记录为什么收藏，再给原文留一个可以回去的位置。' },
  { label: '分开引用和解释', text: '保留可核对的原句，同时留下自己的问题。' },
  { label: '让关联发生在重读时', text: '有了具体用途，再把两个条目放在一起。' },
]

export const sampleDocument: NotesReaderDocument = {
  title: '收集之后，如何让知识重新变得可用？',
  source: '阅读实验室',
  date: '2026-11-28',
  readingTime: '8 分钟',
  lead: '从一条没来得及读完的收藏开始，整理一套能让人回来继续阅读的个人工作流。',
  brief: samplePoints,
  image: { src: sunrise, alt: '晨光洒在海面上', caption: '日出时的光色观察。' },
  clip: { src: studio, alt: '桌边的工作场景', time: '03:46', label: '整理笔记时的自述', quote: '能回到当时的问题，比能回到当时的文件更重要。' },
  related: [
    { title: '为什么我开始写重读记录', description: '给同一篇文章保留两个时间截面的判断。', tags: ['重读', '笔记方法'] },
    { title: '把阅读变成研究问题', description: '从“这篇文章说了什么”转向“我想验证什么”。', tags: ['研究'] },
  ],
  content: `## 先记录为什么会收藏

收藏往往发生在很忙的时候。文章标题划过屏幕的那一秒，你已经做了一个判断：**它和我现在思考的事有关**。这条判断很容易随着上下文一起消失。试着在收下链接时补完一句话：我想用它想清楚什么？

> [!NOTE]
> 来源、日期和原句应当留在同一条记录里。下次引用时，你可以回到作者的表述，沿着上下文检查自己的理解。

## 在重读时加工

把原句和自己的解读留在不同的位置。原句让你保有核对的依据，批注里则可以写下犹豫、反例和相关的材料。在一条具体的段落旁提出问题，比给整篇文章贴十个标签更容易启动下一次阅读。

| 材料 | 留下什么 | 何时重看 |
| :--- | :---: | ---: |
| 长文 | 原句、章节和问题 | 写作前 |
| 图文 | 取景或排版决定 | 开工时 |
| 视频 | 时间戳和片段 | 讨论前 |

### 每周五清一次收件区

- [x] 复查最近保存的材料
  - [x] 标出还想追问的段落
  - [ ] 选一条加入正在写的文档
- [ ] 核对所有摘录的出处

> [!TIP]
> 先找一条确实能改动你手头工作的素材。让这次使用决定需要记录哪些信息。

## 把关联写成一句话

一条可用的关联包含具体动词。例如：这张观察照片**印证**了关于步行节奏的描述，那篇文章**反驳**了我对归档的初步判断。你可以在能说出关系时再建关联。

\`\`\`typescript
type ReadingNote = {
  source: string
  quote: string
  question: string
}

const note: ReadingNote = {
  source: "清晨观察",
  quote: "光线使每个停留的位置都有清楚的边缘",
  question: "怎样把这个尺度应用到阅读界面？",
}
\`\`\`

---

## 给下一次阅读留入口

一次重读结束时，我会把**目前的判断**和==下一步要核对的材料==写在一起。这两行足够把问题重新接上，也能提醒我回到原文。

![街边取景](${street} "在视线的边缘寻找可以继续观察的细节。")

> 收藏是一次选择，重读让这个选择有了后续。
`,
}

export const sampleCollection: NotesCollectionItem[] = [
  { id: 'reading', kind: 'article', title: sampleDocument.title, source: sampleDocument.source, date: sampleDocument.date, readingTime: sampleDocument.readingTime, description: sampleDocument.lead, tag: '阅读方法', document: sampleDocument },
  { id: 'first-light', kind: 'visual', title: '海边天亮之前', source: '现场笔记', date: '2026-11-25', description: '从天亮前开始，记录晨光如何一点点铺到海面上。', image: { src: sunrise, alt: '晨光中的海面' }, tag: '图文' },
  { id: 'walk-and-note', kind: 'video', title: '散步途中怎么记东西', source: '观察练习', date: '2026-11-23', duration: '12:48', description: '从街角的一张照片出发，看看如何在现场留下一条能追溯的线索。', image: { src: street, alt: '街道边的售货机' }, tag: '视频' },
  { id: 'reopen', kind: 'quote', title: '读书笔记里的下一步', quote: '每读完一小段，就给下一次阅读留一个好问题。', source: '重读记录', date: '2026-11-21', tag: '摘录' },
  { id: 'slow-observation', kind: 'collection', title: '日常观察手册', source: '专题', date: '2026-11-20', description: '天气、光线和人在公共空间里的停留。', count: 3, collage: [{ src: street, alt: '街道' }, { src: studio, alt: '室内' }, { src: sunrise, alt: '晨光' }], itemIds: ['first-light', 'walk-and-note', 'workspace'] },
  { id: 'workspace', kind: 'visual', title: '一张桌上的工作秩序', source: '日常观察手册', date: '2026-11-18', description: '细看一张工作台上，哪些物品被留在随手可以拿到的位置。', image: { src: studio, alt: '室内工作台' }, tag: '插画' },
  { id: 'time-stamps', kind: 'article', title: '用时间戳整理访谈', source: '采访手记', date: '2026-11-17', readingTime: '5 分钟', description: '给出处留出核对空间，让长音视频里的关键上下文可以被找回。', tag: '采访' },
  { id: 'small-details', kind: 'quote', title: '关于细节的观察', quote: '先看哪些细节一直存在，再判断它们和当时的工作有什么关系。', source: '观察练习', date: '2026-11-15', tag: '观察' },
  { id: 'walk-map', kind: 'visual', title: '同一段路，两次经过', source: '城市步行记录', date: '2026-11-13', description: '早晨与傍晚，来自同一位置的两份观察。', image: { src: street, alt: '街景中的自动售货机' }, tag: '街拍' },
  { id: 'interview', kind: 'video', title: '如何问出可以继续追问的问题', source: '采访手记', date: '2026-11-12', duration: '08:32', description: '把问题落在一个时间、一个动作和一个可以描述的现场。', image: { src: studio, alt: '采访中的室内场景' }, tag: '视频' },
  { id: 'index', kind: 'article', title: '给零散的输入建立索引', source: '阅读实验室', date: '2026-11-11', readingTime: '6 分钟', description: '先知道自己最近在追踪什么，再决定哪些材料值得写进索引。', tag: '知识管理' },
  { id: 'second-reading', kind: 'article', title: '为什么我开始写重读记录', source: '阅读实验室', date: '2026-11-10', readingTime: '4 分钟', description: '原来的判断可以成为第二次阅读时最有用的上下文。', tag: '笔记方法' },
]
