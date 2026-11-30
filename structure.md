# PIXEL LAB — структура проекта

Пиксельная рисовалка на чистом HTML/CSS/JS. Без сборки, зависимостей и ES-модулей:
открывается двойным кликом по `index.html` (`file://`), также работает по HTTP.

---

## Дерево файлов

```
pixel-lab/
├── index.html          разметка, SVG-спрайт иконок, подключение CSS и скриптов
├── structure.md        этот файл
├── css/
│   ├── base.css        тема и переменные, сброс, фон, иконки
│   ├── layout.css      каркас, шапка, кнопки, основная сетка, сцена, панель
│   ├── controls.css    цвет, палитра, превью, кадры, слайдеры, тумблеры, степперы и чипы
│   ├── statusbar.css   статусбар
│   ├── overlays.css    тосты, диалог помощи
│   └── responsive.css  адаптив, reduced-motion
└── js/
    ├── utils.js        утилиты
    ├── config.js       палитры, инструменты, ключ автосохранения
    ├── state.js        PL.S — состояние, PL.rt — рантайм
    ├── dom.js          ссылки на DOM-элементы и контексты канвасов
    ├── feedback.js     звук, mute, тосты
    ├── storage.js      автосохранение и восстановление (localStorage)
    ├── pixels.js       операции над пиксельным буфером
    ├── canvas.js       рендер, зум, оверлей, превью
    ├── history.js      undo / redo
    ├── frames.js       кадры, таймлайн, воспроизведение, призрачный кадр
    ├── colors.js       цвета, недавние, палитры
    ├── tools.js        рейл инструментов
    ├── controls.js     контролы панели и размер холста
    ├── actions.js      заливка, очистка, случайный спрайт, экспорт
    ├── pointer.js      мышь/тач по холсту, пипетка, панорамирование, зум
    ├── hotkeys.js      горячие клавиши
    ├── help.js         диалог «Горячие клавиши»
    └── main.js         точка входа: boot()
```

---

## Схема модулей

Каждый файл — IIFE со `'use strict'`, который регистрирует свой раздел в едином
глобальном namespace `window.PL`. Модули не хранят чужие ссылки в замыкании:
к зависимостям обращаются через `PL.<раздел>` в момент вызова, поэтому важен
только порядок подключения (см. ниже).

| Модуль | Экспорт в `PL` | Назначение |
|---|---|---|
| `utils.js` | `PL.util` | `$`, `clamp`, `hexRgb`, `rgbHex`, `hexRgba`, `darken`, `b64`, `unb64`, `syncRange` |
| `config.js` | `PL.config` | `LSKEY`, `MAX_FRAMES`, `FRAME_KEYS`, `PALETTES` (Sweetie 16, PICO-8, Game Boy, Neon Byte), `TOOLS` (8 инструментов) |
| `state.js` | `PL.S`, `PL.rt` | данные рисунка и настройки; стеки истории, drag/hover, DPR, таймер сохранения |
| `dom.js` | `PL.dom` | кэш всех `getElementById`, контексты `art`, `ov`, `pv` |
| `feedback.js` | `PL.audio`, `PL.toast` | 8-битные сигналы WebAudio, кнопка звука, всплывающие уведомления |
| `storage.js` | `PL.storage` | `save`, `queue`, `load` — снимок в localStorage с дебаунсом |
| `pixels.js` | `PL.pixels` | `inside`, `setRaw`, `getPx`, `brushOffs`, `mirrorPts`, `plotBrush`, `lineCells`, `rectCells`, `ellipseCells`, `shapeCells`, `expandCells`, `sprayAt`, `fillRegion` |
| `canvas.js` | `PL.canvas` | `rebuild`, `render`, `computeFit`, `applyCell`, `setZoom`, `drawOverlay`, `drawPreview`, `syncZoomUI`, `syncSizeUI` |
| `history.js` | `PL.history` | `snap`, `push`, `applySnap`, `undo`, `redo`, `ui` |
| `frames.js` | `PL.frames` | `init`, `ensure`, `select`, `step`, `add`, `remove`, `play`, `pause`, `toggle`, `syncUI`, `resizeAll`, `drawOnion` |
| `colors.js` | `PL.colors` | `setPrimary`, `setSecondary`, `swapColors`, `recentPush`, `renderRecent`, `refreshPalSel`, `buildPalette`, `init` |
| `tools.js` | `PL.tools` | `buildRail`, `selectTool` |
| `controls.js` | `PL.controls` | `init`, `resize` — кисть, зум, тумблеры, чипы, степперы размера |
| `actions.js` | `PL.actions` | `init`, `clear`, `fill`, `randomSprite`, `exportPNG`, `exportSheet`, `copy` |
| `pointer.js` | `PL.pointer` | `init`, `pickAt` — рисование, фигуры, панорамирование, зум колесом |
| `hotkeys.js` | `PL.hotkeys` | `init` — обработчик `keydown` / `keyup` |
| `help.js` | `PL.help` | `open`, `init` — диалог помощи |
| `main.js` | — | `boot()`: восстановление → стартовый спрайт → инициализация модулей → синхронизация контролов → ResizeObserver |

