/* Секция боковой панели с цветным маркером. */
import type { ReactNode } from 'react';

interface PanelProps {
  title: string;
  accent: string;
  index: number;
  children: ReactNode;
}

export function Panel({ title, accent, index, children }: PanelProps) {
  return (
    <section
      className="anim-rise flex-none border border-line bg-surface p-3 shadow-[0_4px_0_rgba(7,8,18,0.6)]"
      style={{ animationDelay: `${index * 70 + 200}ms` }}
    >
      <h3 className="mb-[11px] flex items-center gap-2 font-px text-[8px] tracking-[1px] text-muted">
        <span
          className="h-[7px] w-[7px] flex-none"
          style={{ background: accent, boxShadow: `0 0 8px ${accent}` }}
        />
        {title}
      </h3>
      {children}
    </section>
  );
}
