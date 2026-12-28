export { Theme, NotesTheme, useNotesTheme, useTheme } from './tokens/theme.js'
export type { NotesThemeProps, NotesColorTheme, NotesPreset, NotesThemeValue, ThemeProps } from './tokens/theme.js'

export { parseMarkdown, parseMarkdown as NotesParseMarkdown, extractMarkdownToc, extractMarkdownToc as NotesExtractMarkdownToc } from './reader/markdown-parser.js'
export type { MarkdownDocument, MarkdownBlock, MarkdownInline, MarkdownHeading, MarkdownCallout, MarkdownListItem, MarkdownAlignment } from './reader/markdown-parser.js'
export { MarkdownReader, MarkdownReader as NotesMarkdownReader } from './reader/markdown-reader.js'
export type { MarkdownReaderProps, MarkdownSelection } from './reader/markdown-reader.js'
export { AiBriefCard, AiBriefCard as NotesAiBriefCard, TranscriptClip, TranscriptClip as NotesTranscriptClip, HighlightMark, HighlightMark as NotesHighlightMark } from './reader/editorial-blocks.js'
export type { AiBriefCardProps, AiBriefPoint, TranscriptClipProps, HighlightMarkProps, HighlightTone } from './reader/editorial-blocks.js'

export { GalleryShell, GalleryShell as NotesGalleryShell, MediaFilterBar, MediaFilterBar as NotesMediaFilterBar } from './shell/gallery-shell.js'
export type { GalleryShellProps, MediaFilterBarProps, MediaFilterItem } from './shell/gallery-shell.js'
export { ReaderShell, ReaderShell as NotesReaderShell, ReadingProgress, ReadingProgress as NotesReadingProgress } from './shell/reader-shell.js'
export type { ReaderShellProps, ReadingProgressProps } from './shell/reader-shell.js'

export { MasonryGrid, MasonryGrid as NotesMasonryGrid } from './cards/masonry-grid.js'
export type { MasonryGridProps, NotesLayout } from './cards/masonry-grid.js'
export { ArticleCard, ArticleCard as NotesArticleCard, VisualNoteCard, VisualNoteCard as NotesVisualNoteCard, VideoCard, VideoCard as NotesVideoCard,
  QuoteCard, QuoteCard as NotesQuoteCard, CollectionCard, CollectionCard as NotesCollectionCard } from './cards/cards.js'
export type { ArticleCardProps, VisualNoteCardProps, VideoCardProps, QuoteCardProps, CollectionCardProps, NotesCardAction } from './cards/cards.js'

export { SelectionToolbar, SelectionToolbar as NotesSelectionToolbar } from './companion/selection-toolbar.js'
export type { SelectionToolbarProps } from './companion/selection-toolbar.js'
export { CompanionPanel, CompanionPanel as NotesCompanionPanel, NoteCard, NoteCard as NotesNoteCard } from './companion/companion-panel.js'
export type { CompanionPanelProps, CompanionTab, NoteCardProps } from './companion/companion-panel.js'

export { MarkdownEditor, NotesMarkdownEditor } from './editor/markdown-editor.js'
export type { MarkdownEditorHandle, MarkdownEditorMode, MarkdownEditorProps } from './editor/markdown-editor.js'
export { countMarkdownStats, countMarkdownStats as NotesCountMarkdownStats } from './editor/markdown-stats.js'
export type { MarkdownStats } from './editor/markdown-stats.js'
export { WritingHeader, NotesWritingHeader } from './editor/writing-meta.js'
export type { WritingHeaderProps, WritingMetadata, WritingSaveState, WritingStatus } from './editor/writing-meta.js'

export * from './templates.js'
