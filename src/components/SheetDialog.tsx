/* Диалог «Из спрайт-листа»: загрузка PNG, сетка нарезки и создание кадров. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { config } from '../core/config';
import { audio, toast } from '../core/feedback';
import { sheet } from '../core/sheet';
import type { SheetMode, SheetSlice } from '../core/sheet';
import { editorActions, useEditor } from '../store/editor';
import { cn } from '../lib/cn';
import { Button, IconButton } from './ui/Button';
import { Chips } from './ui/Chips';
import { FieldLabel } from './ui/FieldLabel';
import { Icon } from './ui/Icon';
import { Input } from './ui/Input';

const DEFAULT_SLICE: SheetSlice = {
  cellW: 16,
  cellH: 16,
  offsetX: 0,
  offsetY: 0,
  gapX: 0,
  gapY: 0
};

const MODES: { value: SheetMode; label: string }[] = [
  { value: 'replace', label: 'Заменить кадры' },
  { value: 'append', label: 'Добавить в конец' }
];

interface NumFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/* Компактное числовое поле: локальный текст не сбивается при вводе. */
function NumField({ label, value, min, max, onChange }: NumFieldProps) {
  const [text, setText] = useState(String(value));
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== ref.current) setText(String(value));
  }, [value]);

  const commit = (): void => {
    const n = Number(text);
    if (!Number.isFinite(n) || text.trim() === '') {
      setText(String(value));
      return;
    }
    const next = Math.min(max, Math.max(min, Math.round(n)));
    onChange(next);
    setText(String(next));
  };

  return (
    <label className="block">
      <span className="mb-1 block text-[9.5px] tracking-[0.3px] text-dim uppercase">
        {label}
      </span>
      <Input
        ref={ref}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        className="h-[28px] w-full border border-line2 bg-bg1 px-1.5 text-center font-mono text-[12px] font-semibold text-ink transition focus-visible:border-cyan [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    </label>
  );
}

