# 在新项目里使用 steady-ui

| 页面主要用途 | 选用包 | 主题容器与变量 |
| --- | --- | --- |
| 高密度工具、AI 桌面、数据工作台 | `@steady-ui/studio` | `Theme` · `--cx-*` |
| Swiss Crisp 全媒介收藏画廊、Markdown 阅读、AI 伴读、写作空间 | `@steady-ui/notes` | `NotesTheme` · `--jn-*` |

同一应用可以装两个包。分别导入各自的 `/styles.css`，工作台区域放进 `Theme`，收藏和阅读区域放进 `NotesTheme`。各包的主题变量分别作用于 `.cx-theme` 和 `.jn-theme` 主题范围。先读随包附带的 `node_modules/@steady-ui/studio/AI-GUIDE.md` 或 `node_modules/@steady-ui/notes/AI-GUIDE.md`，再选组件和 Props。

## 一键安装（推荐）

仓库构建和测试使用 Node.js 24 与 npm。Studio 要求 React 和 ReactDOM `>=19.2.0 <20`，Notes 单独使用时支持 `>=18.3.0 <20`。混用时两者都安装相同的 19.x 版本，最低 19.2.0。[Vite 安装说明](https://vite.dev/guide/#scaffolding-your-first-vite-project)

从 `steady-ui` 仓库根目录运行[安装脚本](../.agents/skills/steady-ui/scripts/install-steady-ui.mjs)。目标目录需已有 `package.json`。脚本按锁文件选择 npm、pnpm 或 Yarn。示例中的 `both` 安装两个包，只装一个时改成 `studio` 或 `notes`。

| 接入方式 | 适用场景与结果 |
| --- | --- |
| `--npm`（或直接 `npm install @steady-ui/studio`） | 公共 npm 仓库标准安装，直接安装 `@steady-ui/studio` 和 `@steady-ui/notes`。 |
| `--mirror`（兼容 `--tnpm`） | 私有/企业镜像协作和 CI。通过环境变量 `STEADY_MIRROR_REGISTRY`、`STEADY_MIRROR_SCOPE`（或仓库根目录未追踪的 `.env.mirror`）从私有源拉取镜像包，并自动映射为 `@steady-ui/studio` 和 `@steady-ui/notes`，应用代码导入路径保持一致。 |
| `--vendor` | 离线交付或内外部同步。复制 tarball 到 `<project>/vendor/`，并使用仓库相对的 `file:./vendor/*.tgz` 依赖。脚本传入等价的 `file:vendor/<包名>.tgz`。提交 tarball、依赖声明和锁文件。 |
| 默认本地 `.tgz` 或 `--mode file` | 个人本机快速试跑用默认 `.tgz`，本地源码联动调试用 `--mode file` 指向包目录。禁止把这两种方式产生的本机绝对路径提交到协作仓库。 |

```sh
STEADY_UI_INSTALL=.agents/skills/steady-ui/scripts/install-steady-ui.mjs
STEADY_UI_TARGET=/abs/path/to/project

node "$STEADY_UI_INSTALL" both --target "$STEADY_UI_TARGET" --npm
node "$STEADY_UI_INSTALL" both --target "$STEADY_UI_TARGET" --mirror
node "$STEADY_UI_INSTALL" both --target "$STEADY_UI_TARGET" --vendor
node "$STEADY_UI_INSTALL" both --target "$STEADY_UI_TARGET"
node "$STEADY_UI_INSTALL" both --target "$STEADY_UI_TARGET" --mode file
```

选择一条安装命令即可。需要本地构建或打包时，先运行 `npm ci --prefix workbench`。本地和 vendor 安装会核对源码及压缩包摘要，过期时自动重打。加 `--repack` 可强制重打，`--dry-run` 仅预览。内网镜像按源码包清单指定的确切版本安装，尚未发布时用 vendor。升级后提交项目锁文件。

## 手动打包与安装

从 `steady-ui` 仓库根目录执行。`pack:*` 先构建，再把版本化的 `.tgz` 和本地缓存校验文件 `.tgz.json` 写到对应包目录。

```sh
export STEADY_UI_ROOT="$PWD"
npm ci --prefix "$STEADY_UI_ROOT/workbench"
npm --prefix "$STEADY_UI_ROOT/workbench" run pack:steady-ui
npm --prefix "$STEADY_UI_ROOT/workbench" run pack:notes
STUDIO_TGZ="steady-ui-studio-$(node -p 'require(process.argv[1]).version' "$STEADY_UI_ROOT/packages/studio/package.json").tgz"
NOTES_TGZ="steady-ui-notes-$(node -p 'require(process.argv[1]).version' "$STEADY_UI_ROOT/packages/notes/package.json").tgz"
```

在同一终端创建 React + TypeScript 项目。已有 Vite 项目可以直接进入项目根目录并核对 React 版本。

```sh
cd "$(dirname "$STEADY_UI_ROOT")"
npm create vite@latest my-steady-app -- --template react-ts
cd my-steady-app
npm install 'react@>=19.2.0 <20' 'react-dom@>=19.2.0 <20'
```

在消费项目中运行下列命令可直接安装本机 tarball。只装一个包时，保留相应的参数即可。

```sh
npm install "$STEADY_UI_ROOT/packages/studio/$STUDIO_TGZ" "$STEADY_UI_ROOT/packages/notes/$NOTES_TGZ"
```

需要手动登记 `vendor/` 依赖时，复制并登记所需的归档。

```sh
mkdir -p vendor
cp "$STEADY_UI_ROOT/packages/studio/$STUDIO_TGZ" "$STEADY_UI_ROOT/packages/notes/$NOTES_TGZ" vendor/
npm pkg set "dependencies.@steady-ui/studio=file:./vendor/$STUDIO_TGZ" \
  "dependencies.@steady-ui/notes=file:./vendor/$NOTES_TGZ"
npm install
```

## 空白项目 10 行起步

任选一段替换 `src/main.tsx`，然后运行 `npm run dev`。Vite 默认的 `index.html` 已提供 `#root`。

### Studio 工作台

```tsx
import { createRoot } from 'react-dom/client'
import { Card, Markdown, PageHeader, PageShell, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

createRoot(document.getElementById('root')!).render(
  <Theme theme="light" preset="studio">
    <PageShell header={<PageHeader title="任务工作台" />}>
      <Card title="操作记录"><Markdown content="当前任务：**待处理**" /></Card>
    </PageShell>
  </Theme>,
)
```

### Notes 阅读页

```tsx
import { createRoot } from 'react-dom/client'
import { MarkdownReader, NotesTheme, ReaderShell } from '@steady-ui/notes'
import '@steady-ui/notes/styles.css'

createRoot(document.getElementById('root')!).render(
  <NotesTheme theme="light" preset="swiss">
    <ReaderShell>
      <MarkdownReader content={'# 第一篇收藏\n\n在这里阅读和整理资料。'} />
    </ReaderShell>
  </NotesTheme>,
)
```

## 提交前检查

可直接复用[五万行策略筛选页](../workbench/examples/steady-ui-usage/data-table.tsx)、[分段切换任务列表](../workbench/examples/steady-ui-usage/segmented-panels.tsx)和 [Agent 对话页](../workbench/examples/steady-ui-usage/agent-chat.tsx)。三份示例都纳入独立项目的浏览器检查。完整发布步骤见[验证与发布](RELEASE.md)。

| 检查项 | 正确用法 |
| --- | --- |
| Studio `Table` 数字列 | 列定义用 `TableColumn<Row>`，末端对齐填 `align: 'end'`。为每行传稳定的 `rowKey`，表格铺满卡片时用 `Card padding="none"`。 |
| Studio `Alert` 正文 | 放进 `children`，标题单独用 `title`。 |
| Studio `Toast` 关闭 | 传 `text` 和 `onDismiss`。多条通知在应用根挂一个 `Toaster`，再用 `notify` 发送。 |
| Studio 按钮和切换 | `Button` 用 `tone="solid"`、`size="compact"` 等包内枚举。`Segmented` 用于同一区域的视图切换，并提供 `label`。`Tabs` 用于内容分区。 |
| Studio Markdown | 工作台字符串传 `content`，已有 JSX 放在 `children`。同时提供时，显式 `children` 优先，传 `null` 会显示空内容。围栏代码用内置 `CodeBlock` 渲染，原始 HTML 作为文本展示。 |
| Notes 主题和阅读 | 用 `NotesTheme` 的 `preset="swiss"` 或 `preset="pure"`。给 `MarkdownReader` 传字符串，用 `ReaderShell` 的 `companion` 插槽接入伴读。 |
| CSS 载入 | 保留对应包的 `/styles.css` 和主题容器。页面代码负责内容与布局，组件内部视觉由包管理。 |
| 验证 | 跑消费项目的 TypeScript 检查，在桌面和窄屏分别查看明暗两种主题，检查长内容、键盘焦点和浮层。 |

可直接复制 [AGENTS.md 模板](./AGENTS-TEMPLATE.md) 到新项目的 `AGENTS.md` 或全局规则。
