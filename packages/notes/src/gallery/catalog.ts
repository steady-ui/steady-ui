export type NotesCatalogEntry = { id: string; title: string; english: string; example: string }

export const notesCatalogSections = [
  { id: 'shell', title: '布局与导航', items: [
    { id: 'gallery-shell', title: '收藏画廊壳层', english: 'GalleryShell', example: '<GalleryShell brand="收藏画廊" count={12}>收藏内容</GalleryShell>' },
    { id: 'media-filter-bar', title: '媒介筛选条', english: 'MediaFilterBar', example: '<MediaFilterBar items={[{ id: "all", label: "全部" }]} activeId="all" onChange={setFilter} layout={layout} onLayoutChange={setLayout} />' },
    { id: 'masonry-grid', title: '瀑布流与列表', english: 'MasonryGrid', example: '<MasonryGrid columns={3} layout="masonry">{cards}</MasonryGrid>' },
    { id: 'reader-shell', title: '阅读壳层', english: 'ReaderShell', example: '<ReaderShell onBack={goBack} companion={companion}>正文</ReaderShell>' },
    { id: 'reading-progress', title: '阅读进度', english: 'ReadingProgress', example: '<ReadingProgress value={38} />' },
  ] },
  { id: 'cards', title: '内容卡片', items: [
    { id: 'article-card', title: '文章卡片', english: 'ArticleCard', example: '<ArticleCard source="阅读实验室" title="给零散的输入建立索引" readingTime="8 分钟" />' },
    { id: 'visual-note-card', title: '图文卡片', english: 'VisualNoteCard', example: '<VisualNoteCard media={<img src="/field-note.jpg" alt="晨光" />} tag="图文" title="城市醒来之前" />' },
    { id: 'video-card', title: '视频卡片', english: 'VideoCard', example: '<VideoCard media={<img src="/clip.jpg" alt="一处街角" />} duration="12:48" title="散步途中怎么记东西" />' },
    { id: 'quote-card', title: '摘录卡片', english: 'QuoteCard', example: '<QuoteCard quote="给下一次阅读留一个好问题。" source="重读记录" />' },
    { id: 'collection-card', title: '专题合集卡片', english: 'CollectionCard', example: '<CollectionCard title="日常观察手册" count={3} collage={[firstImage, secondImage, thirdImage]} />' },
  ] },
  { id: 'reading', title: '阅读与伴读', items: [
    { id: 'markdown-reader', title: 'Markdown 阅读器', english: 'MarkdownReader', example: '<MarkdownReader content={markdown} showToc />' },
    { id: 'ai-brief-card', title: 'AI 速览卡', english: 'AiBriefCard', example: '<AiBriefCard points={[{ label: "重读", text: "先给原文留一个可以回去的位置。" }]} />' },
    { id: 'transcript-clip', title: '视频切片', english: 'TranscriptClip', example: '<TranscriptClip media={<img src="/clip.jpg" alt="桌边工作场景" />} timestamp="03:46" quote="回到当时的问题。" />' },
    { id: 'highlight-mark', title: '行内高亮', english: 'HighlightMark', example: '<HighlightMark tone="green">下一步要核对的材料</HighlightMark>' },
    { id: 'selection-toolbar', title: '划词工具条', english: 'SelectionToolbar', example: '<SelectionToolbar rect={selection.rect} onHighlight={highlight} onNote={addNote} onAskAi={ask} onSaveQuote={saveQuote} />' },
    { id: 'companion-panel', title: '伴读面板', english: 'CompanionPanel', example: '<CompanionPanel tabs={tabs} onAsk={askQuestion} />' },
    { id: 'note-card', title: '批注卡片', english: 'NoteCard', example: '<NoteCard title="重读批注" quote="给下一次阅读留一个好问题。" tags={["重读"]}>核对这一段的出处。</NoteCard>' },
  ] },
  { id: 'writing', title: '写作空间', items: [
    { id: 'markdown-editor', title: 'Markdown 编辑器', english: 'MarkdownEditor', example: '<MarkdownEditor value={markdown} onChange={setMarkdown} defaultMode="split" />' },
    { id: 'writing-header', title: '文章元数据头', english: 'WritingHeader', example: '<WritingHeader value={meta} onChange={setMeta} />' },
  ] },
] satisfies { id: string; title: string; items: NotesCatalogEntry[] }[]

export const notesCatalog = notesCatalogSections.flatMap(({ items }) => items)

export const notesTemplateCatalog = [
  { id: 'gallery', title: '收藏画廊', english: 'NotesGalleryTemplate', description: '浏览文章、图文、视频、摘录与专题。在瀑布流和列表之间切换，再打开收藏继续阅读。' },
  { id: 'reader', title: '深度阅读', english: 'NotesReaderTemplate', description: '在一篇完整的 Markdown 文章里试用目录、灯箱、代码复制、划词批注与 AI 追问。' },
  { id: 'writing', title: '写作空间', english: 'NotesWritingTemplate', description: '写作、分栏预览、专注模式与右侧大纲/AI 润色/旧藏引用插入的一体化个人写作台。' },
] as const
