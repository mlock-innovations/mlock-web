import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'app/globals.css'), 'utf8');

describe('skeleton styles in app/globals.css', () => {
  it('defines the skeleton grey', () => {
    expect(css).toMatch(/--color-skeleton:\s*#e8edf3/i);
  });

  it('defines the pulse animation', () => {
    expect(css).toMatch(/@keyframes\s+skeleton-pulse/);
  });

  it('turns the pulse off for people who ask for reduced motion', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*\.skeleton-pulse[\s\S]*animation:\s*none/);
  });
});
