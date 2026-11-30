import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The project root, without a trailing slash. Pages import with "@/lib/..." which means "<root>/lib/...".
const projectRoot = fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '');

export default defineConfig({
  resolve: { alias: { '@': projectRoot } },
  // The tsconfig says jsx: "preserve" (Next.js compiles JSX itself), so tests must be told how to compile it.
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    // Only our unit tests. The Playwright files in e2e/ and tests/example.spec.ts are left alone.
    include: ['tests/unit/**/*.test.{ts,tsx}'],
  },
});
