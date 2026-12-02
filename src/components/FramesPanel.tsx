/* Секция анимации: кадры, воспроизведение, FPS и призрак кадра. */
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { config } from '../core/config';
import { frames } from '../core/frames';
import { audio } from '../core/feedback';
import { editorActions, useEditor } from '../store/editor';
import { cn } from '../lib/cn';
import { Icon } from './ui/Icon';
import { Panel } from './ui/Panel';
import { Slider } from './ui/Slider';
import { Toggle } from './ui/Toggle';

const MAX = config.MAX_FRAMES;

interface MiniButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function MiniButton({ label, active, disabled, onClick, children }: MiniButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-[30px] w-[30px] flex-none items-center justify-center border transition duration-100',
        'disabled:pointer-events-none disabled:opacity-35',
        active
          ? 'border-lime/55 text-lime shadow-[0_2px_0_var(--color-shadow),0_0_10px_rgba(167,240,112,0.3)]'
          : 'border-line2 bg-surface2 text-muted shadow-[0_2px_0_var(--color-shadow)] hover:text-ink hover:shadow-[0_3px_0_var(--color-shadow)]'
      )}
    >
      {children}
    </button>
  );
}

interface ThumbProps {
  index: number;
  w: number;
  h: number;
  version: string;
  active: boolean;
  onSelect: () => void;
}

function FrameThumb({ index, w, h, version, active, onSelect }: ThumbProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    frames.registerThumb(index, cv);
    return () => frames.unregisterThumb(index, cv);
    // version перерисовывает миниатюру при выборе/добавлении кадров
  }, [index, version, w, h]);

  return (
    <button
      type="button"
      onClick={onSelect}
      title={`Кадр ${index + 1}`}
      aria-label={`Кадр ${index + 1}`}
      aria-pressed={active}
      className={cn(
        'relative h-[42px] w-[42px] flex-none border p-0.5 transition duration-100',
        'shadow-[0_2px_0_var(--color-shadow)] hover:-translate-y-px hover:border-cyan',
        active
          ? 'border-mag shadow-[0_0_0_1px_var(--color-mag),0_0_12px_rgba(255,77,157,0.35)]'
          : 'border-line2'
      )}
      style={{
        background:
          'repeating-conic-gradient(var(--color-chk1) 0% 25%, var(--color-chk2) 0% 50%) 0 0 / 12px 12px'
      }}
    >
      <canvas
        ref={ref}
        width={w}
        height={h}
        className="pixelated block h-full w-full object-contain"
      />
      <span
        className={cn(
          'pointer-events-none absolute bottom-px left-px bg-bg0/80 px-0.5 py-px font-px text-[7px]',
          active ? 'text-mag' : 'text-ink'
        )}
      >
        {index + 1}
      </span>
    </button>
  );
}

export function FramesPanel() {
  const frameIndex = useEditor((s) => s.frameIndex);
  const framesCount = useEditor((s) => s.framesCount);
  const playing = useEditor((s) => s.playing);
  const fps = useEditor((s) => s.fps);
  const onion = useEditor((s) => s.onion);
  const w = useEditor((s) => s.w);
  const h = useEditor((s) => s.h);
  const version = `${framesCount}:${frameIndex}:${w}x${h}`;

  return (
    <Panel title="АНИМАЦИЯ" accent="var(--color-violet)" index={3}>
      <div className="flex items-start gap-[7px]">
        <div
          className="flex max-h-[104px] min-w-0 flex-1 flex-wrap gap-1.5 overflow-y-auto p-px"
          role="group"
          aria-label="Кадры анимации"
        >
          {Array.from({ length: framesCount }, (_, i) => (
            <FrameThumb
              key={i}
              index={i}
              w={w}
              h={h}
              version={version}
              active={i === frameIndex}
              onSelect={() => editorActions.selectFrame(i)}
            />
          ))}
        </div>
        <button
          type="button"
          title="Добавить кадр (N)"
          aria-label="Добавить кадр"
          disabled={framesCount >= MAX}
          onClick={() => editorActions.addFrame(false)}
          className="flex h-[42px] w-[42px] flex-none items-center justify-center border border-dashed border-line2 bg-bg1 text-muted transition duration-100 hover:border-cyan hover:text-cyan disabled:pointer-events-none disabled:opacity-35"
        >
          <Icon name="plus" size={16} />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <MiniButton label="Предыдущий кадр (,)" onClick={() => editorActions.stepFrame(-1)}>
          <Icon name="chevL" size={16} />
        </MiniButton>
        <MiniButton
          label={playing ? 'Пауза (P)' : 'Играть (P)'}
          active={playing}
          onClick={() => editorActions.togglePlay()}
        >
          <Icon name={playing ? 'pause' : 'play'} size={16} />
        </MiniButton>
        <MiniButton label="Следующий кадр (.)" onClick={() => editorActions.stepFrame(1)}>
          <Icon name="chevR" size={16} />
        </MiniButton>
        <MiniButton
          label="Дублировать кадр (Shift+N)"
          disabled={framesCount >= MAX}
          onClick={() => editorActions.addFrame(true)}
        >
          <Icon name="copy" size={16} />
        </MiniButton>
        <MiniButton
          label="Удалить кадр"
          disabled={framesCount <= 1}
          onClick={() => editorActions.removeFrame()}
        >
          <Icon name="trash" size={16} />
        </MiniButton>
        <span className="min-w-[34px] font-mono text-[10.5px] font-semibold text-cyan">
          {frameIndex + 1}/{framesCount}
        </span>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <Slider
          label="Кадров в секунду"
          value={fps}
          min={1}
          max={24}
          onChange={(v) => editorActions.setFps(v)}
          onCommit={() => audio.toggle()}
        />
        <span className="min-w-[42px] flex-none text-right font-mono text-[11.5px] font-semibold text-cyan">
          {fps} fps
        </span>
      </div>

      <Toggle
        label="Призрак кадра"
        checked={onion}
        onChange={() => editorActions.toggle('onion')}
      />
    </Panel>
  );
}
