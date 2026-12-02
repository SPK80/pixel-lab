# AGENTS.md

PIXEL LAB — a pixel-art editor. Source is plain ES modules in `src/`, bundled by Bun into a single browser IIFE (`dist/app.js`). CSS is plain files, no framework, no runtime dependencies, no tests.

## Run and verify

- Requires Bun ≥ 1.2. There are no dependencies, so `bun install` is not needed (Bun creates no lockfile for an empty install).
- `bun run build` — bundles `src/main.js` → `dist/app.js` + `dist/app.js.map`. `dist/` is gitignored and generated; never edit it by hand.
- `bun run dev` — builds, serves the repo at `http://127.0.0.1:8137/index.html`, watches `src/` and rebuilds + reloads the page over SSE; changes in `css/` and `index.html` only reload it. `PORT`/`HOST` env vars override the address.
- `bun run start` — serves the already-built app (no watching); `bun run build:prod` — minified build.
- `index.html` also works after `bun run build` by opening it directly (`file://`), because the bundle is an IIFE.
- For autosave-across-reload checks use HTTP (`bun run dev`). `localStorage` is origin-scoped: `file://` and `http://127.0.0.1:8137` have separate saved drawings.
- There is nothing to lint/typecheck/test; verify changes by exercising the UI in a browser.

## Architecture

- ESM only: every file in `src/` exports its API and imports what it needs; there is no `window.PL` global anymore.
- Import statements are the dependency graph. A new module is added by importing it from the module that uses it (and, for side-effectful `init()` modules, from `src/main.js`).
- `src/main.js` is the only entrypoint. `boot()` (restore state → seed sprite → module `init()`s → sync controls → `ResizeObserver`) runs after all imports are evaluated.
- `src/state.js` exports `S` (persisted drawing + settings) and `rt` (session-only: history stacks, drag/hover, save timer); `src/dom.js` exports `dom` (cached elements and 2D contexts). Import the objects themselves, not copies, and mutate fields in place.
- Function-level cycles exist (`canvas` ↔ `frames` ↔ `history`, `actions` ↔ `colors`, `hotkeys` ↔ `help`). They are safe because modules only touch each other inside functions called after `boot()`; do not add top-level reads of a cyclic module.
- Bun bundles with `target: "browser"`, `format: "iife"`, no code splitting. `src/main.js` is the only entrypoint, so a new module must be reachable from it via imports.
- Three canvases: `art` (actual image), `ov` (grid/mirror/shape/brush preview), `pv` (side preview). `art` is rendered through `S.img = new ImageData(S.px, ...)` created by `canvas.rebuild()` and shares the same array.
- `src/frames.js` owns `S.frames` (array of RGBA buffers) with the invariant `S.px === S.frames[S.frameIndex]`. Switching frames rebuilds `ImageData`; every pixel edit still mutates `S.px` and calls `canvas.render()`, which syncs frame thumbnails via `frames.syncUI()`.

## Pixel / render pipeline

- `S.px` is an RGBA `Uint8ClampedArray` of length `w*h*4`, row-major; empty pixels are alpha 0.
- After mutating pixels call `canvas.render()`. Hover/shape previews only need `canvas.drawOverlay()`.
- After replacing `S.px` or changing `S.w`/`S.h`, call `canvas.rebuild()` first, then `computeFit()`/`render()`/`syncSizeUI()`. `ImageData` is bound to the old buffer and will be stale otherwise. `history.applySnap` and `controls.resize` are the reference patterns.
- `S.cell = fitCell * zoom`; `zoom` is relative to fit, clamped 0.25–4 (UI 25–400%), not absolute pixels. Canvas width/height clamp to 4–64.
- Shapes are previewed during drag and committed on pointerup via `expandCells(shapeCells(...))`; brush size and mirror symmetry are applied there and in `plotBrush`.
- Call `history.push()` before mutating the buffer. Snapshots are `{w, h, px.slice()}` (actually all frames + index), capped at 100; undo/redo replaces `S.px` and re-runs rebuild. Do not push or undo mid-drag (`rt.drag` guards this).

## Persistence

- Key `pixel-lab-v1` (`config.LSKEY`), snapshot schema `v: 2` (`frames` base64 array, `frameIndex`, `fps`, `onion`; `v: 1` is accepted as a single frame). `storage.load()` validates dimensions, buffer lengths, palettes, tool ids, and hex colors; invalid data is ignored and the seed sprite is drawn.
- If you change the snapshot shape, bump `v` in both `storage.save` and `storage.load`.
- Saves go through `storage.queue()` (500 ms debounce); `storage.save()` forces one, and `boot()` saves on `beforeunload`. `canvas.render()` already queues a save, so drawing handlers rarely need to call it.

## UI conventions

- All user-facing text and code comments are Russian; keep new strings Russian and `index.html` `lang="ru"`.
- CSS lives in `css/`, split into `base.css`, `layout.css`, `controls.css`, `statusbar.css`, `overlays.css`, `responsive.css` and loaded in that order from `index.html`; theme colors are CSS vars (`--mag`, `--cyan`, `--lime`, …). `.wrap.solid` hides the checkerboard; `.vp.can-pan` enables the space-drag cursor/behavior. CSS is not bundled.
- Icons come from the inline SVG sprite in `index.html` (`#i-<name>`). Tools render `#i-<tool.id>`, so adding a tool requires both a `config.TOOLS` entry and a matching `<symbol id="i-...">`.
- Tool hotkeys match physical keys via `e.code` (layout-independent); `?` uses `e.key`. Key handling is disabled while focus is in `input`/`select`/`textarea` (except `Esc`, which blurs). When changing shortcuts, update `src/config.js`, `src/hotkeys.js`, the help dialog in `index.html`, and `structure.md`.
- There is no reactive framework: toggle/select handlers must update `S`, call `storage.queue()`, and explicitly refresh the DOM/overlay (see `bindToggle` in `controls.js`).
- Right-click on the viewport is a drawing input (`contextmenu` is prevented) and paints the secondary color; on palette/recent swatches it sets the secondary color.

## Gotchas

- Audio requires a user gesture: the `AudioContext` is created lazily in `feedback.js`; don't autoplay sounds on load.
- Clipboard copy (`copyImage`) fails on `file://` or without permission and intentionally degrades to a "use Download PNG" toast.
- Recent colors are capped at 10 on load; export scale is restricted to `1/4/8/16`.
- The bundle is generated: after changing anything in `src/`, run `bun run build` (or keep `bun run dev` open). `index.html` loads exactly one script, `dist/app.js`.
