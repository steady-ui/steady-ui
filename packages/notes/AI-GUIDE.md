# @steady-ui/notes · AI 使用指南

本文件随 `@steady-ui/notes` 一起发布，供 Agent 在新项目中快速、准确地组装**内容收藏画廊、Markdown 阅读器、AI 伴读与知识笔记页面**。

## 1. 引入方式（零额外 CSS）

Notes 单独使用支持 React 与 ReactDOM 18.3 至 19.x。与 Studio 同用时至少 19.2，两者使用同一对 React 和 ReactDOM 实例。写作页由宿主持有正文，用 `ref` 访问 `MarkdownEditorHandle`，切换编辑、分栏和预览时保留同一份 `value`。验收时输入内容、切换模式、回到编辑并确认正文和选区正常。

```tsx
import '@steady-ui/notes/styles.css'
import {
  NotesTheme,
  GalleryShell,
  MediaFilterBar,
  MasonryGrid,
  ArticleCard,
  VisualNoteCard,
  VideoCard,
  QuoteCard,
  CollectionCard,
  ReaderShell,
  MarkdownReader,
  AiBriefCard,
  CompanionPanel,
} from '@steady-ui/notes'
```

CSS 变量全部使用 `--jn-*` 前缀，与 `@steady-ui/studio`（`--cx-*`）完全隔离，可安全混装在同一项目中。

## 2. 主题根容器

```tsx
<NotesTheme theme="light" preset="swiss">
  {children}
</NotesTheme>
```

- `theme`: `'light' | 'dark'`（默认 `'light'`）
- `preset`: `'swiss' | 'pure'`（默认 `'swiss'`，瑞士精工；`'pure'` 为纯白无边画廊）

## 3. 组件选型速查

| 场景 | 推荐组件 | 关键 Props |
| :--- | :--- | :--- |
| 收藏馆顶栏 + 搜索 | `GalleryShell` | `brand`, `count`, `searchValue`, `onSearchChange`, `searchPlaceholder`, `action`, `filterBar`, `children` |
| 媒介筛选 + 视图切换 | `MediaFilterBar` | `items: { id, label, count? }[]`, `activeId`, `onChange`, `sortLabel`, `layout: 'masonry' \| 'list'`, `onLayoutChange` |
| 瀑布流 / 列表容器 | `MasonryGrid` | `layout?: 'masonry' \| 'list'`, `columns?: 2 \| 3 \| 4` |
| 长文收藏卡 | `ArticleCard` | `source`, `sourceAccent?`, `readingTime?`, `title`, `excerpt?`, `badge?`, `meta?`, `onClick?` |
| 图文/小红书/截图卡 | `VisualNoteCard` | `media: ReactNode`, `tag?`, `title`, `subtitle?`, `date?`, `onClick?` |
| 视频/播客文稿卡 | `VideoCard` | `media: ReactNode`, `tag?`, `duration?`, `title`, `excerpt?`, `meta?`, `date?`, `onClick?` |
| 金句摘录卡 | `QuoteCard` | `label?`, `quote: ReactNode`, `source`, `tag?`, `onClick?` |
| 专题合集卡 | `CollectionCard` | `collage: [ReactNode, ReactNode, ReactNode]`, `label?`, `count`, `title`, `meta?`, `onClick?` |
| 深度阅读壳层 | `ReaderShell` | `onBack?`, `backLabel?`, `topMeta?`, `focusMode?`, `onFocusModeChange?`, `progress?`, `toc?`, `companion?`, `children` |
| 阅读进度 | `ReadingProgress` | `value?: number`（0–100），`scrollTarget?: HTMLElement \| Window`。省略 `value` 时跟踪最近的滚动容器或页面。 |
| Markdown 阅读器 | `MarkdownReader` | `content: string`, `showToc?`, `enableLightbox?`, `onSelectText?`, `onHighlightAction?`, `className?` |
| AI 速览要点卡 | `AiBriefCard` | `title?`, `subtitle?`, `points: { label?: string; text: string }[]` |
| 视频时间戳切片 | `TranscriptClip` | `media: ReactNode`, `timestamp`, `label?`, `quote` |
| 行内高亮 | `HighlightMark` | `tone?: 'blue' \| 'green' \| 'amber'`, `children` |
| 悬浮划词工具条 | `SelectionToolbar` | `rect?`, `onHighlight?(tone)`, `onNote?()`, `onAskAi?()`, `onSaveQuote?()`, `onDismiss?()` |
| 右侧 AI 伴读面板 | `CompanionPanel` | `tabs: { id, label, content }[]`, `activeTab?`, `onTabChange?`, `askPlaceholder?`, `onAsk?(question)` |
| 批注/关联条目卡 | `NoteCard` | `quote?`, `title`, `children`, `tags?` |
| Markdown 写作器 | `MarkdownEditor` | `value: string`, `onChange`, `mode?: 'write' \| 'split' \| 'preview'`, `defaultMode?`, `onModeChange?`, `showOutline?`, `statusExtra?` |
| 文章元数据头 | `WritingHeader` | `value: WritingMetadata`, `onChange`, `cover?`, `onReplaceCover?`, `onRemoveCover?`, `showSubtitle?` |

## 4. 整页开箱模板

```tsx
import '@steady-ui/notes/styles.css'
import { NotesGalleryTemplate, NotesReaderTemplate, NotesWritingTemplate } from '@steady-ui/notes/templates'
```

`GalleryTemplate` 接受 `items: readonly NotesCollectionItem[]`，通过 `onOpenItem`、`onAsk`、`onAddNote` 和 `onSaveQuote` 接入宿主逻辑。条目的 `document` 提供完整阅读内容。专题条目可以用 `itemIds` 指向集合中的其他条目。

`ReaderTemplate` 接受 `document: NotesReaderDocument` 和 `initialNotes`。宿主可以用 `onAsk(question, document)` 返回回复或异步回复，并用 `onAddNote` 持久化批注。省略数据会加载包内示例。示例追问使用本地预设回应，批注保存在当前模板会话中。切换到另一篇文档时可通过 React `key` 为它创建独立的阅读会话。

`WritingTemplate` 接受 `value`/`defaultValue`（`NotesWritingDraft`）、`mode`（`write`/`split`/`preview`）、`suggestions`、`references`、`onExport`、`onPublish`；内置写作工具栏、快捷键、专注模式、实时大纲、AI 润色一键应用与旧藏引用一键插入光标处。

## 5. 共享的 Markdown 底座

`parseMarkdown(content)` 返回 `{ blocks, toc }`，`extractMarkdownToc(content)` 返回 `{ id, level, text }[]`，`countMarkdownStats(content)` 返回中英文混合字数、预计阅读分钟数与行数。目录 ID 由标题文字生成，可用于编写文内链接。阅读器在 DOM 中为自己的标题添加实例前缀，以便多个阅读器同时出现。

用 `.jn-prose` 包住未来编辑器的预览内容即可复用长文排版。解析支持标题、段落、强调、删除线、行内代码、链接、图片、嵌套列表、GFM 任务清单和表格、引用、Callout、围栏代码块、分割线和 `==高亮==`。原始 HTML 以文本呈现。`onSelectText` 在选区变化时接收文字和视口坐标，在选区清空时接收 `{ text: '' }`。
