// Test-only ESM resolve hook: lets `node --test` load the app's extensionless
// relative imports (`./engine`), the way Vite/esbuild resolve them at build time.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CANDIDATES = ['.ts', '.tsx', '/index.ts', '/index.tsx'];

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && !/\.[mc]?[jt]sx?$/.test(specifier) && context.parentURL) {
    const base = fileURLToPath(new URL(specifier, context.parentURL));
    for (const ext of CANDIDATES) {
      if (existsSync(base + ext)) return nextResolve(base + ext, context);
    }
  }
  return nextResolve(specifier, context);
}
