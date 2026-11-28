// Test-only ESM load hook: transpiles the app's .ts/.tsx with the project's own
// TypeScript (already a devDependency), so `node --test` can execute app modules
// unchanged. Node's built-in type stripping cannot handle TS parameter properties,
// which src/three/engine.ts uses.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const compilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  jsx: ts.JsxEmit.ReactJSX,
  isolatedModules: true,
  sourceMap: true,
  inlineSourceMap: true,
  inlineSources: true,
};

/** Repo `src/` directory, so only app sources are transpiled by this hook. */
const APP_SRC = fileURLToPath(new URL('../src/', import.meta.url));

export async function load(url, context, nextLoad) {
  if (!url.startsWith('file:')) return nextLoad(url, context);
  const path = fileURLToPath(url);
  if (!path.startsWith(APP_SRC)) return nextLoad(url, context);

  if (/\.tsx?$/.test(path)) {
    const source = await readFile(path, 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions,
      fileName: url,
      reportDiagnostics: false,
    });
    return { format: 'module', shortCircuit: true, source: outputText };
  }

  // CSS side-effect imports (`import './cursor.css'`) are a bundler concern only.
  if (path.endsWith('.css')) {
    return { format: 'module', shortCircuit: true, source: 'export {};' };
  }

  return nextLoad(url, context);
}
