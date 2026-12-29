<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-light.svg" />
    <img src="docs/assets/logo-light.svg" alt="Steady UI logo" width="28" height="28" align="absmiddle" />
  </picture>
  &nbsp;Steady UI
</h1>

English · [简体中文](README.zh-CN.md)

**An opinionated, agent-first React UI system** — engineered so both developers and coding agents (Claude Code, Cursor, Codex, Antigravity) assemble calm, crisp, production-grade interfaces with zero aesthetic drift.

<p align="center">
  <img src="docs/assets/og-image.png" alt="Steady UI — Studio AI Workbench, Data Charts, and Notes Swiss Crisp Showcase" width="100%" />
</p>

Most component libraries maximize styling freedom and leave gray scales, spacing, radii, and states up to every caller. When AI generates pages on top of unconstrained primitives, visual consistency breaks down fast. **Steady UI locks aesthetic craft inside semantic components, strict tokens, machine-readable metadata, and static checks**—so every screen lands cleanly on the first pass.

---

## Visual Showcase

<table>
  <tr>
    <td width="50%">
      <img src="docs/assets/studio-workbench-dark.png" alt="Steady UI Studio — AI Delivery Workbench (Dark)" />
      <p align="center"><sub><strong>@steady-ui/studio</strong> · AI Delivery Workbench &amp; Tool Timeline</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/studio-portfolio-dark.png" alt="Steady UI Studio — Portfolio & Data Visualization (Dark)" />
      <p align="center"><sub><strong>@steady-ui/studio</strong> · Calendar Heatmap, Charts & Ledger</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/notes-gallery-light.png" alt="Steady UI Notes — Swiss Crisp Collection Gallery (Light)" />
      <p align="center"><sub><strong>@steady-ui/notes</strong> · Swiss Crisp Collection Gallery</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/notes-reader-light.png" alt="Steady UI Notes — Markdown Reader & AI Companion (Light)" />
      <p align="center"><sub><strong>@steady-ui/notes</strong> · Markdown Reader & AI Companion</sub></p>
    </td>
  </tr>
</table>

---

## Packages

Steady UI isolates distinct product archetypes into dedicated packages with zero CSS collision, so you can adopt one suite or mix them safely in the same app:

| Package | Product Archetype | Visual Language | Theme Root & Prefix | Docs & Agent Guide |
| --- | --- | --- | --- | --- |
| **`@steady-ui/studio`** | High-density desktop tools, AI agent workbenches, forms, data grids, 22 chart types | Calm, restrained 3-tier neutral planes, 1px hairlines, unified control geometry | `<Theme theme="light\|dark" preset="studio">`<br>`.cx-theme` / `--cx-*` | [README](packages/studio/README.md) · [AI-GUIDE](packages/studio/AI-GUIDE.md) · [DESIGN](DESIGN.md) |
| **`@steady-ui/notes`** | Content collection galleries, Markdown reading, AI companion sidebars, writing spaces | **Swiss Crisp** — pure neutral canvas, crisp hairline cards, `10px–14px` geometry | `<NotesTheme theme="light\|dark" preset="swiss\|pure">`<br>`.jn-theme` / `--jn-*` | [README](packages/notes/README.md) · [AI-GUIDE](packages/notes/AI-GUIDE.md) · [DESIGN](packages/notes/DESIGN.md) |

---

## Why Steady UI?

- **Zero-drift aesthetic defaults**: Three neutral surface tiers, restrained semantic tones, unified heights/radii, and verified light/dark + mobile (`390px`) layouts baked into every component.
- **Built for AI coding workflows**:
  - **`AI-GUIDE.md`** ships inside every package with exact scene-to-component mapping and prop cheat sheets.
  - **`components.json`** exposes machine-readable exports, props, default values, alternatives, and page recipes.
  - **Per-component CSS entries** (`@steady-ui/studio/styles/Button`, `@steady-ui/studio/styles/Dialog`) plus subpath entries (`/core`, `/charts`, `/agent`, `/editor`, `/finance`, `/templates`).
  - **Static JSX guard** (`studio:assist`) catches anti-patterns like native `<select>`, nested cards around self-framed charts, or unapproved inline style overrides.
- **Complete workbench coverage**: Beyond primitives, Studio ships `AgentChat` (tool cards, activity timelines, `@` mentions, `/` commands, queued prompts), `DataGrid`, `DataTable`, `DiffView`, `FilterBuilder`, `KanbanBoard`, `EventCalendar`, and 22 built-in chart primitives.

---

## Quick Start

### Steady UI Studio

```tsx
import {
  Theme,
  PageShell,
  PageHeader,
  Card,
  StatGrid,
  StatCard,
  Button,
} from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export function App() {
  return (
    <Theme theme="dark" preset="studio">
      <PageShell
        header={
          <PageHeader
            title="Operations Overview"
            description="Built with locked surface tiers and zero custom layout CSS."
            actions={<Button tone="solid" size="compact">New Task</Button>}
          />
        }
      >
        <StatGrid>
          <StatCard label="Active Runs" value="128" delta="+12.4%" deltaTone="positive" />
          <StatCard label="Median Latency" value="420 ms" delta="-8.1%" deltaTone="positive" />
        </StatGrid>
        <Card title="Recent Activity" meta="Updated just now">
          Your workspace content here.
        </Card>
      </PageShell>
    </Theme>
  )
}
```

### Steady UI Notes

```tsx
import { NotesTheme, ReaderShell, MarkdownReader } from '@steady-ui/notes'
import '@steady-ui/notes/styles.css'

export function Reader({ markdown }: { markdown: string }) {
  return (
    <NotesTheme theme="light" preset="swiss">
      <ReaderShell title="Design Notes">
        <MarkdownReader content={markdown} />
      </ReaderShell>
    </NotesTheme>
  )
}
```

---

## Local Development & Verification

Requires **Node.js 24+**.

```bash
cd workbench
npm ci
npm run dev
```

Run the verification suite from `workbench/`:

```bash
npm run check                  # Strict TypeScript check
npm test                       # Unit & contract tests
npm run pack:steady-ui         # Build & pack @steady-ui/studio
npm run pack:notes             # Build & pack @steady-ui/notes
npm run check:steady-ui-package
npm run check:notes-package
npm run check:steady-ui-usage
npm run check:studio-api
```

---

## Documentation

- **Design Principles**: [DESIGN.md](DESIGN.md) (Studio) · [packages/notes/DESIGN.md](packages/notes/DESIGN.md) (Notes)
- **Using in New Projects**: [docs/USE-IN-NEW-PROJECT.md](docs/USE-IN-NEW-PROJECT.md)
- **Release & Verification**: [docs/RELEASE.md](docs/RELEASE.md) · [CHANGELOG.md](CHANGELOG.md)
- **Contributing**: [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md)

## License

[MIT](LICENSE) © Steady UI Contributors
