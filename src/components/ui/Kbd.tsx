/* Клавиша клавиатуры. */
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type KbdSize = 'sm' | 'md';

const SIZES: Record<KbdSize, string> = {
  sm: 'px-1 py-px text-[10px] text-muted',
  md: 'border-b-[3px] px-[7px] py-0.5 text-[11px] text-ink'
};

interface KbdProps {
  children: ReactNode;
  size?: KbdSize;
}

export function Kbd({ children, size = 'md' }: KbdProps) {
  return (
    <kbd
      className={cn(
        'border border-line2 bg-bg1 font-mono whitespace-nowrap',
        SIZES[size]
      )}
    >
      {children}
    </kbd>
  );
}
