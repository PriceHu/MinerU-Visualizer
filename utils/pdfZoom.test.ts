import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getAutoFitScale, getFitScale } from './pdfZoom.ts';

test('fits a page that is wider than the viewer', () => {
  assert.equal(getFitScale({ width: 1200, height: 600 }, { width: 800, height: 700 }), 2 / 3);
});

test('fits a page that is taller than the viewer', () => {
  assert.equal(getFitScale({ width: 600, height: 1200 }, { width: 800, height: 700 }), 7 / 12);
});

test('does not enlarge pages that are smaller than the viewer', () => {
  assert.equal(getFitScale({ width: 400, height: 500 }, { width: 800, height: 700 }), 1);
});

test('fits a new page when the current zoom would overflow', () => {
  assert.equal(
    getAutoFitScale(1.2, { width: 1200, height: 600 }, { width: 800, height: 700 }),
    2 / 3,
  );
});

test('preserves the current zoom when a new page fits', () => {
  assert.equal(
    getAutoFitScale(1.2, { width: 500, height: 500 }, { width: 800, height: 700 }),
    1.2,
  );
});
