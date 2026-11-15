import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'app/globals.css'), 'utf8');

describe('active booking banner styles in app/globals.css', () => {
  it('defines the banner background', () => {
    expect(css).toMatch(/--color-banner:\s*#161b22/i);
  });

  it('defines the pulse used by the dot in the last ten minutes', () => {
    expect(css).toMatch(/@keyframes\s+banner-pulse/);
  });
});
