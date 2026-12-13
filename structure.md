# PIXEL LAB — структура проекта

Пиксельная рисовалка на React 19, TypeScript и Tailwind CSS 4. Сборка — Vite.
Пиксельный движок остаётся императивным: он живёт в `src/core/`, а React
рисует только интерфейс и читает состояние через Zustand-проекцию.

---

## Дерево файлов

```
pixel-lab/
├── index.html              корень #root, SVG-спрайт иконок, шрифты, /src/main.tsx
├── package.json            скрипты Vite и зависимости
├── bunfig.toml             настройки Bun (exact-установка)
├── bun.lock                lock-файл зависимостей
├── vite.config.ts          React + Tailwind, host 127.0.0.1:8137, dist/
├── tsconfig.json           strict, bundler, react-jsx, noEmit
├── AGENTS.md               краткая памятка для агентов
├── structure.md            этот файл
├── src/
│   ├── main.tsx            точка входа: восстановление → спрайт → монтаж React
│   ├── App.tsx             каркас, панели, глобальные хуки
│   ├── lib/
│   │   └── cn.ts           склейка CSS-классов
│   ├── styles/
│   │   └── index.css       @theme-токены, фон, .icon, .checker-bg, .range, анимации
│   ├── core/               императивное ядро (без React)
│   │   ├── types.ts        общие типы (ToolId, Frame, Snapshot, DragState…)
│   │   ├── utils.ts        clamp, hex↔rgb(a), darken, base64
│   │   ├── config.ts       LSKEY, MAX_FRAMES, FRAME_KEYS, PALETTES, TOOLS
│   │   ├── state.ts        editorState — сохраняемое состояние, runtimeState — рантайм сессии
│   │   ├── ui-signal.ts    notifyUI / subscribeUI — мост ядро → React
│   │   ├── pixels.ts       операции над RGBA-буфером, фигуры, заливка, спрей
│   │   ├── feedback.ts     WebAudio-сигналы и очередь тостов
│   │   ├── storage.ts      автосохранение и восстановление (localStorage)
│   │   ├── frames.ts       кадры, миниатюры, воспроизведение, призрак кадра
│   │   ├── canvas.ts       рендер, зум, оверлей, превью, attach/detach
│   │   ├── history.ts      undo / redo
│   │   ├── colors.ts       основной/вторичный цвет, недавние
│   │   ├── tools.ts        выбор инструмента
│   │   ├── actions.ts      заливка, очистка, случайный спрайт, экспорт PNG/JSON
│   │   ├── sheet.ts        лист PNG/JSON, нарезка листа на кадры
│   │   └── seed.ts         стартовый спрайт
│   ├── store/
│   │   └── editor.ts       useEditor (Zustand-проекция) и editorActions
│   ├── hooks/
│   │   ├── useHotkeys.ts   глобальные горячие клавиши
│   │   ├── useCanvasPointer.ts  рисование, фигуры, пипетка, пан, зум колесом
│   │   └── useAutosave.ts  сохранение перед закрытием/скрытием вкладки
│   └── components/
│       ├── Header.tsx      логотип, индикатор сохранения, звук, помощь, PNG
│       ├── ToolRail.tsx    рейл из 8 инструментов
│       ├── CanvasStage.tsx панель действий, вьюпорт, канвасы art/ov
│       ├── ColorPanel.tsx  цвет, HEX, недавние
│       ├── PalettePanel.tsx палитры и свотчи
│       ├── PreviewPanel.tsx маленькое превью
│       ├── FramesPanel.tsx кадры, кадр из PNG, play, FPS, призрак
│       ├── BrushPanel.tsx  кисть, заливка фигур, симметрия
│       ├── CanvasPanel.tsx размер, чипы, зум, сетка/шахматка
│       ├── ExportPanel.tsx масштаб, PNG, буфер
│       ├── SheetPanel.tsx  спрайт-лист: раскладка, зазор, PNG/JSON, импорт
│       ├── StatusBar.tsx   инструмент, кадр, координаты, размер, зум
│       ├── Toasts.tsx      всплывающие уведомления
│       ├── HelpDialog.tsx  диалог «Горячие клавиши» на <dialog>
│       ├── SheetDialog.tsx диалог импорта: PNG, сетка нарезки, режим
│       └── ui/             Button, Icon, Panel, Slider, Stepper, Toggle, Select, Input, FieldLabel, Readout, Swatch, Kbd
└── dist/                   генерируется `bun run build` (в .gitignore)
```

---

## Поток данных

