# AGENTS.md

PIXEL LAB — a pixel-art editor. The pixel engine is imperative TypeScript in `src/core/`, the UI is React + Tailwind, and Vite builds the app. There are no tests.

## Run and verify

- Requires Bun ≥ 1.2 (or Node ≥ 20.19) and `bun install` once; this project now has dependencies (`bun.lock` is committed).
- `bun run dev` — Vite dev server at `http://127.0.0.1:8137/index.html` with HMR. `HOST`/`PORT` from `vite.config.ts`; `strictPort` is on.
- `bun run build` — `tsc --noEmit` then `vite build` into `dist/` (gitignored). `bun run build:prod` adds minification.
- `bun run preview` / `bun run start` — serve the built `dist/` on the same address.
- There is no `file://` mode anymore: Vite emits absolute `/assets/...` URLs, so use the dev server or preview.
- For autosave-across-reload checks use HTTP. `localStorage` is origin-scoped, so `localhost` and `127.0.0.1` hold different drawings.
- Verify changes by exercising the UI in a browser; there is nothing to lint or test beyond `tsc`.

## Architecture

- `src/main.tsx` is the only entrypoint. Boot order: `storage.load()` → `seedInvader()` when nothing was restored → `frames.ensure()` → `subscribeUI(syncEditor)` → `syncEditor()` → render `<App/>`.
- `src/core/*.ts` is the imperative engine and the source of truth. It owns `editorState` (persisted drawing + settings) and `runtimeState` (session-only: history, drag/hover, save timer, playback timer, DPR). Mutate the objects in place and import them directly.
- React never owns drawing state. `src/store/editor.ts` projects `editorState`/`runtimeState` into a Zustand store (`useEditor`) and exposes `editorActions`. `syncEditor()` refreshes the projection; `core` must not import the store.
- `src/core/ui-signal.ts` is the one-way bridge: core calls `notifyUI()` after mutations, `main.tsx` subscribes it to `syncEditor`. If you mutate `editorState`/`runtimeState` manually, call `notifyUI()` (or `syncEditor()` from the UI layer) or the DOM will not update.
- Components live in `src/components/`; generic primitives in `src/components/ui/` (`Button`, `Icon`, `Panel`, `Slider`, `Stepper`, `Toggle`, `Select`). Hooks in `src/hooks/` handle hotkeys, pointer input and save-on-unload.
- Function-level cycles exist (`canvas` ↔ `frames` ↔ `history`, `actions` ↔ `colors`). They are safe because modules only touch each other inside functions called after boot; do not add top-level reads of a cyclic module.
- Canvases are attached by refs: `CanvasStage` calls `canvas.attach({ art, ov, vp, wrap })` and detaches on unmount; `PreviewPanel` calls `canvas.attachPreview(cv)`. There is no `dom.js`.
- `src/core/types.ts` holds shared types; `config.ts` holds `LSKEY`, `MAX_FRAMES`, `FRAME_KEYS`, `PALETTES`, `TOOLS`.
- Sprite-sheet code lives in `src/core/sheet.ts`: `sheet.build` lays frames out (row/2/4/8/square + gap), `sheet.json` writes frame rects and a `play` animation, `sheet.importSheet` slices a PNG grid into frames. Export goes through `actions.exportSheet`/`exportSheetJSON`; import replaces or appends frames, pushes history and ends with `canvas.rebuild()` + `frames.paintAll()`.

## Pixel / render pipeline

- `editorState.px` is an RGBA `Uint8ClampedArray` of length `w*h*4`, row-major; empty pixels are alpha 0.
- After mutating pixels call `canvas.render()`. Hover/shape previews only need `canvas.drawOverlay()`.
- After replacing `editorState.px` or changing `editorState.w`/`editorState.h`, call `canvas.rebuild()` first, then `computeFit()`/`render()`. `ImageData` is bound to the old buffer and will be stale otherwise. `history.applySnap` and `editorActions.resize` are the reference patterns.
- `editorState.cell = fitCell * zoom`; `zoom` is relative to fit, clamped 0.25–4 (UI 25–400%), not absolute pixels. Canvas width/height clamp to 4–64. `canvas.applyCell()` sizes the wrap, both canvases and the checkerboard `--cell`.
- Shapes are previewed during drag and committed on pointerup via `expandCells(shapeCells(...))`; brush size and mirror symmetry are applied there and in `plotBrush`.
- Call `history.push()` before mutating the buffer. Snapshots contain all frames + active index, capped at 100; undo/redo replaces `editorState.px` and re-runs rebuild. Do not push or undo mid-drag (`runtimeState.drag` guards this).
- `src/core/frames.ts` owns `editorState.frames` with the invariant `editorState.px === editorState.frames[editorState.frameIndex]`. Frame thumbnails are registered by `FrameThumb` through `frames.registerThumb(i, cv)` and painted with `putImageData`; `canvas.render()` repaints the active thumbnail. `frames.addFromImage(image)` inserts a frame read from a PNG after the current one (fitted into the canvas without smoothing); `FramesPanel` triggers it through a hidden file input.
- `src/core/selection.ts` owns the selection tools: the marquee, internal clipboard and the floating layer `runtimeState.float` live in `runtimeState` (session-only, not in snapshots). `runtimeState.selection` is a `Selection` union — a rectangle (`kind: 'rect'`) or a per-cell mask (`kind: 'mask'`). The `wand` tool (`W`, «Объект») fills that mask with an 8-connected BFS over `alpha > 0`; `Shift` adds and `Alt`/right-click subtracts. `Sel.contains` checks the mask bit, so a drag must start on a selected pixel. Float and clipboard carry an optional `mask`; masked pixels are copied/erased/stamped individually and transparent source pixels never overwrite the destination. Drag modes `select`/`select-move` are implemented in `useCanvasPointer`; the marquee is drawn in `canvas.drawOverlay()`. Dragging inside a marquee lifts pixels into the floating layer without touching `editorState.px`; `canvas.render()` composes the hole plus the moved block, and the layer can be dragged past the canvas edges — `commitFloat()` crops everything outside and clips the marquee, and a fully outside non-copy layer warns with a toast. `Enter` ends the move exactly like a click outside: `Sel.finish()` commits the layer and drops the marquee. `Esc` discards the uncommitted layer through `Sel.deselect()` (the canvas stays as it was before the selection) and also clears the marquee. `editorActions.selectAll`/`deselect`/`finishSelection`/`deleteSelection`/`cutSelection`/`copySelection`/`pasteSelection` wrap it. `Delete` deletes the selection when one exists, otherwise clears the frame; the «Очистить» button (`editorActions.clear`) clears the frame and also drops the selection. Switching between `select` and `wand` keeps the selection; switching to any other tool commits the float and drops it.

