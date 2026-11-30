import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const css = readFileSync(resolve(root, 'app/globals.css'), 'utf8');

// Every semantic colour name ShadCN components can use (bg-primary, ring-ring/50, ...).
// Longer names come first so "primary-foreground" is not read as "primary".
const SEMANTIC_COLOR =
  /\b(?:bg|text|border|ring|outline|fill|stroke|divide|placeholder)-(card-foreground|card|popover-foreground|popover|primary-foreground|primary|secondary-foreground|secondary|muted-foreground|muted|accent-foreground|accent|destructive|background|foreground|border|input|ring)(?![a-z-])/g;

function colourNamesUsedByUiComponents(): string[] {
  const dir = resolve(root, 'components/ui');
  const names = new Set<string>();
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.tsx')) continue;
    const source = readFileSync(resolve(dir, file), 'utf8');
    for (const match of source.matchAll(SEMANTIC_COLOR)) names.add(match[1]);
  }
  return [...names].sort();
}

describe('app/globals.css', () => {
  // Why this exists: Tailwind 4 puts its utility classes (p-4, mx-auto, ...) inside CSS layers.
  // A rule outside every layer always beats a layered rule, whatever its specificity. So a global
  // `* { margin: 0; padding: 0 }` silently turns every spacing class into a no-op. Tailwind already
  // resets margin and padding itself (in a layer), so no such rule is needed.
  it('has no unlayered rule that resets margin or padding on every element', () => {
    const unlayeredReset = /^\*\s*\{[^}]*\b(margin|padding)\s*:/m;
    expect(css).not.toMatch(unlayeredReset);
  });

  it('can read the colour names the ui components use (guards the test itself)', () => {
    expect(colourNamesUsedByUiComponents().length).toBeGreaterThan(10);
  });

  it('turns every colour name used by the ui components into a Tailwind colour', () => {
    const missing = colourNamesUsedByUiComponents().filter(
      (name) => !new RegExp(`--color-${name}:\\s*var\\(--${name}\\)`).test(css),
    );
    expect(missing).toEqual([]);
  });

  it('gives every one of those colours a real value', () => {
    const missing = colourNamesUsedByUiComponents().filter(
      (name) => !new RegExp(`(?:^|[\\s;{])--${name}:\\s*#[0-9a-f]{3,8}`, 'i').test(css),
    );
    expect(missing).toEqual([]);
  });

  it('loads the animation helper that the sheet and dialog rely on', () => {
    expect(css).toMatch(/@import\s+["']tw-animate-css["']/);
  });
});
