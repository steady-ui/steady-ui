export * from '../templates/desktop-fixtures'
import type { SteadyMessage, ReviewFile, SessionSummary } from '../blocks/workflow'

export const sessions: SessionSummary[] = [
  { id: 'theme', title: '核对亮暗主题', project: 'ui-reference' },
  { id: 'docs', title: '梳理组件使用说明', project: 'ui-reference', status: 'unread' },
  { id: 'report', title: '整理发布摘要', project: 'Docs' },
]
export const messages: SteadyMessage[] = [
  { id: 'ask', role: 'user', text: '核对一下亮暗主题，尤其是侧栏选中态和输入框。', attachments: ['theme.css'] },
  { id: 'answer', role: 'assistant', text: '我对照了两套颜色模式，统一了侧栏选中态与输入框的颜色变量。可以打开更改查看差异，或在工作区查看修改后的文件。' },
]
export const files: ReviewFile[] = [
  { path: 'src/theme.css', lines: [
    { before: ':root {', after: ':root {' }, { before: '  --surface: #fff;', after: '  --surface: var(--app-surface);' },
    { before: '  --selected: #eee;', after: '  --selected: var(--app-selected);' }, { before: '}', after: '}' },
  ] },
  { path: 'src/Composer.tsx', lines: [
    { before: 'return (', after: 'return (' }, { before: '  <form>', after: '  <form aria-label="任务输入框">' },
    { after: '    <textarea aria-label="任务内容" />' }, { before: '  </form>', after: '  </form>' }, { before: ')', after: ')' },
  ] },
  { path: 'README.md', lines: [{ before: '# UI Reference', after: '# UI Reference' }, { after: 'Preview the light and dark themes.' }] },
]
export const sampleCommand = 'npm run check'
export const sampleOutput = '$ npm run check\n\n✓ 类型检查通过（示例）'
