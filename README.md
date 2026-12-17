# OpenWorship

A simple, beautiful, open-source presenter for church lyrics and Bible verses.

OpenWorship is a desktop app built with Electron and TypeScript. One **operator window** controls any number of independent **output windows**: point one at the sanctuary projector, another at a livestream encoder or confidence monitor.

> **Status:** early v0.1. Songs can be written and edited in the app, and Bible passages can be looked up offline (KJV).

See [VISION.md](VISION.md) for the project's goals, [ROADMAP.md](ROADMAP.md) for what's planned, and [AGENTS.md](AGENTS.md) for contributor and agent guidelines. Questions are welcome: please ask rather than guess.

## Features (v0.1)

- Offline Bible lookup (KJV): type a reference such as `John 3:16-18`, `Ps 23` or `1 Cor 13:4-7` in the Scripture box and press Enter, and each verse becomes its own slide
- Stage monitor: switch any output from **Audience** to **Stage** to show the worship team the current slide, the next slide and a clock, even while the audience screens are cleared
- Countdown timer: type a time such as `5`, `4:30` or `90s` under **Countdown** and click **Start** to show it full-screen; Esc or any slide ends it
- Background images and looping videos: put files in `Documents/OpenWorship/Backgrounds` (**Folder** next to **Background** opens it) and pick one under **Background**; it shows behind the slides on audience outputs
- Setlist: hover a song or reading and click **+** to add it to the setlist; reorder with ↑ ↓, remove with ×. Next runs on from the last slide of one item to the first slide of the next
- Saved setlists: **Save** writes the setlist to `Documents/OpenWorship/Setlists` (named by date by default) so you can plan a service ahead; **Open** loads one, looking up its Bible readings and listing any songs it can't find
- Slides crossfade on the outputs, or cut instantly (choose under **Transition** in the Live panel)
- Operator window laid out like familiar worship presenters: library sidebar, slide grid with colored group labels, and a live preview with **Clear**
- Two output windows open at startup; add more with **+ Output**
- Outputs go fullscreen on external displays automatically when they are connected
- After a crash or restart, outputs return to the same displays with the last song and slide selected (cleared, so nothing shows until you click the slide)
- Song editor: type or paste a whole song, with live slide previews as you go (see [Adding songs](#adding-songs))
- Song search: filter the song list by words from the title or lyrics as you type (Esc clears)
- Large, high-contrast, centered text designed for projectors and streams; thumbnails are exact scaled copies of the output

### Keyboard shortcuts (operator window)

| Key                          | Action         |
| ---------------------------- | -------------- |
| `→` / `↓` / `Space` / `PgDn` | Next slide     |
| `←` / `↑` / `PgUp`           | Previous slide |
| `Esc` / `B`                  | Clear outputs  |

### Adding songs

Click **New** in the operator's Songs list, or **Edit** above a song's slides, and type or paste the lyrics. The slide grid previews the slides as you type. Click **Save** when you're done.

Songs are saved in `Documents/OpenWorship/Songs` as `.ows` files, one per song, with the song title as the file name. An `.ows` file is plain UTF-8 text in the format below, so a hymn is usually under 1 KB, and you can also write songs in any text editor. **Folder** opens the songs folder. Click **Reload** after changing files outside the app. On first launch the folder is created with a few sample hymns.

```text
[Verse 1]
Amazing grace! How sweet the sound
That saved a wretch like me!

[Chorus]
...
```

A blank line starts a new slide. A `[Label]` line names the slides that follow it until the next label.

## Installing

Download the installer for your computer from [Releases](https://github.com/smkjason/OpenWorship/releases): `.dmg` for macOS (Apple silicon `arm64` or Intel `x64`), `.exe` for Windows, or `.AppImage` for Linux.

The installers aren't code-signed yet, so the first launch needs one extra step:

- **macOS:** right-click the app and choose **Open**. If macOS says the app is damaged, run `xattr -cr /Applications/OpenWorship.app` in Terminal.
- **Windows:** on the SmartScreen prompt, click **More info**, then **Run anyway**.
- **Linux:** make the AppImage executable (`chmod +x`), then run it.

Maintainers publish a release by pushing a version tag (for example `git tag v0.2.0 && git push origin v0.2.0`). The Release workflow then builds all three installers and attaches them to a GitHub release.

## Getting started (development)

Requires [Node.js](https://nodejs.org/) 22 or newer.

```bash
git clone https://github.com/smkjason/OpenWorship.git
cd OpenWorship
npm install
npm run dev
```

The Electron binary downloads on first launch.

### Scripts

| Script              | Description                                                 |
| ------------------- | ----------------------------------------------------------- |
| `npm run dev`       | Start Vite (hot reload for the UI) and launch Electron      |
| `npm run build`     | Production build of renderer, main and preload into `dist/` |
| `npm start`         | Launch the already-built app                                |
| `npm run check`     | Type-check, lint and format-check (run before committing)   |
| `npm run typecheck` | `tsc` type-check only                                       |
| `npm run lint`      | Oxlint with type-aware rules; `lint:fix` applies safe fixes |
| `npm run format`    | Format with Oxfmt; `format:check` verifies only             |
| `npm run dist`      | Package installers for the current OS into `release/`       |

### Tooling

Dev tooling comes from the [VoidZero](https://voidzero.dev/) stack: **Vite** builds and serves the app, **Oxlint** lints, and **Oxfmt** formats. TypeScript (`tsc`) is used for type-checking only.

Linting is deliberately strict: every Oxlint category (including `pedantic`, `style` and `restriction`) is an error, with type-aware rules on. A rule is disabled only when it contradicts another rule, bans a core language feature, or duplicates the formatter; each exception is commented in `.oxlintrc.json`.

## Project structure

```
src/
  main/        Electron main process: windows, state, IPC, preload bridge
  renderer/
    operator/  Operator control UI
    output/    Fullscreen lyrics/verse display
    shared/    Slide rendering shared by output and thumbnails
  shared/      Types shared by main and renderers
scripts/       Vite build and dev scripts
```

The main process owns the presentation state. Renderers send commands (`next`, `prev`, `goto`, `clear`, …) over IPC through a sandboxed preload bridge (`window.openworship`), and the main process broadcasts the new state to every window.

### Security

The app follows Electron's [security checklist](https://www.electronjs.org/docs/latest/tutorial/security): every renderer is sandboxed with context isolation and no Node integration, pages have a strict Content Security Policy, new windows, navigation and `<webview>` are blocked, all permission requests are denied, and IPC messages are checked for sender and payload shape.

## License

OpenWorship is free software licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only).

You may use, study, share and modify it. If you distribute a modified version, or run one for users over a network, you must make your source code available under the same license.