```
пользователь → React-компонент / hook
             → editorActions  (src/store/editor.ts)
             → ядро          (src/core/*)
             → editorState / runtimeState меняются на месте
             → canvas.render() / storage.queue() / notifyUI()
             → subscribeUI → syncEditor() → useEditor.setState()
             → React перерисовывает интерфейс
```

- `src/core` не импортирует React и store — только `ui-signal`.
- `useEditor` — проекция `editorState`/`runtimeState`, а не второе состояние. Источник истины
  всегда `editorState` (сохраняемое) и `runtimeState` (сессия). Меняйте поля на месте.
- После ручного изменения `editorState`/`runtimeState` вызовите `notifyUI()` (ядро) или
  `editorActions.sync()` (UI), иначе React не узнает об изменении.
- `editorActions` — публичный API интерфейса: инструменты, цвета, кисть, зум,
  тумблеры, FPS, размер холста, история, кадры, экспорт, помощь.

---

## Ядро

| Модуль | Экспорт | Назначение |
|---|---|---|
| `types.ts` | типы | `ToolId`, `PaletteId`, `Cell`, `RGBA`, `Frame`, `Rect`, `Selection`, `Snapshot`, `DragState`, `ToastKind`, `CanvasRefs` |
| `utils.ts` | `clamp`, `hexRgb`, `rgbHex`, `hexRgba`, `darken`, `b64`, `unb64`, `util` | утилиты |
| `config.ts` | `config` | `LSKEY`, `MAX_FRAMES`, `FRAME_KEYS`, `PALETTES`, `TOOLS` |
| `state.ts` | `editorState`, `runtimeState` | данные рисунка/настройки и рантайм |
| `ui-signal.ts` | `notifyUI`, `subscribeUI` | уведомление React-слоя |
| `pixels.ts` | `pixels` | `inside`, `setRaw`, `getPx`, `plotBrush`, `lineCells`, `rectCells`, `ellipseCells`, `shapeCells`, `expandCells`, `sprayAt`, `fillRegion` |
| `feedback.ts` | `audio`, `toast`, `subscribeToasts` | звуки и тосты |
| `storage.ts` | `storage` | `save`, `queue`, `load`, `status`, `savedAt` |
| `frames.ts` | `frames` | `ensure`, `select`, `step`, `add`, `addFromImage`, `remove`, `play`, `pause`, `toggle`, `setFps`, `resizeAll`, `drawOnion`, `registerThumb`, `unregisterThumb`, `paintAll`, `paintActiveThumb` |
| `canvas.ts` | `canvas` | `attach`, `attachPreview`, `detach`, `rebuild`, `render`, `computeFit`, `applyCell`, `setZoom`, `drawOverlay`, `drawPreview` |
| `history.ts` | `history` | `snap`, `push`, `applySnap`, `undo`, `redo` |
| `colors.ts` | `colors` | `setPrimary`, `setSecondary`, `swapColors`, `recentPush` |
| `tools.ts` | `tools` | `selectTool` |
| `selection.ts` | `selection` | `normalizeRect`, `clipRect`, `copyRegion`, `copyMasked`, `stampRegion`, `stampMasked`, `eraseRegion`, `eraseMask`, `current`, `bounds`, `contains`, `count`, `selectObject`, `beginFloat`, `moveFloat`, `commitFloat`, `cancelFloat`, `finish`, `selectAll`, `deselect`, `deleteSelected`, `cut`, `copy`, `paste` |
| `actions.ts` | `actions` | `fill`, `clear`, `randomSprite`, `exportPNG`, `exportSheet`, `exportSheetJSON`, `copy` |
| `sheet.ts` | `sheet` | раскладка листа, JSON-разметка, нарезка PNG на кадры, импорт |
| `seed.ts` | `seedInvader` | стартовый спрайт |

Циклы (`canvas` ↔ `frames` ↔ `history`, `actions` ↔ `colors`) безопасны,
потому что модули обращаются друг к другу только внутри функций после boot.
Не добавляйте чтение циклического модуля на верхнем уровне.

---

## Состояние

`editorState` (`src/core/state.ts`) — сохраняемые данные и настройки:

```
w, h, px (Uint8ClampedArray), img       размеры и буфер рисунка
frames, frameIndex                      все кадры анимации и активный кадр
fps, onion                              скорость анимации и призрак прошлого кадра
tool, brush, zoom                       инструмент, кисть 1–4, масштаб
primary, secondary, recent              цвета и недавние
palette, scale                          палитра и масштаб экспорта PNG
grid, checker, mirrorX, mirrorY,
shapeFill, sound                        тумблеры
fitCell, cell                           вычисленная геометрия холста
```

