import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LORDICON_MOTION_MAP,
  resolveLordiconSize,
  getLordiconMotionClass,
} from '../src/utils/lordiconMotion';

test('resolveLordiconSize normalizes numeric, string, and invalid sizes accurately', () => {
  assert.equal(resolveLordiconSize(24), 24);
  assert.equal(resolveLordiconSize('32px'), 32);
  assert.equal(resolveLordiconSize(18.6), 19);
  assert.equal(resolveLordiconSize(undefined, 20), 20);
  assert.equal(resolveLordiconSize(-5, 20), 20);
  assert.equal(resolveLordiconSize('invalid', 16), 16);
});

test('LORDICON_MOTION_MAP defines valid CSS class and positive duration for all travel icon presets', () => {
  const presets = Object.keys(LORDICON_MOTION_MAP);
  assert.ok(presets.length >= 25, 'Expected full Lordicon travel & medical preset registry');

  for (const preset of presets) {
    const spec = LORDICON_MOTION_MAP[preset];
    assert.ok(spec.className.startsWith('li-anim-'), `Invalid className for ${preset}`);
    assert.ok(spec.keyframe.startsWith('li'), `Invalid keyframe name for ${preset}`);
    assert.ok(spec.durationSec >= 2.5 && spec.durationSec <= 5.0, `Duration out of Lordicon cadence for ${preset}`);
    assert.equal(getLordiconMotionClass(preset), spec.className);
  }
});
