# AGENTS.md

Guidance for AI agents and contributors working in this repository.

## Project

`heat` is a single-page app for designing **low-temperature heating systems**
(e.g. heat-pump-driven setups with low flow temperatures). Built with **Lit 3 +
TypeScript + Vite** and deployed to GitHub Pages at
<https://danmux.github.io/heat/>.

## Toolchain

- **Node 20+** (`.nvmrc`). Install with `nvm install 20` or
  `brew install node@20`.
- Vite (bundler/dev server), Vitest + `@open-wc/testing` (unit tests),
  ESLint flat config + Prettier.

## Commands

```bash
npm install        # install deps; commit the resulting package-lock.json
npm run dev        # dev server with HMR
npm run test       # unit tests (Vitest + jsdom)
npm run lint       # ESLint + Prettier check (must pass)
npm run format     # auto-fix formatting
npm run build      # tsc --noEmit + vite build -> dist/
npm run preview    # serve the production build locally
```

**Before committing, `npm run lint && npm run test && npm run build` must all
pass** — this is exactly what CI runs.

## Layout

| Path              | Purpose                                              |
| ----------------- | ---------------------------------------------------- |
| `src/index.ts`    | Entry point; imports register custom elements.       |
| `src/components/` | Lit components — **one component per file**.         |
| `src/state/`      | App state (`@lit/context` store + context token).    |
| `src/styles/`     | Shared CSS (`tokens.ts` design tokens, base styles). |
| `src/types/`      | Domain model (`Room`, `Emitter`, `HeatingSystem`).   |
| `src/utils/`      | Pure helpers (no DOM/Lit imports).                   |
| `test/`           | `*.test.ts` specs, mirroring `src/`.                 |

## Conventions

- **Components**: one per file, named `<feature>-<thing>.ts`, registered with
  `@customElement('heat-...')`. Always declare the tag in
  `HTMLElementTagNameMap` for type-safety.
- **State**: the root `<heat-app>` owns the single `HeatingStore` and `@provide`s
  it via context; descendants `@consume` it rather than prop-drilling. Add
  mutation methods to the store instead of mutating shared state inline.
- **Styling**: reference design tokens via `var(--...)` from `tokens.ts`; don't
  hard-code colours/spacing in component styles.
- **Imports**: use explicit `.ts` extensions (the tsconfig enables
  `allowImportingTsExtensions`).
- **Domain calc**: keep heating calculations as pure functions in `src/utils/`
  consuming the `src/types/` model, so they are unit-testable without the DOM.
- Match the style of surrounding code; keep `lint` clean (no warnings).

## Deployment

CircleCI (`.circleci/config.yml`) builds on every push and, on `main`, publishes
`dist/` to the `gh-pages` branch via the `gh-pages` CLI, authenticated with the
`GH_PAGES_TOKEN` CircleCI env var. The Vite `base` is `/heat/` because the site
is served from a project sub-path — keep it in sync with the repo name. See
`README.md` for the one-time CircleCI/Pages setup.
