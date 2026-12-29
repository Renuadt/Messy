import { useEffect, useState } from 'react';
import { registerAppWorker } from '../pwa/client.ts';

export function UpdateNotice() {
  const [waiting, setWaiting] = useState<ServiceWorker>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;
    void registerAppWorker((worker) => {
      if (!disposed) setWaiting(worker);
    })
      .then((removeListeners) => {
        if (disposed) removeListeners();
        else cleanup = removeListeners;
      })
      .catch((error: unknown) => {
        if (!disposed) setFailed(true);
        console.error('Messy offline setup failed', error);
      });
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  if (failed)
    return (
      <span
        className="update-control"
        role="status"
        aria-label="Offline setup failed"
        title="Offline setup failed"
      >
        !
      </span>
    );
  if (!waiting) return null;
  return (
    <button
      type="button"
      className="update-control"
      aria-label="Reload to update"
      title="Reload to update"
      onClick={() => {
        navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
          once: true,
        });
        waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
      }}
    >
      ↻
    </button>
  );
}
