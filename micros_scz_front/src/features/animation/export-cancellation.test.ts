import test from 'node:test';
import assert from 'node:assert/strict';
import { waitForIdle } from './map-wait.ts';
import { recordNavigationCanvasVideo } from './navigation-video-recorder.ts';

test('cancelled export releases pending map idle listener and skips recorder setup', async () => {
  const cancel = new AbortController();
  let listeners = 0;
  const map = { on() { listeners++; }, off() { listeners--; }, triggerRepaint() {} };
  const idle = waitForIdle(map as unknown as Parameters<typeof waitForIdle>[0], 15000, cancel.signal);
  assert.equal(listeners, 1);
  cancel.abort();
  assert.equal(await idle, false);
  assert.equal(listeners, 0);
  await assert.rejects(recordNavigationCanvasVideo({
    canvas: {} as HTMLCanvasElement, durationSeconds: 1,
    signal: cancel.signal, onFrameStep: async () => {},
  }), { name: 'AbortError' });
});

test('closing a running MediaRecorder export releases its tracks without producing a video', async t => {
  const controller = new AbortController();
  let stopped = false;
  let trackStopped = false;
  class FakeRecorder {
    static isTypeSupported() { return true; }
    state = 'inactive';
    onstop?: () => void;
    start() { this.state = 'recording'; }
    stop() {
      stopped = true;
      this.state = 'inactive';
      this.onstop?.();
    }
  }
  const canvas = {
    getContext: () => null,
    captureStream: () => ({ getTracks: () => [{ stop() { trackStopped = true; } }] }),
  };
  Object.assign(globalThis, { document: { createElement: () => canvas }, MediaRecorder: FakeRecorder });
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'document');
    Reflect.deleteProperty(globalThis, 'MediaRecorder');
  });
  await assert.rejects(recordNavigationCanvasVideo({
    canvas: canvas as unknown as HTMLCanvasElement,
    durationSeconds: 1, signal: controller.signal,
    onFrameStep: async () => controller.abort(),
  }), { name: 'AbortError' });
  assert.ok(stopped && trackStopped);
});