`runtimeState` — только на время сессии:

```
undoStack, redoStack                    история
drag, hover, spaceHeld                  взаимодействие с холстом
selection, clipboard, float               выделение, буфер и плавающий слой
playing, playTimer                      воспроизведение анимации
ovDpr, saveTimer, coords                DPR оверлея, дебаунс, координаты
```

Инвариант кадров: `editorState.px === editorState.frames[editorState.frameIndex]`. После подмены буфера или
размера вызывайте `canvas.rebuild()`, затем `computeFit()`/`render()`.

---

## Интерфейс

Каркас (`App.tsx`): `Header` → `ToolRail` + `CanvasStage` + боковая панель →
`StatusBar`; поверх — `Toasts`, `HelpDialog` и `SheetDialog`.

- `Header` — логотип, индикатор автосохранения (`Автосохранение` → `Сохранено`
  с короткой вспышкой), звук, помощь, «Скачать PNG».
- `ToolRail` — 9 инструментов, физические клавиши, активное состояние.
- `CanvasStage` — история/очистка/случайный спрайт, вьюпорт с `art` и `ov`.
  Канвасы подключаются через refs (`canvas.attach`), размер пересчитывает
  `ResizeObserver`.
- `ColorPanel`, `PalettePanel`, `PreviewPanel`, `FramesPanel`, `BrushPanel`,
  `CanvasPanel`, `ExportPanel`, `SheetPanel` — секции боковой панели. Превью
  подключается отдельно через `canvas.attachPreview` и живёт вне сцены.
- `StatusBar` — инструмент, кадр, координаты, размер, масштаб.
- `Toasts` — не больше трёх, ~3 секунды, подписка на `subscribeToasts`.
- `HelpDialog` — нативный `<dialog>`, открывается `?`/кнопкой, закрывается
  `Esc`, крестиком или кликом по backdrop.
- `SheetDialog` — нативный `<dialog>` импорта sprite sheet: файл или
  drag-and-drop, превью с сеткой, поля клетки/сдвига/зазора, режим
  «заменить / добавить». Пока диалог открыт, горячие клавиши игнорируются.

Универсальные примитивы — `components/ui/`: `Button`/`IconButton`, `Icon`
(спрайт `#i-<name>`, имена типизированы как `IconName`), `Panel`, `Slider`,
`Stepper`, `Toggle`, `Select`, `Input` (текстовое поле: фокус без голубой
рамки), `FieldLabel` и `Readout` (единая типографика подписей и чисел в
панелях), `Swatch` (образец цвета: клик — основной, ПКМ — вторичный), `Kbd`
(клавиша в подсказках).

### Адаптив

- `< 921px` — колонка: липкая шапка, горизонтальный рейл, сцена ~60vh,
  панели сеткой `minmax(255px, 1fr)`, прокрутка страницы.
- `≥ 921px` — каркас `auto / 1fr / 280px`, рейл колонкой, панели столбцом.
- `≥ 1151px` — панель 306px и подсказка в статусбаре.
- `≤ 640px` — скрыты подписи кнопок и подзаголовок, меньше отступ сцены.
- При `prefers-reduced-motion` анимации и переходы отключаются.

---

## Кадры и анимация

- Все кадры одного размера; активный кадр — `editorState.frames[editorState.frameIndex]`.
- Миниатюры регистрируются React-компонентом `FrameThumb` и рисуются через
  `putImageData`; `canvas.render()` перерисовывает активную.
- Размер холста общий: `editorActions.resize` → `frames.resizeAll` центрирует
  каждый кадр в новом размере, затем rebuild/computeFit/render.
- История хранит снимок всех кадров и активный индекс, поэтому undo/redo
  отменяет и рисование, и операции с кадрами/размером.
- `add(true)` дублирует кадр, `add(false)` вставляет пустой; `remove()` удаляет
  текущий (последний нельзя). Лимит — `config.MAX_FRAMES` (32).
- Кнопка «Добавить кадр из файла» в `FramesPanel` читает PNG и вставляет кадр
  после текущего: `frames.addFromImage` вписывает изображение в холст по центру
  без сглаживания (увеличение — целым множителем). Импорт отменяется через undo.
- Воспроизведение — `setInterval` со скоростью `editorState.fps` (1–24). Рисование,
  undo/redo, изменение размера и очистка останавливают проигрывание.