export function SheetDialog() {
  const open = useEditor((s) => s.sheetOpen);
  const framesCount = useEditor((s) => s.framesCount);
  const canvasW = useEditor((s) => s.w);
  const canvasH = useEditor((s) => s.h);

  const dlgRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [name, setName] = useState('');
  const [slice, setSlice] = useState<SheetSlice>(DEFAULT_SLICE);
  const [mode, setMode] = useState<SheetMode>('replace');
  const [dragOver, setDragOver] = useState(false);

  const grid = useMemo(
    () => (image ? sheet.sliceGrid(image.width, image.height, slice) : null),
    [image, slice]
  );
  const target = sheet.targetSize(slice.cellW, slice.cellH);
  const appendOk =
    target.w === canvasW && target.h === canvasH && framesCount < config.MAX_FRAMES;
  const effectiveMode: SheetMode = mode === 'append' && appendOk ? 'append' : 'replace';
  const room =
    config.MAX_FRAMES - (effectiveMode === 'append' ? framesCount : 0);
  const take = grid && !grid.error ? Math.min(grid.rects.length, room) : 0;
  const canImport = !!image && !!grid && !grid.error && take > 0;

  useLayoutEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      audio.blip(660, 0.05, 'triangle', 0.6);
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  /* Превью листа с сеткой; первые MAX_FRAMES клеток подсвечены ярче. */
  useEffect(() => {
    const cv = previewRef.current;
    if (!cv || !image) return;

    let k = Math.min(540 / image.width, 230 / image.height);
    if (k > 1) k = Math.floor(k);
    k = Math.max(0.01, k);

    const dw = Math.max(1, Math.round(image.width * k));
    const dh = Math.max(1, Math.round(image.height * k));
    if (cv.width !== dw) cv.width = dw;
    if (cv.height !== dh) cv.height = dh;

    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dw, dh);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, dw, dh);

    if (!grid || grid.error) return;
    ctx.lineWidth = 1;
    grid.rects.forEach((r, i) => {
      ctx.strokeStyle =
        i < config.MAX_FRAMES ? 'rgba(82,229,255,0.9)' : 'rgba(255,205,117,0.35)';
      ctx.strokeRect(r.x * k + 0.5, r.y * k + 0.5, r.w * k - 1, r.h * k - 1);
    });
  }, [image, grid]);

  const patch = (part: Partial<SheetSlice>): void => {
    setSlice((prev) => ({ ...prev, ...part }));
  };

  const loadFile = async (file?: File): Promise<void> => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Нужен PNG или другой файл изображения', 'warn');
      audio.err();
      return;
    }
    try {
      const img = await sheet.readImageFile(file);
      setImage(img);
      setName(file.name);
      setSlice(sheet.suggestSlice(img.width, img.height));
      audio.blip(560, 0.05, 'square', 0.6);
    } catch {
      toast('Не удалось прочитать изображение', 'danger');
      audio.err();
    }
  };

  const chooseFile = (): void => fileRef.current?.click();

  const apply = (): void => {
    if (!image || !canImport) return;
    const result = editorActions.importSheet(image, slice, effectiveMode);
    if (!result.ok) {
      toast(result.error ?? 'Не удалось импортировать лист', 'danger');
      audio.err();
      return;
    }
    editorActions.closeSheet();
  };

  return (
    <dialog
      ref={dlgRef}
      onClose={() => editorActions.closeSheet()}
      onClick={(e) => {
        if (e.target === e.currentTarget) editorActions.closeSheet();
      }}
      className="m-auto max-h-[90vh] w-[min(680px,94vw)] border border-line2 bg-surface p-0 text-ink shadow-[6px_6px_0_var(--color-shadow),0_0_60px_rgba(82,229,255,0.12)]"
    >
      <div className="flex items-center justify-between gap-2.5 border-b border-line px-4 py-3.5">
        <h2 className="font-px text-[10px] tracking-[1px] text-cyan">ИЗ СПРАЙТ-ЛИСТА</h2>
        <IconButton
          label="Закрыть (Esc)"
          icon="x"
          iconSize={16}
          onClick={() => editorActions.closeSheet()}
        />
      </div>

      <div className="max-h-[calc(90vh-52px)] overflow-y-auto p-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void loadFile(file);
          }}
        />

        {!image ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void loadFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              'flex min-h-[240px] flex-col items-center justify-center gap-3 border border-dashed p-6 text-center transition',
              dragOver ? 'border-cyan bg-cyan/10' : 'border-line2 bg-bg1/50'
            )}
          >
            <Icon name="sheet" size={34} className="text-dim" />
            <p className="text-[12.5px] text-muted">
              Перетащите PNG спрайт-листа сюда или выберите файл
            </p>
            <Button variant="ghost" icon="upload" onClick={chooseFile}>
              Выбрать PNG
            </Button>
            <p className="text-[10px] leading-[1.45] text-dim">
              Прозрачный фон · до 2000 клеток · первые {config.MAX_FRAMES} станут кадрами
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 text-[11px] text-dim">
              <span className="min-w-0 truncate">
                {name} · {image.width}×{image.height}
              </span>
              <button
                type="button"
                onClick={chooseFile}
                className="flex-none text-[11px] text-cyan underline-offset-2 hover:underline"
              >
                Другой файл
              </button>
            </div>

            <div
              className="mt-2 flex max-h-[260px] items-center justify-center overflow-auto border border-line2 p-2"
              style={{
                background:
                  'repeating-conic-gradient(var(--color-chk1) 0% 25%, var(--color-chk2) 0% 50%) 0 0 / 12px 12px'
              }}
            >
              <canvas ref={previewRef} className="pixelated block h-auto max-w-full" />
            </div>

            <div className="mt-3">
              <FieldLabel className="mb-[7px]">Сетка нарезки</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                <NumField
                  label="Клетка, ширина"
                  value={slice.cellW}
                  min={1}
                  max={1024}
                  onChange={(v) => patch({ cellW: v })}
                />
                <NumField
                  label="Клетка, высота"
                  value={slice.cellH}
                  min={1}
                  max={1024}
                  onChange={(v) => patch({ cellH: v })}
                />
                <NumField
                  label="Сдвиг X"
                  value={slice.offsetX}
                  min={0}
                  max={1024}
                  onChange={(v) => patch({ offsetX: v })}
                />
                <NumField
                  label="Сдвиг Y"
                  value={slice.offsetY}
                  min={0}
                  max={1024}
                  onChange={(v) => patch({ offsetY: v })}
                />
                <NumField
                  label="Зазор X"
                  value={slice.gapX}
                  min={0}
                  max={256}
                  onChange={(v) => patch({ gapX: v })}
                />
                <NumField
                  label="Зазор Y"
                  value={slice.gapY}
                  min={0}
                  max={256}
                  onChange={(v) => patch({ gapY: v })}
                />
              </div>

              <div className="mt-2 flex items-center gap-2">
                <span className="flex-none text-[10px] text-dim">Быстро</span>
                <Chips
                  className="min-w-0 flex-1"
                  options={sheet.cells}
                  isActive={(n) => slice.cellW === n && slice.cellH === n}
                  getTitle={(n) => `Клетка ${n}×${n}`}
                  onSelect={(n) => patch({ cellW: n, cellH: n })}
                />
              </div>
            </div>

            <div
              className={cn(
                'mt-3 border px-2.5 py-2 font-mono text-[11px]',
                grid?.error
                  ? 'border-danger/60 bg-danger/10 text-danger'
                  : 'border-line bg-bg1/60 text-dim'
              )}
            >
              {grid?.error ??
                (grid
                  ? `${grid.cols} × ${grid.rows} = ${grid.rects.length} клеток`
                  : '')}
              {grid && !grid.error && (
                <span className="text-muted"> · холст {target.w}×{target.h}</span>
              )}
            </div>

            {target.scaled && (
              <p className="mt-1.5 text-[10px] leading-[1.45] text-amber">
                Клетка {Math.max(1, Math.round(slice.cellW))}×
                {Math.max(1, Math.round(slice.cellH))} будет масштабирована до {target.w}×
                {target.h}.
              </p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {MODES.map((item) => {
                const disabled = item.value === 'append' && !appendOk;
                const active = effectiveMode === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => setMode(item.value)}
                    className={cn(
                      'border px-2 py-2 text-[11.5px] font-semibold transition',
                      'disabled:cursor-not-allowed disabled:opacity-35',
                      active
                        ? 'border-cyan/60 bg-cyan/10 text-cyan'
                        : 'border-line bg-bg1 text-muted hover:border-line2 hover:text-ink'
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {!appendOk && (
              <p className="mt-1.5 text-[10px] leading-[1.45] text-dim">
                {framesCount >= config.MAX_FRAMES
                  ? `Достигнут лимит ${config.MAX_FRAMES} кадров — доступна только замена.`
                  : `Добавление доступно, когда клетка совпадает с холстом ${canvasW}×${canvasH}.`}
              </p>
            )}
          </>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-[10px] text-dim">
            {image && grid && !grid.error && grid.rects.length > take
              ? `Будут взяты первые ${take} из ${grid.rects.length}`
              : 'Ctrl+Z отменяет импорт'}
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => editorActions.closeSheet()}>
              Отмена
            </Button>
            <Button variant="primary" icon="check" disabled={!canImport} onClick={apply}>
              Импортировать
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
