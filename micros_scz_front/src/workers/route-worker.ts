import { createRouteEngine } from './route-engine.ts';
import type { RouteCommand, RouteRequest } from './route-protocol.ts';

const engine = createRouteEngine();
let hasDataset = false;

function handleRequest<K extends RouteCommand>({ id, type, payload }: RouteRequest<K>) {
  try {
    const reply = type === 'GET_TILE' ? 'TILE_COMPLETE' : type + '_COMPLETE';
    if (type === 'GET_TILE' && !hasDataset) {
      self.postMessage({ id, type: reply, success: false });
      return;
    }

    const data = engine[type](payload);
    if (type === 'INIT_DATA') hasDataset = true;
    const transfer = 'buffer' in data && data.buffer ? [data.buffer] : [];
    self.postMessage({ id, type: reply, success: true, ...data }, { transfer });
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    self.postMessage({ id, type: 'ERROR', success: false, error });
  }
}

self.onmessage = (event: MessageEvent<RouteRequest>) => handleRequest(event.data);
