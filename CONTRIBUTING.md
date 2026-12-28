# Contributing to Steady UI

Thank you for your interest in contributing to **Steady UI**!

Steady UI is an opinionated, agent-ready React UI system focused on calm visual hierarchy, restrained tokens, and verifiable component contracts. Contributions that improve visual craft, accessibility, keyboard interaction, documentation, and test coverage are warmly welcome.

## Project Structure

- `packages/studio/` — `@steady-ui/studio`: high-density desktop tools, AI workbenches, forms, data grids, and 22 chart primitives (`--cx-*` / `.cx-theme`).
- `packages/notes/` — `@steady-ui/notes`: Swiss Crisp content galleries, Markdown reader/editor, and AI companion UI (`--jn-*` / `.jn-theme`).
- `workbench/` — local interactive component gallery, build tooling, and automated verification suite.

## Local Development

Requires **Node.js 24+**.

```bash
cd workbench
npm ci
npm run dev
```

## Verification Before Opening a PR

Run the relevant checks from `workbench/`:

```bash
# Type checking & workbench build
npm run check
npm run build

# Unit & contract tests
npm test

# Build, pack, and validate standalone packages
npm run pack:steady-ui
npm run check:steady-ui-package
npm run check:studio-api

npm run pack:notes
npm run check:notes-package
```

## Design & Engineering Guidelines

1. **Preserve visual restraint**: Read [DESIGN.md](DESIGN.md) (Studio) and [packages/notes/DESIGN.md](packages/notes/DESIGN.md) (Notes) before modifying styles or adding variants.
2. **Keep theme isolation intact**: Studio tokens live under `.cx-theme` / `--cx-*`; Notes tokens live under `.jn-theme` / `--jn-*`. Never leak styles across packages.
3. **Verify both themes and narrow viewports**: Every visual change should be checked in light mode, dark mode, desktop width, and mobile width (`390px`), including keyboard focus and `prefers-reduced-motion`.
4. **Update documentation and API snapshots**: When public props or exports change, update the corresponding `AI-GUIDE.md`, gallery example, and run `npm run update:studio-api` after reviewing the diff.

## Submitting a Pull Request

- Keep PRs focused on a single bug fix, polish item, or component enhancement.
- Include before/after screenshots for UI changes (light + dark when relevant).
- Follow conventional commit prefixes (`feat:`, `fix:`, `polish:`, `docs:`, `chore:`).
