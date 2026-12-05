/* Сохранение перед закрытием/скрытием вкладки. */
import { useEffect } from 'react';
import { runtimeState } from '../core/state';
import { storage } from '../core/storage';

export function useAutosave(): void {
  useEffect(() => {
    const flush = (): void => {
      clearTimeout(runtimeState.saveTimer);
      storage.save();
    };
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') flush();
    };

    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
}
