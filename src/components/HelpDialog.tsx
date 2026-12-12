/* Диалог «Горячие клавиши» на нативном <dialog>. */
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { audio } from '../core/feedback';
import { editorActions, useEditor } from '../store/editor';
import { IconButton } from './ui/Button';
import { Kbd } from './ui/Kbd';

function Row({ label, keys }: { label: string; keys: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2.5 py-[3.5px] text-[12.5px] text-muted">
      <span>{label}</span>
      <Kbd>{keys}</Kbd>
    </div>
  );
}

export function HelpDialog() {
  const open = useEditor((s) => s.helpOpen);
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      audio.blip(660, 0.05, 'triangle', 0.6);
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={() => editorActions.closeHelp()}
      onClick={(e) => {
        if (e.target === e.currentTarget) editorActions.closeHelp();
      }}
      className="m-auto max-h-[84vh] w-[min(620px,92vw)] border border-line2 bg-surface p-0 text-ink shadow-[6px_6px_0_var(--color-shadow),0_0_60px_rgba(82,229,255,0.12)]"
    >
      <div className="flex items-center justify-between gap-2.5 border-b border-line px-4 py-3.5">
        <h2 className="font-px text-[10px] tracking-[1px] text-cyan">ГОРЯЧИЕ КЛАВИШИ</h2>
        <IconButton
          label="Закрыть (Esc)"
          icon="x"
          iconSize={16}
          onClick={() => editorActions.closeHelp()}
        />
      </div>

      <div className="max-h-[calc(84vh-52px)] overflow-y-auto p-4">
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div>
            <h4 className="mb-[9px] font-px text-[8px] tracking-[1px] text-amber">ИНСТРУМЕНТЫ</h4>
            <Row label="Карандаш" keys="B" />
            <Row label="Ластик" keys="E" />
            <Row label="Спрей (дизеринг)" keys="S" />
            <Row label="Заливка" keys="G" />
            <Row label="Пипетка" keys="I" />
            <Row label="Выделение" keys="V" />
            <Row label="Объект (по прозрачности)" keys="W" />
            <Row label="Линия" keys="L" />
            <Row label="Прямоугольник" keys="R" />
            <Row label="Эллипс" keys="O" />
          </div>
          <div>
            <h4 className="mb-[9px] font-px text-[8px] tracking-[1px] text-amber">
              ПРАВКА, КАДРЫ И ВИД
            </h4>
            <Row label="Отменить / повторить" keys="Ctrl+Z / Ctrl+Y" />
            <Row label="Выделить всё" keys="Ctrl+A" />
            <Row label="Копировать / вырезать / вставить" keys="Ctrl+C / X / V" />
            <Row label="Снять выделение / отменить перенос" keys="Esc" />
            <Row label="Завершить перенос" keys="Enter" />
            <Row label="Удалить выделение или очистить кадр" keys="Delete" />
            <Row label="Кадр: добавить / дублировать" keys="N / Shift+N" />
            <Row label="Кадр: назад / вперёд" keys=", / ." />
            <Row label="Играть / пауза" keys="P" />
            <Row label="Поменять цвета" keys="X" />
            <Row label="Размер кисти" keys="[ и ]" />
            <Row label="Симметрия X" keys="M" />
            <Row label="Масштаб / вписать" keys="− + / 0" />
            <Row label="Скачать PNG" keys="Ctrl+S" />
            <Row label="Это окно" keys="?" />
          </div>
        </div>

        <div className="mt-[15px] border-t border-line pt-3 text-[11.5px] leading-[1.7] text-dim">
          <b className="text-muted">Мышь:</b> ПКМ рисует вторичным цветом · Alt+клик — быстрый выбор
          пипеткой без смены инструмента · ПКМ по палитре назначает вторичный цвет · колесо над
          холстом — зум к курсору · Space+drag или средняя кнопка — прокрутка.
          <br />
          <b className="text-muted">Выделение (V):</b> тяните рамку по холсту; перетаскивание внутри
          поднимает пиксели в плавающий слой — холст меняется только после клика вне выделения или
          Enter (оба завершают режим и снимают рамку), а Esc отменяет перенос и снимает рамку.
          Alt+перетаскивание — копия, Shift — по одной оси. Ctrl+C / X / V — копировать, вырезать и
          вставить, Delete — стереть.
          <br />
          <b className="text-muted">Объект (W):</b> клик по непрозрачному пикселю выделяет всю
          связную фигуру на прозрачном фоне; Shift+клик добавляет область, Alt+клик или ПКМ —
          вычитает. Перетаскивание внутри выделения переносит фигуру так же, как у «Выделения»;
          рамка сохраняется при переключении между V и W.
          <br />
          Буквенные клавиши работают в любой раскладке. Рисунок, кадры и настройки автоматически
          сохраняются в браузере.
        </div>
      </div>
    </dialog>
  );
}
