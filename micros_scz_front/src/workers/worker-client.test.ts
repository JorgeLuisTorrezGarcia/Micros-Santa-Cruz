import test from 'node:test';
import assert from 'node:assert/strict';

test('a worker failure replays pending and subsequent queries against the initialized local index', { timeout: 5000 }, async t => {
  let terminated = false;
  class TestWorker {
    onmessage?: (event: { data: object }) => void;
    onerror?: () => void;
    postMessage({ id, type }: { id: number; type: string }) {
      if (type === 'INIT_DATA') {
        queueMicrotask(() => this.onmessage?.({ data: { id, success: true } }));
      } else {
        queueMicrotask(() => this.onerror?.());
      }
    }
    terminate() { terminated = true; }
  }
  Object.assign(globalThis, { window: {}, Worker: TestWorker });
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'Worker');
  });
  const { routeWorkerService } = await import('./worker-client.ts');
  await routeWorkerService.initData({ geoJsonObject: {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature', properties: { name: 'Línea 1' },
      geometry: { type: 'LineString', coordinates: [[-63.18, -17.78], [-63.181, -17.781]] },
    }],
  } });
  const near = () => routeWorkerService.queryNear([-63.18, -17.78], 300);
  const [first, second] = await Promise.all([near(), near()]);
  assert.ok(terminated);
  assert.equal(first.length, 1);
  assert.deepEqual(second, first);
  assert.deepEqual(await near(), first);
});
