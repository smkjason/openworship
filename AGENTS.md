# AGENTS.md

Guidance for AI agents and other contributors working in this repository. Read [VISION.md](VISION.md) for why we are building this and [ROADMAP.md](ROADMAP.md) for what comes next; work on the current tier unless asked otherwise.

**If anything is unclear or a decision has real trade-offs, ask the maintainer instead of guessing.**

## What this repo is

OpenWorship is an open-source (AGPL-3.0-only) desktop app for presenting song lyrics and Bible verses in church services. One operator window controls several independent output windows (projector, livestream, confidence monitor).

## Workflow

- **Commit directly to `main`** for now. No feature branches or pull requests unless asked.
- Run `npm run check` (type-check + lint + format check) before every commit; it must pass.
- Make the smallest change that solves the task. Don't refactor or reformat unrelated code.
- Match existing patterns before inventing new ones.

## Tech stack

| Area        | Choice                                                               |
| ----------- | -------------------------------------------------------------------- |
| Runtime     | Electron (main process + sandboxed renderers)                        |
| Language    | TypeScript, strict (`tsconfig.main.json`, `tsconfig.renderer.json`)  |
| UI          | Plain DOM + CSS, no UI framework yet. Ask before adding one.         |
| Build / dev | Vite (renderer pages, main and preload bundles; dev server with HMR) |
| Lint        | Oxlint, type-aware, maximally strict (`.oxlintrc.json`)              |
| Format      | Oxfmt (`.oxfmtrc.json`)                                              |
| Type-check  | `tsc -b` (no emit; Vite does the building)                           |
| Packaging   | electron-builder (`electron-builder.yml`; Release workflow on tags)  |

Prefer tools from the VoidZero ecosystem (Vite, Vitest, Oxlint, Oxfmt, Rolldown) for dev tooling. Keep dependencies minimal and avoid heavy frameworks unless clearly needed.

## Commands

```bash
npm run dev      # Vite dev server + Electron (restart after changing src/main)
npm run build    # Production build into dist/
npm start        # Run the built app
npm run check    # typecheck + lint + format:check
npm run lint:fix # Apply safe lint fixes
npm run format   # Format everything
```

## Layout

```
src/main/            Electron main process: windows, presentation state, IPC
src/main/preload.ts  Exposes window.openworship (bundled as a single file)
src/renderer/        Operator and output pages; renderer/shared has the slide renderer
src/shared/types.ts  Types and IPC channel names shared by all processes
scripts/             Vite build/dev scripts
```

## Architecture

- The **main process owns all state** (library, live slide, cleared). Renderers send `Command`s over IPC; main validates them, updates state, and broadcasts a `PresentationState` to every window.
- Output windows and operator thumbnails share one renderer (`src/renderer/shared/slide.ts` + `slide.css`). Slide sizing uses container query units, so wrap every `.slide-render` in a `.slide-frame`.
- Songs are `.ows` files (plain-text format in `src/shared/song-format.ts`) in the user's `Documents/OpenWorship/Songs` folder, read and written by `src/main/song-files.ts` and edited in the operator's song editor (`src/renderer/operator/song-editor.ts`). The folder is seeded from the sample songs on first run. Saved setlists are `.owsl` files (one presentation id per line) in `Documents/OpenWorship/Setlists`, handled by `src/main/setlist-files.ts`. Bible passages are looked up offline from `data/kjv.json.gz` (`src/main/bible.ts`; see `data/README.md`) and listed by `src/main/scripture.ts`. `scripts/electron-build.mjs` copies `data/` into `dist/data/`. Background images and videos come from `Documents/OpenWorship/Backgrounds` and reach pages only through the `ow-media:` scheme (`src/main/media.ts`), which serves nothing else. Only use public-domain texts (e.g. KJV, old hymns) in the repo.

## Rules to keep

- **Lint:** every Oxlint category is `error`. Don't disable rules or add `oxlint-disable` comments to make code pass; fix the code. A rule may be turned off only when it contradicts another rule, bans a core language feature, or duplicates the formatter. Explain each exception in a comment in `.oxlintrc.json`.
- **Electron security** ([checklist](https://www.electronjs.org/docs/latest/tutorial/security)): keep `sandbox`, `contextIsolation`, `nodeIntegration: false`, the CSP meta tags, blocked navigation/popups/webviews, denied permissions, and IPC sender + payload validation. Never expose `ipcRenderer` or Node APIs directly to pages.
- The sandboxed preload can only `require('electron')`. It is bundled into one file, so it may import from `src/shared`.
- Node built-ins are not allowed in `src/renderer` (enforced by lint).
- UI: keep the presenter-style layout (library | slides | live). It is inspired by common worship presenters but must not copy any product's visuals, icons or branding.

## Environment notes

- The Electron binary downloads on first launch, not during `npm install`.
- `app.enableSandbox()` makes Electron refuse to run as root, as in some CI/cloud containers. To smoke-test there, run a scratch copy of `dist/` with that line removed and pass `--no-sandbox`. Don't change the source.
- There is no automated test suite yet. If you add one, use Vitest; for Electron end-to-end tests, Playwright's `_electron` works.