## Persistence

- Key `pixel-lab-v1` (`config.LSKEY`), snapshot schema `v: 2` (`frames` base64 array, `frameIndex`, `fps`, `onion`; `v: 1` is accepted as a single frame). `storage.load()` validates dimensions, buffer lengths, palettes, tool ids, and hex colors; invalid data is ignored and the seed sprite is drawn.
- If you change the snapshot shape, bump `v` in both `storage.save` and `storage.load`.
- Saves go through `storage.queue()` (500 ms debounce); `storage.save()` forces one, and `useAutosave` flushes on `beforeunload`/`visibilitychange`. `canvas.render()` already queues a save.
- `storage.status`/`savedAt` drive the header indicator (`Автосохранение` → `Сохранено`), and every save calls `notifyUI()`.

## UI conventions

- All user-facing text and code comments are Russian; keep new strings Russian and `index.html` `lang="ru"`.
- Tailwind v4 CSS-first: theme tokens are declared in `@theme` inside `src/styles/index.css` (`--color-mag`, `--color-cyan`, …), exposed as utilities like `bg-surface`, `text-dim`, `border-line2`, `font-px`. Add new design tokens there, not in ad-hoc CSS.
- `src/styles/index.css` also keeps the irreducible CSS: background/nebula/scanlines, `.icon`, `.pixelated`, `.checker-bg`, `.range`, keyframes/`anim-*` utilities, scrollbars, reduced-motion.
- Components are laid out with Tailwind classes. Breakpoints: `<921px` stacked mobile (sticky header + tool rail, stage ~60vh, panels grid), `≥921px` app shell with 280px sidebar, `≥1151px` 306px sidebar and the status-bar hint. Prefer `min-[921px]:`/`max-[920px]:` to match the existing design.
- Icons come from the inline SVG sprite in `index.html` (`#i-<name>`) via `components/ui/Icon.tsx`. Tools render `#i-<tool.id>`, so adding a tool requires a `config.TOOLS` entry, a matching `<symbol id="i-...">` and the name in the `IconName` union (`ui/Icon.tsx`).
- Tool hotkeys match physical keys via `e.code` (layout-independent); `?` uses `e.key`. Key handling is disabled while focus is in `input`/`select`/`textarea` (except `Esc`, which blurs). When changing shortcuts, update `src/core/config.ts`, `src/hooks/useHotkeys.ts`, `src/components/HelpDialog.tsx`, and `structure.md`.
- UI handlers should go through `editorActions` where one exists; direct `editorState` mutation is for core modules. Right-click on the viewport is a drawing input (`contextmenu` is prevented) and paints the secondary color; on palette/recent swatches it sets the secondary color.
- The help dialog is a native `<dialog>` opened via `editorActions.openHelp()`; keep backdrop/Esc closing behavior.
- `SheetPanel` holds sheet export options; `SheetDialog` (native `<dialog>`, `sheetOpen`) does PNG import. While `sheetOpen` is true, `useHotkeys` ignores shortcuts so the dialog handles `Esc` itself.

## Gotchas

- Audio requires a user gesture: the `AudioContext` is created lazily in `core/feedback.ts`; don't autoplay sounds on load.
- Clipboard copy (`actions.copy`) still degrades to a "use Download PNG" toast when the Clipboard API is unavailable or permission is denied.
- Toasts are capped at 3 and live ~3 s; subscribe through `subscribeToasts` (React renders them in `Toasts.tsx`).
- Recent colors are capped at 10 on load; export scale is restricted to `1/4/8/16`.
- `dist/` is generated: never edit it by hand. Keep `bun run dev` running or rerun `bun run build` after changes.
