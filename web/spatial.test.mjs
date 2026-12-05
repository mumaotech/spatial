import assert from 'node:assert/strict';
import test from 'node:test';
import { anaglyph, eyeOrder, foldedDisplay, project, screenCamera, stereoCameras } from './spatial.mjs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);
const eye = [0.2, 1.7, 3.2];
const config = { widthPixels: 600, heightPixels: 860, seam: 0.42, angle: 110, width: 2 };

test('a fold allocates the same physical length per pixel on both panels', () => {
  const { upper, lower, split, upperLength, lowerLength } = foldedDisplay(config);
  assert.deepEqual(upper.bottomLeft, lower.topLeft);
  close(upperLength / split, lowerLength / (860 - split));
  const aboveSeam = eye.map((value, index) => value * .2 + [.3, 0, 0][index] * .8);
  const a = project(screenCamera(upper, eye), aboveSeam);
  const b = project(screenCamera(lower, eye), aboveSeam);
  close(a[0], b[0]);
  close(a[1], -1);
  close(b[1], 1);
});

test('invalid geometry and a viewpoint behind the panel are rejected', () => {
  assert.throws(() => foldedDisplay({ ...config, angle: Number.NaN }), RangeError);
  assert.throws(() => foldedDisplay({ ...config, widthPixels: 0 }), RangeError);
  assert.throws(() => foldedDisplay({ ...config, seam: 0 }), RangeError);
  assert.throws(() => screenCamera(foldedDisplay(config).lower, [0, -1, 3]), RangeError);
});

test('independent eye cameras agree at convergence and give a nearer cube corner nonzero disparity', () => {
  const [left, right] = stereoCameras({ aspect: 1.5, separation: .16, distance: 3 });
  close(project(left, [.4, .2, 0])[0], project(right, [.4, .2, 0])[0]);
  assert.notEqual(project(left, [.4, .2, .8])[0], project(right, [.4, .2, .8])[0]);
  assert.deepEqual(eyeOrder('parallel'), [0, 1]);
  assert.deepEqual(eyeOrder('cross'), [1, 0]);
  assert.throws(() => eyeOrder('invalid'), RangeError);
});

test('red-cyan and red-blue route the left red and independent right channels', () => {
  assert.deepEqual(anaglyph([12, 90, 60], [52, 120, 240], 'red-cyan'), [12, 120, 240]);
  assert.deepEqual(anaglyph([12, 90, 60], [52, 120, 240], 'red-blue'), [12, 0, 240]);
  assert.throws(() => anaglyph([12, 90, 60], [52, 120, 240], 'invalid'), RangeError);
});