---

## Порядок подключения

Порядок в `index.html` важен — зависимости идут раньше зависимых:

```
utils → config → state → dom → feedback → storage → pixels → canvas → history
→ frames → colors → tools → controls → actions → pointer → hotkeys → help → main
```

`main.js` — единственный, кто вызывает `boot()`. Новый модуль добавляется
скриптом в этот список (до `main.js`) и регистрирует себя как `PL.<имя>`.

---

## Состояние

`PL.S` (`state.js`) — сохраняемые данные и настройки:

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

`PL.rt` (`state.js`) — только на время сессии:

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

---

## Кадры и анимация

- `S.frames` — массив RGBA-буферов одного размера; `S.px` всегда указывает на
  `S.frames[S.frameIndex]`. После смены кадра модуль `PL.frames` вызывает
  `PL.canvas.rebuild()` и `render()`.
- Размер холста общий для всех кадров: `controls.resize` вызывает
  `PL.frames.resizeAll()`, который центрирует каждый кадр в новом размере.
- История (`PL.history`) хранит снимок всех кадров и активный индекс, поэтому
  undo/redo отменяет и рисование, и добавление/удаление/изменение размера.
- `PL.frames.add(true)` дублирует текущий кадр, `add(false)` вставляет пустой,
  `remove()` удаляет текущий (последний кадр удалить нельзя). Лимит —
  `PL.config.MAX_FRAMES` (32).
- Воспроизведение идёт через `setInterval` со скоростью `S.fps` (1–24): на каждом
  тике активный кадр меняется и перерисовывается. Любое рисование, undo/redo и
  очистка останавливают проигрывание.
- Призрак прошлого кадра рисуется в оверлее через `PL.frames.drawOnion()` из
  `PL.canvas.drawOverlay()`, пока включён `S.onion` и анимация не проигрывается.
- Экспорт «Спрайт-лист PNG» (`PL.actions.exportSheet`) складывает все кадры в
  горизонтальную полосу; если полоса шире 8192 px, масштаб автоматически
  уменьшается.

---

## Автосохранение

- Ключ: `pixel-lab-v1` (`PL.config.LSKEY`).
- Формат: `{ v, w, h, frames, frameIndex, fps, onion, tool, primary, secondary, brush, palette, recent, scale, grid, checker, mirrorX, mirrorY, shapeFill, sound }`,
  где `frames` — массив пиксельных буферов в base64 (`PL.util.b64`), `v` — версия формата (сейчас `2`).
  Версия `1` (`data` вместо `frames`) читается как один кадр; битые/чужие данные игнорируются.
- Запись: `PL.storage.queue()` с дебаунсом; принудительно — `PL.storage.save()` перед `beforeunload`.
- Чтение: `PL.storage.load()` в `boot()`; при успехе показывается тост «Рисунок и кадры восстановлены из автосохранения»,
  иначе рисуется стартовый спрайт `seedInvader()`.
- `localStorage` привязан к origin: по `file://` и по HTTP это разные хранилища.

---

## CSS

Стили разнесены по файлам в `css/`, подключаются из `index.html` в этом порядке:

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

## Запуск

- Локально: открыть `index.html` двойным кликом.
- По HTTP (нужен для проверки сохранения между перезагрузками):

```
python -m http.server 8137 --bind 127.0.0.1
# затем http://127.0.0.1:8137/index.html
```
