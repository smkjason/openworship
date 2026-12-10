# OpenWorship

A simple, beautiful, open-source presenter for church lyrics and Bible verses.

OpenWorship is a desktop app built with Electron and TypeScript. One **operator window** controls any number of independent **output windows**: point one at the sanctuary projector, another at a livestream encoder or confidence monitor.

> **Status:** early v0.1 scaffold. The operator can step through placeholder slides; song and Bible libraries come next.

## Features (v0.1)

- Operator window with a slide grid, **Prev / Next / Blank** controls and keyboard shortcuts
- Two output windows open at startup; add more with **+ Output**
- Outputs go fullscreen on external displays automatically when they are connected
- Large, high-contrast, centered text designed for projectors and streams

### Keyboard shortcuts (operator window)

| Key                         | Action             |
| --------------------------- | ------------------ |
| `→` / `↓` / `Space` / `PgDn` | Next slide         |
| `←` / `↑` / `PgUp`           | Previous slide     |
| `B`                          | Toggle blank screen |

## Getting started

Requires [Node.js](https://nodejs.org/) 20 or newer.

```bash
git clone https://github.com/smkjason/OpenWorship.git
cd OpenWorship
npm install
npm run dev
```

### Scripts

| Script              | Description                                          |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Build and launch the app                             |
| `npm run build`     | Compile TypeScript and copy assets into `dist/`      |
| `npm start`         | Launch the already-built app                         |
| `npm run typecheck` | Type-check without emitting files                    |
| `npm run dist`      | Package installers with electron-builder (`release/`) |

## Project structure

```
src/
  main/        Electron main process: windows, state, IPC, preload bridge
  renderer/
    operator/  Operator control UI
    output/    Fullscreen lyrics/verse display
  shared/      Types shared by main and renderers
scripts/       Build helpers
```

The main process owns the presentation state. Renderers send commands (`next`, `prev`, `goto`, …) over IPC through a sandboxed preload bridge (`window.openworship`), and the main process broadcasts the new state to every window.

## License

OpenWorship is free software licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only).

You may use, study, share and modify it. If you distribute a modified version, or run one for users over a network, you must make your source code available under the same license.
