/* Секция спрайт-листа: раскладка кадров, экспорт PNG/JSON и импорт листа. */
import { useMemo, useState } from 'react';
import { sheet } from '../core/sheet';
import { editorActions, useEditor } from '../store/editor';
import { Button } from './ui/Button';
import { Chips } from './ui/Chips';
import { FieldLabel } from './ui/FieldLabel';
import { Panel } from './ui/Panel';
import { Readout } from './ui/Readout';
import { Select } from './ui/Select';

type LayoutId = 'row' | '2' | '4' | '8' | 'square';

const LAYOUTS: { value: LayoutId; label: string }[] = [
  { value: 'row', label: 'Полоса' },
  { value: '2', label: '2 в ряд' },
  { value: '4', label: '4 в ряд' },
  { value: '8', label: '8 в ряд' },
  { value: 'square', label: 'Квадрат' }
];

const SCALES = [1, 2, 4, 8, 16].map((n) => ({
  value: n,
  label: n === 1 ? '×1 — пиксели' : `×${n}`
}));

export function SheetPanel() {
  const framesCount = useEditor((s) => s.framesCount);
  const canvasW = useEditor((s) => s.w);
  const canvasH = useEditor((s) => s.h);
  const [layout, setLayout] = useState<LayoutId>('row');
  const [gap, setGap] = useState(0);
  const [sheetScale, setSheetScale] = useState(1);

  const columns =
    layout === 'row'
      ? framesCount
      : layout === 'square'
        ? Math.ceil(Math.sqrt(framesCount))
        : Number(layout);
  /* Размеры холста и число кадров в зависимостях: после импорта листа подпись должна обновиться. */
  const info = useMemo(
    () => sheet.layout(columns, gap, sheetScale),
    [columns, gap, sheetScale, canvasW, canvasH, framesCount]
  );

  return (
    <Panel title="СПРАЙТ-ЛИСТ" accent="var(--color-cyan)" index={7}>
      <FieldLabel className="mb-[5px]">Экспорт кадров</FieldLabel>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldLabel className="mb-[5px]">Раскладка</FieldLabel>
          <Select
            label="Раскладка листа"
            value={layout}
            options={LAYOUTS}
            onChange={(value) => setLayout(value as LayoutId)}
          />
        </div>
        <div>
          <FieldLabel className="mb-[5px]">Масштаб</FieldLabel>
          <Select
            label="Масштаб листа"
            value={sheetScale}
            options={SCALES}
            onChange={(value) => setSheetScale(Number(value))}
          />
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <span className="flex-none text-[11px] text-dim">Промежуток</span>
        <Chips
          className="min-w-0 flex-1"
          options={sheet.gaps}
          isActive={(n) => gap === n}
          getLabel={(n) => `${n}px`}
          getTitle={(n) => (n ? `Зазор ${n} px между кадрами` : 'Без зазора')}
          onSelect={(n) => setGap(n)}
        />
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border border-line bg-bg1/60 px-2.5 py-2">
        <span className="font-mono text-[11px] text-dim">
          {info.cols}×{info.rows} · {info.width}×{info.height} px
        </span>
        <Readout>×{info.scale}</Readout>
      </div>

      <Button
        variant="primary"
        icon="down"
        className="mt-2.5 w-full justify-center"
        onClick={() => editorActions.exportSheet(columns, gap, sheetScale)}
      >
        Скачать лист PNG
      </Button>

      <Button
        variant="ghost"
        icon="copy"
        className="mt-2 w-full justify-center"
        title="Кадры, координаты и одна анимация play"
        onClick={() => editorActions.exportSheetJSON(columns, gap, sheetScale)}
      >
        Скачать JSON-разметку
      </Button>

      <div className="mt-3 border-t border-line pt-2.5">
        <FieldLabel className="mb-[7px]">Импорт анимации</FieldLabel>
        <Button
          variant="violet"
          icon="upload"
          className="w-full justify-center"
          onClick={() => editorActions.openSheet()}
        >
          Из спрайт-листа…
        </Button>
        <p className="mt-1.5 text-[10px] leading-[1.45] text-dim">
          PNG нарезается сеткой, каждая клетка становится кадром анимации.
        </p>
      </div>
    </Panel>
  );
}
