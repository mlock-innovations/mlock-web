import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('dialog wiring', () => {
  it('mounts the dialog provider for the whole app', () => {
    const source = read('lib/providers.tsx');
    expect(source).toMatch(/import\s+\{\s*AppDialogProvider\s*\}\s+from\s+'@\/components\/dialogs\/AppDialog'/);
    expect(source).toMatch(/<AppDialogProvider>/);
  });

  it('asks for logout confirmation with the app dialog, not the browser box', () => {
    const source = read('app/(app)/profile/page.tsx');
    expect(source).not.toMatch(/window\.confirm/);
    expect(source).toMatch(/useAppDialog\(\)/);
    expect(source).toMatch(/t\('profile\.logout\.confirm'\)/);
  });
});