- Призрак прошлого кадра рисуется в оверлее (`frames.drawOnion`), когда включён
  `onion` и анимация не играет.
- `SheetPanel` собирает лист в полосу, по 2/4/8 в ряд или квадратом, с зазором
  0–4 px и отдельным масштабом ×1–×16 (по умолчанию ×1). Масштаб уменьшается,
  если лист больше 8192 px по стороне. PNG и JSON-разметка (кадры + анимация
  `play`) скачиваются с одинаковым именем файла.
- `SheetDialog` нарезает загруженный PNG сеткой (клетка, сдвиг, зазор) на кадры
  и создаёт анимацию. Клетки крупнее 64 px уменьшаются до лимита холста.
  «Заменить» пересоздаёт кадры и размер холста, «Добавить» дописывает кадры в
  конец и доступно только при совпадении клетки с текущим холстом. Импорт
  уважает `MAX_FRAMES` (лишние клетки отбрасываются) и отменяется через undo.

---

## Выделение

- Выделение живёт в `runtimeState.selection` — только в сессии, в снапшот оно не
  попадает. Это объединение `Selection`: рамка (`kind: 'rect'`) или маска объекта
  (`kind: 'mask'`, битовая карта `w*h` по границам клеток). `tools.selectTool`
  сохраняет выделение при переключении между `select` и `wand`, а при смене на
  любой другой инструмент фиксирует перенос и снимает выделение.
- Рамка: протяните по холсту; клик без движения снимает выделение. Рамка
  рисуется в `canvas.drawOverlay()` (тёмный контур + светлый пунктир),
  hover-курсор кисти при `select`/`wand` скрыт.
- `W` (id `wand`, «Объект»): клик по непрозрачному пикселю запускает BFS
  8-связности по `alpha > 0` и выделяет связную фигуру маской. Клик по прозрачной
  клетке снимает выделение. `Shift+клик` добавляет найденную фигуру к текущему
  выделению, `Alt+клик` / ПКМ — вычитает. Маска обводится только по внешним
  рёбрам выбранных клеток (`strokeMaskMarquee`), `Sel.contains` для маски
  проверяет бит клетки: обычный клик внутри выделения начинает перенос
  (`select-move`), как у `select`, а Shift/Alt+клик всегда пересобирают маску.
- Перетаскивание внутри рамки (режим `select-move` в `DragState`) поднимает
  пиксели в плавающий слой `runtimeState.float` — **пиксели холста при этом не
  меняются**: `canvas.render()` собирает кадр с дыркой на месте подъёма и блоком
  на новом месте. `Alt` при подъёме — копия (исходник остаётся), `Shift` —
  ограничение одной осью. Слой можно увести за край холста, вплоть до полного
  выхода за границы: при фиксации всё, что снаружи, обрезается, а рамка остаётся
  только в видимой части. Слой можно перетаскивать повторно, не оставляя дыр на
  промежуточных позициях. `Enter` и клик вне выделения завершают перенос одинаково:
  слой фиксируется одним шагом истории, рамка снимается. `Esc` отменяет
  незафиксированный слой и тоже снимает рамку, поэтому холст остаётся таким,
  каким был до выделения. Смена инструмента/кадра, правка размера холста, экспорт
  и команды буфера тоже фиксируют слой.
  `history.undo()` во время плавания просто отменяет незафиксированный слой, не
  трогая стек истории.
- `Delete` стирает область (если выделения нет — очищает кадр); для плавающего
  слоя удаляется и источник — одной записью истории. У маски стираются только
  выбранные клетки, поэтому арт вокруг объекта (в вогнутых местах) остаётся.
- Кнопка «Очистить» (`editorActions.clear`) чистит кадр и снимает выделение:
  плавающий слой сначала фиксируется одним шагом истории, затем холст чистится,
  рамка/маска снимается.
- `Ctrl+C` / `Ctrl+X` кладут область во внутренний буфер
  `runtimeState.clipboard` и в системный буфер как PNG (нативное разрешение);
  без выделения `Ctrl+C` копирует PNG всего кадра. Плавающий слой копируется/
  вырезается из `float.data`, а не из холста.
- `Ctrl+V` вставляет внутренний буфер в угол текущего выделения (иначе — на
  исходное место) и ставит рамку на вставленное; `Ctrl+A` выделяет весь холст.
  Перед вставкой незафиксированный слой фиксируется.
- Выделение переживает смену кадра, поэтому копирование между кадрами —
  выделить, `Ctrl+C`, перейти на кадр, `Ctrl+V`. При изменении размера холста
  рамка/маска обрезается по новым границам при следующей операции.
