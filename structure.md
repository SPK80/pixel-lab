# PIXEL LAB — структура проекта

Пиксельная рисовалка на чистом HTML/CSS/JS. Исходники — ES-модули в `src/`,
которые Bun собирает в один браузерный бандл `dist/app.js` (IIFE). Сборка
запускается и по HTTP, и с `file://`. Зависимостей и фреймворков нет.

---

## Дерево файлов

```
pixel-lab/
├── index.html            разметка, SVG-спрайт иконок, CSS и подключение dist/app.js
├── package.json          скрипты Bun: dev / build / build:prod / start
├── bunfig.toml           конфигурация Bun
├── AGENTS.md             краткая памятка для агентов
├── structure.md          этот файл
├── scripts/
│   ├── build-app.js      Bun.build: src/main.js → dist/app.js + sourcemap
│   ├── build.js          CLI сборки (--minify — минификация)
│   ├── static-server.js  Bun.serve: статика, MIME-типы, SSE-перезагрузка
│   ├── dev.js            сборка + watch + dev-сервер на 127.0.0.1:8137
│   └── serve.js          раздача уже собранного приложения
├── css/
│   ├── base.css          тема и переменные, сброс, фон, иконки
│   ├── layout.css        каркас, шапка, кнопки, основная сетка, сцена, панель
│   ├── controls.css      цвет, палитра, превью, кадры, слайдеры, тумблеры, степперы и чипы
│   ├── statusbar.css     статусбар
│   ├── overlays.css      тосты, диалог помощи
│   └── responsive.css    адаптив, reduced-motion
├── src/
│   ├── utils.js          утилиты
│   ├── config.js         палитры, инструменты, ключ автосохранения
│   ├── state.js          S — состояние, rt — рантайм
│   ├── dom.js            ссылки на DOM-элементы и контексты канвасов
│   ├── feedback.js       звук, mute, тосты
│   ├── storage.js        автосохранение и восстановление (localStorage)
│   ├── pixels.js         операции над пиксельным буфером
│   ├── canvas.js         рендер, зум, оверлей, превью
│   ├── history.js        undo / redo
│   ├── frames.js         кадры, таймлайн, воспроизведение, призрачный кадр
│   ├── colors.js         цвета, недавние, палитры
│   ├── tools.js          рейл инструментов
│   ├── controls.js       контролы панели и размер холста
│   ├── actions.js        заливка, очистка, случайный спрайт, экспорт
│   ├── pointer.js        мышь/тач по холсту, пипетка, панорамирование, зум
│   ├── hotkeys.js        горячие клавиши
│   ├── help.js           диалог «Горячие клавиши»
│   └── main.js           точка входа: boot()
└── dist/                 генерируется сборкой (в .gitignore)
    ├── app.js
    └── app.js.map
```

---

## Модули и зависимости

Каждый файл в `src/` — ES-модуль: экспортирует свой API-объект и импортирует
то, что ему нужно. Глобального `window.PL` больше нет; граф зависимостей —
это `import`-выражения, а `index.html` подключает только собранный `dist/app.js`.

| Модуль | Экспорт | Назначение |
|---|---|---|
| `utils.js` | `util` | `$`, `clamp`, `hexRgb`, `rgbHex`, `hexRgba`, `darken`, `b64`, `unb64`, `syncRange` |
| `config.js` | `config` | `LSKEY`, `MAX_FRAMES`, `FRAME_KEYS`, `PALETTES` (Sweetie 16, PICO-8, Game Boy, Neon Byte), `TOOLS` (8 инструментов) |
| `state.js` | `S`, `rt` | данные рисунка и настройки; стеки истории, drag/hover, DPR, таймер сохранения |
| `dom.js` | `dom` | кэш всех `getElementById`, контексты `art`, `ov`, `pv` |
| `feedback.js` | `audio`, `toast` | 8-битные сигналы WebAudio, кнопка звука, всплывающие уведомления |
| `storage.js` | `storage` | `save`, `queue`, `load` — снимок в localStorage с дебаунсом |
| `pixels.js` | `pixels` | `inside`, `setRaw`, `getPx`, `brushOffs`, `mirrorPts`, `plotBrush`, `lineCells`, `rectCells`, `ellipseCells`, `shapeCells`, `expandCells`, `sprayAt`, `fillRegion` |
| `canvas.js` | `canvas` | `rebuild`, `render`, `computeFit`, `applyCell`, `setZoom`, `drawOverlay`, `drawPreview`, `syncZoomUI`, `syncSizeUI` |
| `history.js` | `history` | `snap`, `push`, `applySnap`, `undo`, `redo`, `ui` |
| `frames.js` | `frames` | `init`, `ensure`, `select`, `step`, `add`, `remove`, `play`, `pause`, `toggle`, `syncUI`, `resizeAll`, `drawOnion` |
| `colors.js` | `colors` | `setPrimary`, `setSecondary`, `swapColors`, `recentPush`, `renderRecent`, `refreshPalSel`, `buildPalette`, `init` |
| `tools.js` | `tools` | `buildRail`, `selectTool` |
| `controls.js` | `controls` | `init`, `resize` — кисть, зум, тумблеры, чипы, степперы размера |
| `actions.js` | `actions` | `init`, `clear`, `fill`, `randomSprite`, `exportPNG`, `exportSheet`, `copy` |
| `pointer.js` | `pointer` | `init`, `pickAt` — рисование, фигуры, панорамирование, зум колесом |
| `hotkeys.js` | `hotkeys` | `init` — обработчик `keydown` / `keyup` |
| `help.js` | `help` | `open`, `init` — диалог помощи |
| `main.js` | — | `boot()`: восстановление → стартовый спрайт → инициализация модулей → синхронизация контролов → ResizeObserver |

