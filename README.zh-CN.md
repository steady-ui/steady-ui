<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-light.svg" />
    <img src="docs/assets/logo-light.svg" alt="Steady UI logo" width="28" height="28" align="absmiddle" />
  </picture>
  &nbsp;Steady UI
</h1>

[English](README.md) · 简体中文

面向 AI / Agent 时代设计的独立 React UI 体系：让开发者与编程智能体（Claude Code、Cursor、Codex、Antigravity）在任意新项目与新需求中，都能直接组装出**预设好极强审美、细节高度可控、绝不跑偏**的界面。

<p align="center">
  <img src="docs/assets/og-image.png" alt="Steady UI — Studio 工作台、数据可视化与 Notes Swiss Crisp 预览" width="100%" />
</p>

<table>
  <tr>
    <td width="50%">
      <img src="docs/assets/studio-workbench-dark.png" alt="Steady UI Studio — AI 智能体交付工作台" />
      <p align="center"><sub><strong>@steady-ui/studio</strong> · AI 智能体交付工作台与工具时间线</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/studio-portfolio-dark.png" alt="Steady UI Studio — 收益日历、图表与账本" />
      <p align="center"><sub><strong>@steady-ui/studio</strong> · 数据看板与 22 类图表</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/notes-gallery-light.png" alt="Steady UI Notes — Swiss Crisp 收藏画廊" />
      <p align="center"><sub><strong>@steady-ui/notes</strong> · Swiss Crisp 收藏画廊</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/notes-reader-light.png" alt="Steady UI Notes — Markdown 阅读器与 AI 伴读" />
      <p align="center"><sub><strong>@steady-ui/notes</strong> · Markdown 阅读器与 AI 伴读</sub></p>
    </td>
  </tr>
</table>

---

## 旗下风格体系

不同产品形态按独立子包隔离维护，CSS 变量与主题前缀互不污染，可按需单装也可在同一项目中安全混装：

- **`Steady UI Studio`（`@steady-ui/studio`）**：面向**专业工具、AI 桌面与数据工作台**。冷静、克制、低噪、高可读，内置三层中性平面（`--cx-*` / `.cx-theme`）、统一控件几何、页面骨架原语、`AgentChat`、`DataGrid` 与 22 类通用图表。
  - 包目录：[packages/studio/](packages/studio/)（唯一源码：[packages/studio/src/](packages/studio/src/)）
  - 文档：[使用说明](packages/studio/README.md) · [AI / Agent 选用指南](packages/studio/AI-GUIDE.md) · [设计方式](DESIGN.md)
- **`Steady UI Notes`（`@steady-ui/notes`）**：采用 **Swiss Crisp** 风格（`--jn-*` / `.jn-theme`），面向**全媒介收藏画廊、Markdown 阅读器、AI 伴读与写作空间**。
  - 包目录：[packages/notes/](packages/notes/) · [设计规范](packages/notes/DESIGN.md) · [使用文档](packages/notes/README.md) · [AI 选用指南](packages/notes/AI-GUIDE.md)
- 未来不同产品形态（如营销官网 `packages/web/`、移动端 `packages/mobile/` 等）将在 `packages/` 下平级扩展，各自守住清晰审美边界，不污染 `Studio` 质感。

---

## 核心特色

- **默认态即最佳视觉态**：颜色平面、发丝描边、圆角阶梯、交互状态与明暗/窄屏适配全部收口到组件与语义变量中。
- **Agent-First 工程能力**：
  - 随包提供 `AI-GUIDE.md`（场景→组件唯一映射与高频 Props 速查）和机器可读清单 `components.json`；
  - 支持按单组件样式按需加载（`@steady-ui/studio/styles/Button`）与子入口（`/core`、`/charts`、`/agent`、`/editor`、`/finance`、`/templates`）；
  - 提供静态审美与用法检查 CLI（`npm run studio:assist`）与配套 Agent Skill。

---

## 本地开发与验证

在 `workbench/` 目录使用 **Node.js 24+** 运行：

```bash
cd workbench
npm ci
npm run dev
```

常用构建与验收命令：

- 类型检查与构建：`npm run check`、`npm run build`
- 单元测试：`npm test`
- 独立打包与消费验收：`npm run pack:steady-ui`、`npm run pack:notes`、`npm run check:steady-ui-package`、`npm run check:notes-package`、`npm run check:steady-ui-usage`、`npm run check:studio-api`
- 发布全流程演练：`npm run verify:release`

---

## 文档与入口

- **设计规范**：[DESIGN.md](DESIGN.md) · [Notes DESIGN.md](packages/notes/DESIGN.md)
- **接入与发布**：[在新项目里使用 Steady UI](docs/USE-IN-NEW-PROJECT.md) · [验证与发布](docs/RELEASE.md) · [版本记录](CHANGELOG.md)
- **协作与安全**：[CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [AGENTS.md](AGENTS.md)
- **本地图鉴**（默认进入 `Steady UI Studio`）：[Studio 组件](http://127.0.0.1:4173/#steady-ui/components) · [Studio 模板](http://127.0.0.1:4173/#steady-ui/templates) · [Notes 组件](http://127.0.0.1:4173/#notes/components) · [开源组件对照](workbench/STEADY-UI-REFERENCES.md)

## 开源协议

[MIT](LICENSE) © Steady UI Contributors
