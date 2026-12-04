/* Секция цвета: основной/вторичный цвет, HEX и недавние оттенки. */
import { useEffect, useRef, useState } from 'react';
import { audio } from '../core/feedback';
import { editorActions, useEditor } from '../store/editor';
import { cn } from '../lib/cn';
import { FieldLabel } from './ui/FieldLabel';
import { IconButton } from './ui/Button';
import { Panel } from './ui/Panel';

export function ColorPanel() {
  const primary = useEditor((s) => s.primary);
  const secondary = useEditor((s) => s.secondary);
  const recent = useEditor((s) => s.recent);

  const [hex, setHex] = useState(primary.slice(1).toUpperCase());
  const [invalid, setInvalid] = useState(false);
  const hexRef = useRef<HTMLDivElement>(null);
  const hexInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== hexInput.current) {
      setHex(primary.slice(1).toUpperCase());
    }
  }, [primary]);

  const shake = (): void => {
    const el = hexRef.current;
    if (!el) return;
    el.classList.remove('anim-shake');
    void el.offsetWidth;
    el.classList.add('anim-shake');
  };

  const commitHex = (): void => {
    let value = hex.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(value)) {
      value = value
        .split('')
        .map((ch) => ch + ch)
        .join('');
    }
    if (/^[0-9a-fA-F]{6}$/.test(value)) {
      const next = '#' + value.toLowerCase();
      if (next !== primary) {
        editorActions.setPrimary(next, true);
        audio.pick();
      }
      setInvalid(false);
    } else {
      setInvalid(true);
      shake();
      setHex(primary.slice(1).toUpperCase());
      audio.err();
    }
  };

  return (
    <Panel title="ЦВЕТ" accent="var(--color-mag)" index={0}>
      <div className="flex items-center gap-2">
        <label
          className="relative h-[46px] w-[46px] flex-none cursor-pointer border-2 border-white/25 shadow-[0_3px_0_var(--color-shadow),inset_0_0_0_1px_rgba(0,0,0,0.4)] transition hover:-translate-y-px hover:border-white"
          style={{ background: primary }}
          title="Основной цвет — открыть пипетку системы"
        >
          <input
            type="color"
            value={primary}
            aria-label="Основной цвет"
            onInput={(e) => editorActions.setPrimary(e.currentTarget.value)}
            onBlur={(e) => {
              editorActions.pushRecent(e.currentTarget.value);
              audio.pick();
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <IconButton
          label="Поменять цвета местами (X)"
          icon="swap"
          iconSize={16}
          onClick={() => editorActions.swapColors()}
        />

        <button
          type="button"
          onClick={() => editorActions.swapColors()}
          title="Вторичный цвет (ПКМ рисует им) — клик меняет местами"
          className="h-8 w-8 flex-none border-2 border-white/20 shadow-[0_3px_0_var(--color-shadow),inset_0_0_0_1px_rgba(0,0,0,0.4)] transition hover:-translate-y-px hover:border-amber"
          style={{ background: secondary }}
          aria-label="Вторичный цвет"
        />

        <div
          ref={hexRef}
          className={cn(
            'flex h-[34px] min-w-0 flex-1 items-center border bg-bg1 px-2',
            invalid ? 'border-danger' : 'border-line2'
          )}
        >
          <b className="flex-none font-mono text-[13px] font-semibold text-dim">#</b>
          <input
            ref={hexInput}
            value={hex}
            maxLength={6}
            spellCheck={false}
            aria-label="HEX-код цвета"
            onChange={(e) => {
              setHex(e.target.value);
              setInvalid(false);
            }}
            onBlur={commitHex}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            className="w-0 min-w-0 flex-1 border-0 bg-transparent px-1.5 py-1 font-mono text-[13px] font-semibold tracking-[1px] text-ink uppercase"
          />
        </div>
      </div>

      <FieldLabel className="mt-[9px] mb-[5px]">Недавние</FieldLabel>
      <div className="flex min-h-[22px] flex-wrap gap-[5px]">
        {recent.length === 0 && <span className="text-[11px] text-dim">пока пусто</span>}
        {recent.map((color) => (
          <button
            key={color}
            type="button"
            title={`${color} · ПКМ — вторичный`}
            onClick={() => {
              editorActions.setPrimary(color, true);
              audio.pick();
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              editorActions.setSecondary(color);
              audio.pick();
            }}
            className="h-[22px] w-[22px] border border-white/20 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)] transition hover:scale-[1.18] hover:border-white"
            style={{ background: color }}
          />
        ))}
      </div>
    </Panel>
  );
}
