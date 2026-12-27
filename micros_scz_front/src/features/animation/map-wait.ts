import type * as maplibregl from 'maplibre-gl';

export function waitForIdle(
  map: maplibregl.Map,
  timeoutMs = 2500,
  signal?: AbortSignal
): Promise<boolean> {
  return new Promise((resolve) => {
    let finished = false;
    const finish = (didBecomeIdle: boolean) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      map.off('idle', handleIdle);
      resolve(didBecomeIdle);
    };
    const handleIdle = () => finish(true);
    const timer = setTimeout(() => finish(false), timeoutMs);

    const abort = () => finish(false);
    if (signal?.aborted) return abort();
    signal?.addEventListener('abort', abort, { once: true });
    map.on('idle', handleIdle);
    map.triggerRepaint();
  });
}
