/* Сигнал «состояние изменилось»: ядро уведомляет React-слой, не импортируя его. */

type Listener = () => void;

const listeners = new Set<Listener>();

export function subscribeUI(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function notifyUI(): void {
  for (const fn of listeners) fn();
}
