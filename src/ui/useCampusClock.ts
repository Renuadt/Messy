import { useEffect, useState } from 'react';

export function useCampusClock(level: 'minute' | 'countdown', target?: number) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer: number | undefined;
    function sync() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const instant = Date.now();
      setNow(instant);
      const remaining = (target ?? Infinity) - instant;
      if (level === 'countdown' && remaining <= 0) return;
      const next =
        level === 'minute'
          ? 60_000 - (instant % 60_000)
          : remaining < 60_000
            ? remaining % 1000 || 1000
            : Math.min(remaining - 59_999, remaining % 60_000 || 60_000);
      timer = window.setTimeout(sync, Math.max(20, next));
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pageshow', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('focus', sync);
    };
  }, [level, target]);

  return now;
}
