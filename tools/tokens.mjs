// Builds CSS custom properties from design/tokens.json, the only source for colors, type, spacing
// and radius. Values are copied verbatim: never edit the generated file or adjust values here.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function tokensToCss(tokens, theme = 'light') {
  const lines = [];
  for (const t of tokens.color.tokens) lines.push(`--color-${t.name}: ${t.value[theme]};`);
  for (const [name, stack] of Object.entries(tokens.type.families)) lines.push(`--font-${name}: ${stack};`);
  for (const group of tokens.type.groups) {
    for (const s of group.styles) {
      lines.push(`--text-${s.name}-family: var(--font-${group.family});`);
      lines.push(`--text-${s.name}-size: ${s.fontSize};`);
      lines.push(`--text-${s.name}-line: ${s.lineHeight};`);
      lines.push(`--text-${s.name}-weight: ${s.fontWeight};`);
    }
  }
  for (const t of tokens.spacing.tokens) lines.push(`--${t.name}: ${t.value};`);
  for (const t of tokens.radius.tokens) lines.push(`--${t.name}: ${t.value};`);
  return [
    '/* Generated from design/tokens.json by tools/tokens.mjs. Do not edit. */',
    ':root {',
    ...lines.map((l) => `  ${l}`),
    '}',
    '',
  ].join('\n');
}

export function writeTokensCss(srcPath, outPath) {
  const tokens = JSON.parse(readFileSync(srcPath, 'utf8'));
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, tokensToCss(tokens));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeTokensCss('design/tokens.json', 'src/styles/tokens.css');
  console.log('Wrote src/styles/tokens.css');
}
