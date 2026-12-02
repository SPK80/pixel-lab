/* Секция экспорта: масштаб PNG, скачивание, буфер и спрайт-лист. */
import { editorActions, useEditor } from '../store/editor';
import { Button } from './ui/Button';
import { Icon } from './ui/Icon';
import { Panel } from './ui/Panel';

const SCALES = [
  { value: 1, label: '×1 — оригинал' },
  { value: 4, label: '×4' },
  { value: 8, label: '×8 — рекомендуется' },
  { value: 16, label: '×16 — крупный' }
];

export function ExportPanel() {
  const scale = useEditor((s) => s.scale);

  return (
    <Panel title="ЭКСПОРТ" accent="var(--color-blue)" index={6}>
      <div className="mb-[5px] text-[11px] tracking-[0.3px] text-dim">Масштаб PNG</div>
      <select
        value={scale}
        aria-label="Масштаб PNG"
        onChange={(e) => editorActions.setScale(Number(e.target.value))}
        className="h-8 w-full cursor-pointer border border-line2 bg-bg1 px-2 text-[12.5px] font-medium text-ink transition hover:border-cyan"
      >
        {SCALES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      <Button
        variant="primary"
        onClick={() => editorActions.exportPNG()}
        className="mt-2.5 w-full justify-center"
      >
        <Icon name="down" size={16} />
        Скачать PNG
      </Button>

      <Button
        variant="ghost"
        onClick={() => editorActions.copy()}
        className="mt-2 w-full justify-center"
      >
        <Icon name="copy" size={16} />
        Копировать в буфер
      </Button>

      <Button
        variant="ghost"
        onClick={() => editorActions.exportSheet()}
        title="Все кадры одной полосой"
        className="mt-2 w-full justify-center"
      >
        <Icon name="down" size={16} />
        Спрайт-лист PNG
      </Button>
    </Panel>
  );
}
