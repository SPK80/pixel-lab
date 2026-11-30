# AGENTS.md

PIXEL LAB — a pixel-art editor in plain HTML/CSS/JS. No build step, no package manager, no dependencies, no tests, no git. `structure.md` (Russian) is the detailed file-by-file map; keep it in sync when adding modules/IDs/shortcuts.

## Run and verify

- Open `index.html` directly (`file://`) — no server required.
- For autosave-across-reload checks, serve over HTTP: `python -m http.server 8137 --bind 127.0.0.1`, then open `http://127.0.0.1:8137/index.html`.
- `localStorage` is origin-scoped: `file://` and `http://127.0.0.1:8137` have separate saved drawings.
- There is nothing to lint/typecheck/test; verify changes by exercising the UI in a browser.

## Architecture

- No ES modules/bundler. Every file is an IIFE registering one section on the global `window.PL` (started by `window.PL = window.PL || {}` at the end).
- Script order in `index.html` is the dependency graph and is load-bearing: modules capture `PL.S`, `PL.rt`, `PL.dom` and sibling APIs into `const`s at load (e.g. `const S = PL.S, D = PL.dom`). A new module must be included before `main.js` and after everything it references.
- `boot()` in `js/main.js` is the only entrypoint (restore state → seed sprite → module `init()`s → sync controls → `ResizeObserver`).
- Never reassign `PL.S`, `PL.rt`, or `PL.dom` (e.g. `PL.S = {...}`); modules hold references to the original objects. Mutate fields in place.
- `PL.S` = persisted drawing + settings, `PL.rt` = session-only (history stacks, drag/hover, save timer), `PL.dom` = cached elements and 2D contexts. `js/dom.js` eagerly resolves every ID, so any ID it lists must exist in `index.html` before load.
- Three canvases: `art` (actual image), `ov` (grid/mirror/shape/brush preview), `pv` (side preview). `art` is rendered through `S.img = new ImageData(S.px, ...)` created by `PL.canvas.rebuild()` and shares the same array.
- `js/frames.js` owns `S.frames` (array of RGBA buffers) with the invariant `S.px === S.frames[S.frameIndex]`. Switching frames rebuilds `ImageData`; every pixel edit still mutates `S.px` and calls `PL.canvas.render()`, which syncs frame thumbnails via `PL.frames.syncUI()`.

## Pixel / render pipeline

- `S.px` is an RGBA `Uint8ClampedArray` of length `w*h*4`, row-major; empty pixels are alpha 0.
- After mutating pixels call `PL.canvas.render()`. Hover/shape previews only need `PL.canvas.drawOverlay()`.
- After replacing `S.px` or changing `S.w`/`S.h`, call `PL.canvas.rebuild()` first, then `computeFit()`/`render()`/`syncSizeUI()`. `ImageData` is bound to the old buffer and will be stale otherwise. `history.applySnap` and `controls.resizeCanvas` are the reference patterns.
- `S.cell = fitCell * zoom`; `zoom` is relative to fit, clamped 0.25–4 (UI 25–400%), not absolute pixels. Canvas width/height clamp to 4–64.
- Shapes are previewed during drag and committed on pointerup via `expandCells(shapeCells(...))`; brush size and mirror symmetry are applied there and in `plotBrush`.
- Call `PL.history.push()` before mutating the buffer. Snapshots are `{w, h, px.slice()}`, capped at 100; undo/redo replaces `S.px` and re-runs rebuild. Do not push or undo mid-drag (`rt.drag` guards this).

## Persistence

- Key `pixel-lab-v1` (`PL.config.LSKEY`), snapshot schema `v: 2` (`frames` base64 array, `frameIndex`, `fps`, `onion`; `v: 1` is accepted as a single frame). `storage.load()` validates dimensions, buffer lengths, palettes, tool ids, and hex colors; invalid data is ignored and the seed sprite is drawn.
- If you change the snapshot shape, bump `v` in both `storage.save` and `storage.load`.
- Saves go through `PL.storage.queue()` (500 ms debounce); `PL.storage.save()` forces one, and `boot()` saves on `beforeunload`. `canvas.render()` already queues a save, so drawing handlers rarely need to call it.

## UI conventions

- All user-facing text and code comments are Russian; keep new strings Russian and `index.html` `lang="ru"`.
- CSS lives in `css/`, split into `base.css`, `layout.css`, `controls.css`, `statusbar.css`, `overlays.css`, `responsive.css` and loaded in that order from `index.html`; theme colors are CSS vars (`--mag`, `--cyan`, `--lime`, …). `.wrap.solid` hides the checkerboard; `.vp.can-pan` enables the space-drag cursor/behavior.
- Icons come from the inline SVG sprite in `index.html` (`#i-<name>`). Tools render `#i-<tool.id>`, so adding a tool requires both a `PL.config.TOOLS` entry and a matching `<symbol id="i-...">`.
- Tool hotkeys match physical keys via `e.code` (layout-independent); `?` uses `e.key`. Key handling is disabled while focus is in `input`/`select`/`textarea` (except `Esc`, which blurs). When changing shortcuts, update `js/config.js`, `js/hotkeys.js`, the help dialog in `index.html`, and `structure.md`.
- There is no reactive framework: toggle/select handlers must update `S`, call `PL.storage.queue()`, and explicitly refresh the DOM/overlay (see `bindToggle` in `controls.js`).
- Right-click on the viewport is a drawing input (`contextmenu` is prevented) and paints the secondary color; on palette/recent swatches it sets the secondary color.

## Gotchas

- Audio requires a user gesture: the `AudioContext` is created lazily in `feedback.js`; don't autoplay sounds on load.
- Clipboard copy (`copyImage`) fails on `file://` or without permission and intentionally degrades to a "use Download PNG" toast.
- Recent colors are capped at 10 on load; export scale is restricted to `1/4/8/16`.
- `structure.md` claims modules resolve dependencies through `PL` at call time. That is only partly true — most capture references at load, which is why script order matters.
