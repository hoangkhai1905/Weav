// Run ai-service TypeScript sources under plain Node for experiment E1, using ai-service's own `typescript`.
// resolve: extensionless relative imports -> .ts or /index.ts. load: transpile .ts/.mts to ESM (type-only imports elided).
import { registerHooks, createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ts = createRequire(process.env.WEAV_TS_FROM)('typescript');

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (err) {
      if (!specifier.startsWith('.') || /\.[cm]?[jt]s$/.test(specifier)) throw err;
      for (const suffix of ['.ts', '/index.ts']) {
        try {
          return next(specifier + suffix, context);
        } catch {}
      }
      throw err;
    }
  },
  load(url, context, next) {
    if (!/\.m?ts$/.test(url) || !url.startsWith('file:')) return next(url, context);
    const source = readFileSync(fileURLToPath(url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      fileName: fileURLToPath(url),
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});
