# @steady-ui/notes

`Steady UI Notes` 是面向**全媒介内容收藏画廊、Markdown 现代深度阅读、AI 伴读与个人写作空间**的独立 React UI 组件包，默认采用 **Swiss Crisp（瑞士精工现代简洁）** 视觉体系。

- **设计规范**：[DESIGN.md](./DESIGN.md)
- **AI 消费指南**：[AI-GUIDE.md](./AI-GUIDE.md)

## 快速使用

```tsx
import '@steady-ui/notes/styles.css'
import { NotesTheme, ReaderShell, MarkdownReader, AiBriefCard } from '@steady-ui/notes'

export function ArticlePage({ markdown }: { markdown: string }) {
  return (
    <NotesTheme theme="light" preset="swiss">
      <ReaderShell backLabel="返回收藏画廊">
        <AiBriefCard
          points={[
            { label: '核心观点', text: '保持纯净中性骨架，把视觉主权让给图文与内容本身。' },
          ]}
        />
        <MarkdownReader content={markdown} />
      </ReaderShell>
    </NotesTheme>
  )
}
```

## 图鉴与打包

工作台入口为 `/#notes/components`、`/#notes/templates` 和 `/#notes/foundations`。在 `workbench/` 运行 `npm run build:notes` 构建 ESM、样式和声明，运行 `npm run pack:notes` 生成 `packages/notes/steady-ui-notes-0.1.1.tgz`。`npm run check:notes-package` 会在临时消费者中验证 tarball，也可以用 `npm run check:notes-package -- ../packages/notes/steady-ui-notes-0.1.1.tgz` 校验指定产物。
