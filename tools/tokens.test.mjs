import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tokensToCss } from './tokens.mjs';

const tokens = JSON.parse(readFileSync(new URL('../design/tokens.json', import.meta.url)));
const css = tokensToCss(tokens);

test('every token in design/tokens.json becomes a custom property with its exact value', () => {
  for (const c of tokens.color.tokens) assert.ok(css.includes(`--color-${c.name}: ${c.value.light};`), c.name);
  for (const s of tokens.spacing.tokens) assert.ok(css.includes(`--${s.name}: ${s.value};`), s.name);
  for (const r of tokens.radius.tokens) assert.ok(css.includes(`--${r.name}: ${r.value};`), r.name);
  for (const g of tokens.type.groups) {
    for (const s of g.styles) {
      assert.ok(css.includes(`--text-${s.name}-size: ${s.fontSize};`), s.name);
      assert.ok(css.includes(`--text-${s.name}-line: ${s.lineHeight};`), s.name);
      assert.ok(css.includes(`--text-${s.name}-weight: ${s.fontWeight};`), s.name);
    }
  }
});

test('no color appears in the generated CSS that is not in tokens.json', () => {
  const allowed = new Set(tokens.color.tokens.map((c) => c.value.light.toUpperCase()));
  for (const hex of css.match(/#[0-9a-f]{3,8}\b/gi) ?? []) assert.ok(allowed.has(hex.toUpperCase()), hex);
});
