/* Секция экспорта: масштаб PNG, скачивание, буфер и спрайт-лист. */
import { editorActions, useEditor } from '../store/editor';
import { Button } from './ui/Button';
import { FieldLabel } from './ui/FieldLabel';
import { Panel } from './ui/Panel';
import { Select } from './ui/Select';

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
      <FieldLabel className="mb-[5px]">Масштаб PNG</FieldLabel>
      <Select
        label="Масштаб PNG"
        value={scale}
        options={SCALES}
        onChange={(value) => editorActions.setScale(Number(value))}
      />

      <Button
        variant="primary"
        icon="down"
        onClick={() => editorActions.exportPNG()}
        className="mt-2.5 w-full justify-center"
      >
        Скачать PNG
      </Button>

      <Button
        variant="ghost"
        icon="copy"
        onClick={() => editorActions.copy()}
        className="mt-2 w-full justify-center"
      >
        Копировать в буфер
      </Button>

      <Button
        variant="ghost"
        icon="down"
        onClick={() => editorActions.exportSheet()}
        title="Все кадры одной полосой"
        className="mt-2 w-full justify-center"
      >
        Спрайт-лист PNG
      </Button>
    </Panel>
  );
}
