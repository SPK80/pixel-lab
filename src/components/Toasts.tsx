/* Всплывающие уведомления: не больше трёх, живут ~3 секунды. */
import { useEffect, useRef, useState } from 'react';
import { subscribeToasts } from '../core/feedback';
import type { ToastItem, ToastKind } from '../core/types';
import { cn } from '../lib/cn';
import { Icon } from './ui/Icon';
import type { IconName } from './ui/Icon';

interface Item extends ToastItem {
  leaving: boolean;
}

const KIND: Record<ToastKind, { border: string; icon: string; name: IconName }> = {
  info: { border: 'border-l-info', icon: 'text-info', name: 'info' },
  success: { border: 'border-l-ok', icon: 'text-ok', name: 'check' },
  warn: { border: 'border-l-warn', icon: 'text-warn', name: 'alert' },
  danger: { border: 'border-l-danger', icon: 'text-danger', name: 'alert' }
};

export function Toasts() {
  const [items, setItems] = useState<Item[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const off = subscribeToasts((item) => {
      setItems((prev) => {
        const next = [...prev, { ...item, leaving: false }];
        return next.length > 3 ? next.slice(next.length - 3) : next;
      });

      const leave = window.setTimeout(() => {
        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, leaving: true } : x)));
      }, 2800);
      const remove = window.setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
      }, 3060);
      timers.current.push(leave, remove);
    });

    return () => {
      off();
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed bottom-[42px] left-3.5 z-[70] flex max-w-[min(360px,86vw)] flex-col gap-2 max-[920px]:bottom-3.5"
      aria-live="polite"
    >
      {items.map((item) => {
        const kind = KIND[item.type];
        return (
          <div
            key={item.id}
            className={cn(
              'flex items-center gap-2.5 border border-line2 border-l-[3px] bg-surface px-[13px] py-2.5 text-[12.5px] shadow-[4px_4px_0_rgba(7,8,18,0.7)]',
              kind.border,
              item.leaving ? 'anim-tout' : 'anim-tin'
            )}
          >
            <span className={kind.icon}>
              <Icon name={kind.name} size={17} />
            </span>
            <span>{item.msg}</span>
          </div>
        );
      })}
    </div>
  );
}