- Плавающий слой и буфер хранят необязательную маску: `stampMasked` и
  композиция в `canvas.render()` пропускают невыбранные и прозрачные пиксели,
  поэтому перенос/вставка объекта не затирает фон вокруг него.

---

## Автосохранение

- Ключ: `pixel-lab-v1` (`config.LSKEY`).
- Формат: `{ v, w, h, frames, frameIndex, fps, onion, tool, primary, secondary,
  brush, palette, recent, scale, grid, checker, mirrorX, mirrorY, shapeFill,
  sound }`, где `frames` — base64-буферы, `v` — версия (сейчас `2`).
  Версия `1` (`data` вместо `frames`) читается как один кадр; битые данные
  игнорируются.
- Запись: `storage.queue()` с дебаунсом 500 мс; принудительно — `storage.save()`
  из `useAutosave` (beforeunload / visibilitychange).
- Чтение: `storage.load()` в `main.tsx`; при успехе показывается тост о
  восстановлении, иначе рисуется `seedInvader()`.
- `localStorage` привязан к origin: `localhost` и `127.0.0.1` — разные хранилища.

---

## Стили

Единственный CSS-файл — `src/styles/index.css`, импортируется из `main.tsx`.

```
@import "tailwindcss"
@theme        цвета (--color-mag, --color-cyan…), шрифты, тени
@layer base   фон, неоновые пятна, сканлайны, скроллбары, фокус
@layer components  .icon, .pixelated, .checker-bg, .range, dialog::backdrop
@keyframes / @layer utilities  anim-drop, anim-pop, anim-rise, anim-tin…
```

- Токены темы доступны как утилиты: `bg-surface`, `text-dim`, `border-line2`,
  `font-px`, `text-mag` и т.п. Новые цвета добавляйте в `@theme`.
- `.checker-bg` рисует шахматку по `--cell`; `.solid` (класс на обёртке)
  отключает её, когда выключена «Шахматка».
- `.range` стилизует ползунки, прогресс задаётся переменной `--p`.
- Иконки — SVG-спрайт в `index.html`, компонент `Icon` использует
  `<use href="#i-…">`.

---

## Горячие клавиши

| Клавиши | Действие |
|---|---|
| `B` `E` `S` `G` `I` `V` `W` `L` `R` `O` | карандаш, ластик, спрей, заливка, пипетка, выделение, объект, линия, прямоугольник, эллипс |
| `X` | поменять основной/вторичный цвет |
| `M` | симметрия X |
| `N` / `Shift+N` | добавить пустой / дублировать текущий кадр |
| `,` / `.` | предыдущий / следующий кадр |
| `P` | играть / пауза |
| `[` / `]` | размер кисти − / + |
| `+` / `−` / `0` | зум + / − / сброс |
| `Delete` | удалить выделение; без выделения — очистить кадр |
| `Enter` | завершить перенос и зафиксировать плавающий слой |
| `Esc` | снять выделение; отменить незафиксированный перенос |
| `?` | диалог помощи, `Esc` — закрыть |
| `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | отменить / повторить |
| `Ctrl+A` | выделить весь холст |
| `Ctrl+C` / `Ctrl+X` / `Ctrl+V` | копировать / вырезать / вставить выделение |
| `Ctrl+S` | скачать PNG |
| `Space` (удерживать) | панорамирование холста |
| `Alt` + клик | пипетка |

События клавиатуры игнорируются, когда фокус в `input` / `select` /
`textarea` (кроме `Esc`, который снимает фокус).

---

## Запуск и сборка

Нужен Bun ≥ 1.2 (или Node ≥ 20.19). Зависимости ставятся один раз:

```
bun install
bun run dev         # Vite + HMR: http://127.0.0.1:8137/index.html
bun run build       # tsc --noEmit && vite build → dist/
bun run build:prod  # то же с минификацией
bun run preview     # раздать dist/ (алиас: bun run start)
```

- `bun run dev` следит за `src/`, `index.html` и CSS; Tailwind подключён
  плагином `@tailwindcss/vite`. Порт и хост заданы в `vite.config.ts`
  (`strictPort`).
- `dist/` генерируется и в git не попадает.
- Режима `file://` больше нет: Vite использует абсолютные пути `/assets/...`.
- Для проверки автосохранения между перезагрузками нужен HTTP: у `file://`
  (если бы он работал) и dev-сервера разные `localStorage`.