`main.js` — единственная точка входа и единственный, кто вызывает `boot()`.
Модуль попадает в бандл, только если до него можно дойти по `import` от
`src/main.js`. Новый модуль импортируется из того, кто его использует, а если
у него есть `init()` — ещё и из `main.js`.

Между некоторыми модулями есть циклы (`canvas` ↔ `frames` ↔ `history`,
`actions` ↔ `colors`, `hotkeys` ↔ `help`). Они безопасны, потому что модули
обращаются друг к другу только внутри функций, которые вызываются после
`boot()`. Не добавляйте чтение циклического модуля на верхнем уровне.

---

## Состояние

`S` (`src/state.js`) — сохраняемые данные и настройки:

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

`rt` (`src/state.js`) — только на время сессии:

```
undoStack, redoStack                    история
drag, hover, spaceHeld                  взаимодействие с холстом
playing, playTimer                      воспроизведение анимации
ovDpr, saveTimer                        DPR оверлея, дебаунс сохранения
```

---

## DOM: ключевые элементы

| Зона | id |
|---|---|
| Шапка | `sndBtn`, `helpBtn`, `dlTop`, `saveInd` / `saveTxt` |
| Инструменты | `rail`, `toolName`, `hint` |
| История/сцена | `unBtn`, `reBtn`, `clrBtn`, `rndBtn` |
| Холст | `vp`, `wrap`, `art` (32×32), `ov` (оверлей), `coords` |
| Цвет | `swP`, `swS`, `swapBtn`, `colIn`, `hexWrap` / `hexIn`, `recentRow` |
| Палитра | `palSel`, `palGrid` |
| Превью | `pv`, `pvF`, `pvS` |
| Анимация | `frameList`, `frameAdd`, `frameDup`, `frameDel`, `framePrev`, `frameNext`, `frameVal`, `playBtn`, `playUse`, `fpsR`, `fpsVal`, `tOnion` |
| Кисть/симметрия | `brushR`, `brushVal`, `tFill`, `tMirX`, `tMirY` |
| Размер | `wIn`, `wMinus`, `wPlus`, `hIn`, `hMinus`, `hPlus`, `chips` |
| Зум | `zoomR`, `zMinus`, `zPlus`, `zFit`, `zoomVal`, `tGrid`, `tChk` |
| Экспорт | `scaleSel`, `dlBtn`, `dlTop`, `copyBtn`, `sheetBtn` |
| Статусбар | `footSize`, `footFrame`, `footZoom` |
| Прочее | `toasts`, `helpDlg`, `helpClose` |

`src/dom.js` резолвит все id сразу при импорте, поэтому любой перечисленный
элемент должен существовать в `index.html` до загрузки бандла.

---

## Кадры и анимация

- `S.frames` — массив RGBA-буферов одного размера; `S.px` всегда указывает на
  `S.frames[S.frameIndex]`. После смены кадра `frames` вызывает
  `canvas.rebuild()` и `render()`.
- Размер холста общий для всех кадров: `controls.resize` вызывает
  `frames.resizeAll()`, который центрирует каждый кадр в новом размере.
