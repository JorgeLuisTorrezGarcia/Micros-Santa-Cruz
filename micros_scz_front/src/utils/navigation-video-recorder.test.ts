import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getVideoFrameCount,
  getVideoFrameProgress,
} from './navigation-video-recorder.ts';

test('video frame count matches the requested duration and frame rate', () => {
  assert.equal(getVideoFrameCount(14, 30), 420);
  assert.equal(getVideoFrameCount(14, 60), 840);
  assert.equal(getVideoFrameCount(0.01, 30), 2);
});

test('video frame progress includes both route endpoints exactly once', () => {
  const frameCount = getVideoFrameCount(14, 30);
  assert.equal(getVideoFrameProgress(0, frameCount), 0);
  assert.equal(getVideoFrameProgress(frameCount - 1, frameCount), 1);
  assert.ok(Math.abs(getVideoFrameProgress(209, frameCount) - 0.5) < 0.002);
  assert.throws(() => getVideoFrameProgress(frameCount, frameCount), RangeError);
});

test('video export rejects invalid duration or frame rate values', () => {
  assert.throws(() => getVideoFrameCount(0, 30), RangeError);
  assert.throws(() => getVideoFrameCount(14, Number.NaN), RangeError);
});
