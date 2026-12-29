export async function registerAppWorker(onWaiting: (worker: ServiceWorker) => void): Promise<() => void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return () => {};
  const scope = new URL(import.meta.env.BASE_URL, document.baseURI);
  const registration = await navigator.serviceWorker.register(new URL('sw.js', scope), {
    scope: scope.pathname,
    updateViaCache: 'none',
  });

  const watchInstalling = () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) onWaiting(worker);
    });
  };
  registration.addEventListener('updatefound', watchInstalling);
  watchInstalling();
  if (registration.waiting && navigator.serviceWorker.controller) onWaiting(registration.waiting);

  function checkOnReturn() {
    if (document.visibilityState === 'visible') void registration.update().catch(() => {});
  }
  document.addEventListener('visibilitychange', checkOnReturn);
  return () => {
    registration.removeEventListener('updatefound', watchInstalling);
    document.removeEventListener('visibilitychange', checkOnReturn);
  };
}