- История (`history`) хранит снимок всех кадров и активный индекс, поэтому
  undo/redo отменяет и рисование, и добавление/удаление/изменение размера.
- `frames.add(true)` дублирует текущий кадр, `add(false)` вставляет пустой,
  `remove()` удаляет текущий (последний кадр удалить нельзя). Лимит —
  `config.MAX_FRAMES` (32).
- Воспроизведение идёт через `setInterval` со скоростью `S.fps` (1–24): на каждом
  тике активный кадр меняется и перерисовывается. Любое рисование, undo/redo и
  очистка останавливают проигрывание.
- Призрак прошлого кадра рисуется в оверлее через `frames.drawOnion()` из
  `canvas.drawOverlay()`, пока включён `S.onion` и анимация не проигрывается.
- Экспорт «Спрайт-лист PNG» (`actions.exportSheet`) складывает все кадры в
  горизонтальную полосу; если полоса шире 8192 px, масштаб автоматически
  уменьшается.

---

## Автосохранение

- Ключ: `pixel-lab-v1` (`config.LSKEY`).
- Формат: `{ v, w, h, frames, frameIndex, fps, onion, tool, primary, secondary, brush, palette, recent, scale, grid, checker, mirrorX, mirrorY, shapeFill, sound }`,
  где `frames` — массив пиксельных буферов в base64 (`util.b64`), `v` — версия формата (сейчас `2`).
  Версия `1` (`data` вместо `frames`) читается как один кадр; битые/чужие данные игнорируются.
- Запись: `storage.queue()` с дебаунсом; принудительно — `storage.save()` перед `beforeunload`.
- Чтение: `storage.load()` в `boot()`; при успехе показывается тост «Рисунок и кадры восстановлены из автосохранения»,
  иначе рисуется стартовый спрайт `seedInvader()`.
- `localStorage` привязан к origin: по `file://` и по HTTP это разные хранилища.

---

## CSS

Стили разнесены по файлам в `css/`, подключаются из `index.html` в этом порядке
(CSS не бандлится):

```
base.css        тема и переменные, сброс, фон, иконки
layout.css      каркас, шапка, кнопки, основная сетка, сцена, панель
controls.css    цвет, палитра, превью, кадры, слайдеры, тумблеры, степперы и чипы
statusbar.css   статусбар
overlays.css    тосты, диалог помощи
responsive.css  адаптив, reduced-motion
```

Класс `wrap.solid` отключает шахматный фон (когда «Шахматка» выключена).
Панорамирование включается классом `vp.can-pan` при удержании `Space`.

---

## Горячие клавиши

| Клавиши | Действие |
|---|---|
| `B` `E` `S` `G` `I` `L` `R` `O` | карандаш, ластик, спрей, заливка, пипетка, линия, прямоугольник, эллипс |
| `X` | поменять основной/вторичный цвет |
| `M` | симметрия X |
| `N` / `Shift+N` | добавить пустой / дублировать текущий кадр |
| `,` / `.` | предыдущий / следующий кадр |
| `P` | играть / пауза |
| `[` / `]` | размер кисти − / + |
| `+` / `−` / `0` | зум + / − / сброс |
| `Delete` | очистить текущий кадр |
| `?` | диалог помощи, `Esc` — закрыть |
| `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | отменить / повторить |
| `Ctrl+S` | скачать PNG |
| `Space` (удерживать) | панорамирование холста |
| `Alt` + клик | пипетка |

События клавиатуры игнорируются, когда фокус в `input` / `select` / `textarea`
(кроме `Esc`, который снимает фокус).

---

## Запуск и сборка

Нужен Bun ≥ 1.2. Зависимостей нет, поэтому `bun install` не требуется
(пустой lockfile Bun не создаёт).

```
bun run dev         # сборка + сервер: http://127.0.0.1:8137/index.html
bun run build       # dist/app.js + dist/app.js.map
bun run build:prod  # то же с минификацией
bun run start       # раздать уже собранное приложение
```

- `bun run dev` следит за `src/` (пересборка + перезагрузка браузера через SSE),
  а за `css/` и `index.html` — только перезагрузкой. Порт и хост можно задать
  переменными `PORT` и `HOST`.
- После `bun run build` `index.html` открывается и двойным кликом (`file://`):
  бандл собран как IIFE и не требует сервера.
- Для проверки автосохранения между перезагрузками нужен HTTP: у `file://` и
  `http://127.0.0.1:8137` разные `localStorage`.
