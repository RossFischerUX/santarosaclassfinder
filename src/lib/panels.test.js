import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirmationPlace, defaultPanels, effectivePanels, parsePanels, setPanel } from './panels.js';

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

test('save confirmation: beside the tab when there is room, never over the results if avoidable', () => {
  const base = { tab: 32, gap: 16 };
  // Wide window, results centered with lots of room on the right.
  assert.deepEqual(confirmationPlace({ ...base, win: 1920, main: { left: 580, right: 1340 }, filters: null }),
    { side: 'right', inset: 48, width: 320, covers: false });
  // 1280 px, filters open: no room right of the results, so over the filter panel's bottom.
  assert.deepEqual(confirmationPlace({ ...base, win: 1280, main: { left: 412, right: 1172 }, filters: { left: 24, width: 280 } }),
    { side: 'left', inset: 24, width: 280, covers: false });
  // 1440 px, both collapsed: 340 px each side; fits right at 276 px.
  assert.deepEqual(confirmationPlace({ ...base, win: 1440, main: { left: 340, right: 1100 }, filters: null }),
    { side: 'right', inset: 48, width: 276, covers: false });
  // 1280 px, both collapsed: 260 px each side of the results; a narrow box (196 px) still fits beside the tab.
  assert.deepEqual(confirmationPlace({ ...base, win: 1280, main: { left: 260, right: 1020 }, filters: null }),
    { side: 'right', inset: 48, width: 196, covers: false });
  // 1024 px, both collapsed: nowhere free; beside the tab, over the results' edge.
  assert.equal(confirmationPlace({ ...base, win: 1024, main: { left: 132, right: 892 }, filters: null }).covers, true);
});
