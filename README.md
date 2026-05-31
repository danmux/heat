# heat

A single-page app for designing **low-temperature heating systems** — built with
[Lit](https://lit.dev), TypeScript and Vite.

Deployed as a GitHub project page at **https://danmux.github.io/heat/**.

## Project structure

```
.
├─ .circleci/config.yml     # build → test → deploy pipeline
├─ public/                  # static assets copied verbatim (favicon …)
├─ src/
│  ├─ index.ts              # entry point — registers root component
│  ├─ components/           # Lit components (one per file)
│  │  └─ heat-app.ts        # root app shell (owns + provides the store)
│  ├─ state/                # app state
│  │  └─ store.ts           # @lit/context store + context token
│  ├─ styles/               # shared CSS
│  │  └─ tokens.ts          # design tokens + base styles
│  ├─ types/                # domain model
│  │  └─ heating.ts         # Room / Emitter / HeatingSystem types
│  └─ utils/                # pure helpers
│     └─ format.ts          # units / formatting
├─ test/                    # Vitest + @open-wc/testing specs
├─ index.html               # app host page
├─ vite.config.ts           # base:'/heat/' + Vitest config
├─ tsconfig.json
├─ eslint.config.js         # flat config (ts + lit + wc)
└─ .prettierrc
```

## Requirements

- **Node 20+** (see `.nvmrc`). Node is not currently installed on this machine;
  install it (e.g. `nvm install 20`) before running the commands below.

## Develop

```bash
npm install        # first run also generates package-lock.json — commit it!
npm run dev        # start Vite dev server with HMR
npm run test       # run unit tests (Vitest + jsdom)
npm run lint       # ESLint + Prettier check
npm run format     # auto-format
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
```

> **Important:** commit the generated `package-lock.json`. CI uses `npm ci`,
> which requires a lockfile.

## Deployment (CircleCI → GitHub Pages)

Every push runs **build** (install → lint → test → build). On `main`, the
**deploy** job publishes `dist/` to the `gh-pages` branch, which GitHub Pages
serves at `https://danmux.github.io/heat/`.

### One-time setup

1. **Connect the repo in CircleCI** — set up the `danmux/heat` project at
   <https://app.circleci.com>.
2. **Create a GitHub token** — a
   [fine-grained PAT](https://github.com/settings/tokens?type=beta) scoped to
   the `danmux/heat` repository with **Contents: Read & Write**.
3. **Add it to CircleCI** — Project Settings → Environment Variables → add
   `GH_PAGES_TOKEN` = the token from step 2.
4. **Enable Pages** — after the first successful deploy, go to the repo's
   Settings → Pages and set **Source = `gh-pages` branch / `/ (root)`**.

> Prefer SSH? Instead of a PAT, add a write-enabled
> [deploy key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys)
> to the repo and the matching private key to CircleCI ("Additional SSH Keys"),
> then change the `--repo` URL in `.circleci/config.yml` to the SSH form
> `git@github.com:danmux/heat.git`.

## License

MIT — see [LICENSE](./LICENSE).
