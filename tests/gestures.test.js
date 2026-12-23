import test from 'node:test';
import assert from 'node:assert/strict';
import { createGestureTracker, SETTINGS } from '../src/gestures.js';

// Sahte el: el boyu 0.2; gap = başparmak ile işaret parmağı arası mesafe.
function hand({ x = 0.5, y = 0.5, gap = 0.2 } = {}) {
  const points = Array.from({ length: 21 }, () => ({ x, y }));
  points[9] = { x, y: y - 0.2 };
  points[4] = { x, y: y - gap / 2 };
  points[8] = { x, y: y + gap / 2 };
  return points;
}

const feed = (tracker, hands, times = 3) => {
  let result;
  for (let i = 0; i < times; i++) result = tracker.update(hands, 1);
  return result;
};

test('pinch needs a few stable frames, then grabs', () => {
  const t = createGestureTracker();
  assert.equal(feed(t, [hand({ gap: 0.02 })], 2).mode, 'idle');
  assert.equal(t.update([hand({ gap: 0.02 })], 1).mode, 'grab');
});

test('moving a pinched hand rotates, mirrored horizontally', () => {
  const t = createGestureTracker();
  feed(t, [hand({ gap: 0.02 })]);
  const r = t.update([hand({ x: 0.6, y: 0.6, gap: 0.02 })], 1);
  assert.ok(r.dx < 0, 'image right is user left');
  assert.ok(r.dy > 0);
});

test('release stops rotation, with hysteresis', () => {
  const t = createGestureTracker();
  feed(t, [hand({ gap: 0.02 })]);
  assert.equal(t.update([hand({ gap: 0.09 })], 1).mode, 'grab'); // ratio 0.45: still held
  const r = t.update([hand({ x: 0.8, gap: 0.2 })], 1);
  assert.deepEqual(r, { mode: 'idle', dx: 0, dy: 0, scale: 1 });
});

test('hands moving apart enlarge, together shrink', () => {
  const t = createGestureTracker();
  feed(t, [hand({ x: 0.4 }), hand({ x: 0.6 })]);
  assert.ok(t.update([hand({ x: 0.3 }), hand({ x: 0.7 })], 1).scale > 1);
  const u = createGestureTracker();
  feed(u, [hand({ x: 0.3 }), hand({ x: 0.7 })]);
  assert.ok(u.update([hand({ x: 0.4 }), hand({ x: 0.6 })], 1).scale < 1);
});

test('losing a hand and coming back does not jump', () => {
  const t = createGestureTracker();
  feed(t, [hand({ x: 0.2, gap: 0.02 })]);
  assert.equal(t.update([], 1).mode, 'none');
  const r = feed(t, [hand({ x: 0.8, gap: 0.02 })]);
  assert.equal(r.dx, 0);
});

test('tiny jitter is ignored', () => {
  const t = createGestureTracker();
  feed(t, [hand({ gap: 0.02 })]);
  const r = t.update([hand({ x: 0.501, gap: 0.02 })], 1);
  assert.equal(r.dx, 0);
});

test('slow movement is not swallowed by the dead zone', () => {
  const t = createGestureTracker();
  feed(t, [hand({ x: 0.4, gap: 0.02 })]);
  let total = 0;
  for (let i = 1; i <= 100; i++) total += t.update([hand({ x: 0.4 + i * 0.001, gap: 0.02 })], 1).dx;
  assert.ok(Math.abs(total + 0.1 * SETTINGS.rotateSpeed) < 0.008 * SETTINGS.rotateSpeed, `unexpected total ${total}`);

  const u = createGestureTracker();
  feed(u, [hand({ x: 0.4 }), hand({ x: 0.6 })]);
  let scale = 1;
  for (let i = 1; i <= 100; i++) scale *= u.update([hand({ x: 0.4 - i * 0.0005 }), hand({ x: 0.6 + i * 0.0005 })], 1).scale;
  assert.ok(Math.abs(scale - 1.5) < 0.05, `expected about 1.5, got ${scale}`);
});

// İşaret eden el: işaret parmağı uzun, diğerleri kıvrık.
function pointingHand({ x = 0.5, y = 0.7 } = {}) {
  const points = hand({ x, y });
  points[8] = { x, y: y - 0.4 };
  points[4] = { x: x + 0.1, y: y - 0.1 };
  for (const tip of [12, 16, 20]) points[tip] = { x, y: y - 0.2 };
  return points;
}

test('pointing gives a mirrored screen cursor', () => {
  const t = createGestureTracker();
  const r = t.update([pointingHand({ x: 0.3 })], 1);
  assert.equal(r.mode, 'point');
  assert.ok(r.cursor.x > 0.5, 'image left is screen right');
});

test('an open hand is not pointing', () => {
  const points = pointingHand();
  for (const tip of [12, 16, 20]) points[tip] = { x: 0.5, y: 0.3 };
  const r = createGestureTracker().update([points], 1);
  assert.equal(r.mode, 'idle');
  assert.equal(r.cursor, undefined);
});
