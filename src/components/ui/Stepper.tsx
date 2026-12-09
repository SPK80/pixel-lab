/* Степпер размера: минус / число / плюс. */
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const [text, setText] = useState(String(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== inputRef.current) setText(String(value));
  }, [value]);

  const commit = (): void => {
    const n = Number(text);
    if (!Number.isFinite(n) || text.trim() === '') {
      setText(String(value));
      return;
    }
    const next = Math.min(max, Math.max(min, Math.round(n) || value));
    onChange(next);
    setText(String(next));
  };

  const setClamped = (next: number): void => {
    onChange(Math.min(max, Math.max(min, Math.round(next))));
  };

  return (
    <div className="flex min-w-0 flex-1 items-center">
      <button
        type="button"
        title="Меньше"
        aria-label={`${label}: меньше`}
        onClick={() => setClamped(value - 1)}
        disabled={value <= min}
        className="flex h-[30px] w-[27px] flex-none items-center justify-center border border-line2 bg-surface2 text-muted transition hover:border-cyan hover:text-cyan active:bg-bg1 disabled:opacity-40"
      >
        <Icon name="minus" size={16} />
      </button>
      <input
        ref={inputRef}
        type="number"
        aria-label={label}
        min={min}
        max={max}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        className="h-[30px] w-full min-w-0 border-y border-line2 bg-bg1 text-center font-mono text-[13px] font-semibold text-ink [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        title="Больше"
        aria-label={`${label}: больше`}
        onClick={() => setClamped(value + 1)}
        disabled={value >= max}
        className="flex h-[30px] w-[27px] flex-none items-center justify-center border border-line2 bg-surface2 text-muted transition hover:border-cyan hover:text-cyan active:bg-bg1 disabled:opacity-40"
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}
