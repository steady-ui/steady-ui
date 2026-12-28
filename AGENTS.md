# Steady UI · Contributor & Agent Guide

Steady UI is an independent, opinionated React UI system consisting of two CSS-isolated packages:

- `packages/studio/` (`@steady-ui/studio`): High-density desktop tools, AI agent workbenches, forms, data grids, and 22 chart primitives (`.cx-theme` / `--cx-*`). See [DESIGN.md](DESIGN.md) and [packages/studio/AI-GUIDE.md](packages/studio/AI-GUIDE.md).
- `packages/notes/` (`@steady-ui/notes`): Swiss Crisp collection gallery, Markdown reader, AI companion, and writing space (`.jn-theme` / `--jn-*`). See [packages/notes/DESIGN.md](packages/notes/DESIGN.md) and [packages/notes/AI-GUIDE.md](packages/notes/AI-GUIDE.md).

## Key Commands (run inside `workbench/`)

- `npm ci` — Install build & test dependencies (Node.js 24+)
- `npm run check` — Strict TypeScript checks across Studio and Notes
- `npm test` — Unit & contract test suite
- `npm run pack:steady-ui` / `npm run pack:notes` — Build & pack standalone tarballs
- `npm run check:studio-api` — Verify public API snapshot
- `npm run check:steady-ui-package` / `npm run check:notes-package` — Independent consumer tests
- `npm run build:docs` — Generate static SEO/AEO docs site + `/llms.txt` + `/sitemap.xml` under `site/dist/`

## Hard Rules

1. Keep aesthetic craft locked inside semantic components and CSS custom properties; verify both light & dark themes and desktop (1440px) & mobile (390px) viewports.
2. Keep `@steady-ui/studio` (`--cx-*`) and `@steady-ui/notes` (`--jn-*`) CSS completely isolated.
3. Never commit secrets, local absolute paths, or private registry domains.
