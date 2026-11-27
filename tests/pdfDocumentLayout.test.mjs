import test from 'node:test';
import assert from 'node:assert/strict';
import { F4_PAPER, computeContainSize, computeF4Placement } from '../src/utils/pdfDocumentLayout';

test('F4 paper constants enforce 215x330mm with 2.5cm margins and 1:1 96dpi capture width', () => {
  assert.equal(F4_PAPER.widthMm, 215);
  assert.equal(F4_PAPER.heightMm, 330);
  assert.equal(F4_PAPER.marginMm, 25);
  assert.equal(F4_PAPER.contentWidthMm, 165);
  assert.equal(F4_PAPER.contentHeightMm, 280);
  assert.equal(F4_PAPER.captureWidthPx, 624);
});

test('computeContainSize preserves square logo aspect ratio without squishing', () => {
  const fitted = computeContainSize(500, 500, 80, 96);
  assert.equal(fitted.width, 80);
  assert.equal(fitted.height, 80);
});

test('computeContainSize preserves portrait shield logo aspect ratio', () => {
  const fitted = computeContainSize(400, 480, 84, 84);
  assert.equal(fitted.width, 70);
  assert.equal(fitted.height, 84);
});

test('computeContainSize preserves wide landscape logo aspect ratio', () => {
  const fitted = computeContainSize(800, 400, 84, 84);
  assert.equal(fitted.width, 84);
  assert.equal(fitted.height, 42);
});

test('computeF4Placement keeps normal height document within 25mm margins at full 165mm width', () => {
  const placement = computeF4Placement(1872, 2700); // 624x900 @ 3x scale
  assert.equal(placement.drawX, 25);
  assert.equal(placement.drawY, 25);
  assert.equal(placement.drawWidth, 165);
  assert.ok(placement.drawHeight <= 280);
});

test('computeF4Placement scales tall document proportionally inside 25mm margins', () => {
  const placement = computeF4Placement(1872, 3600); // taller than 280mm
  assert.equal(placement.drawY, 25);
  assert.equal(placement.drawHeight, 280);
  assert.ok(placement.drawWidth < 165);
  assert.ok(placement.drawX > 25);
  // Aspect ratio strictly preserved
  const origRatio = 1872 / 3600;
  const drawRatio = placement.drawWidth / placement.drawHeight;
  assert.ok(Math.abs(origRatio - drawRatio) < 0.001);
});
