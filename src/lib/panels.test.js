import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultPanels, effectivePanels, parsePanels, setPanel } from './panels.js';

test('defaults: both open from 1280 px; below, the rail starts collapsed', () => {
  assert.deepEqual(effectivePanels(null, true), { filters: true, rail: true });
  assert.deepEqual(effectivePanels(null, false), { filters: true, rail: false });
  assert.deepEqual(defaultPanels(false).last, 'filters');
});

test('below 1280 px only one panel is open: opening one closes the other', () => {
  const s = setPanel(null, false, 'rail', true);
  assert.deepEqual(effectivePanels(s, false), { filters: false, rail: true });
  const s2 = setPanel(s, false, 'filters', true);
  assert.deepEqual(effectivePanels(s2, false), { filters: true, rail: false });
  // Closing leaves the other alone.
  assert.deepEqual(effectivePanels(setPanel(s2, false, 'filters', false), false), { filters: false, rail: false });
});

test('both left open at a wide window: below 1280 px the one opened last wins', () => {
  const wideBoth = setPanel(setPanel(null, true, 'filters', false), true, 'filters', true);
  assert.deepEqual(effectivePanels(wideBoth, true), { filters: true, rail: true });
  assert.deepEqual(effectivePanels(wideBoth, false), { filters: true, rail: false });
  const railLast = setPanel(setPanel(null, true, 'rail', false), true, 'rail', true);
  assert.deepEqual(effectivePanels(railLast, false), { filters: false, rail: true });
});

test('stored value: bad JSON or shape means nothing stored', () => {
  assert.equal(parsePanels('{nope'), null);
  assert.equal(parsePanels('{"filters":1}'), null);
  assert.deepEqual(parsePanels('{"filters":false,"rail":true,"last":"rail"}'), { filters: false, rail: true, last: 'rail' });
});
