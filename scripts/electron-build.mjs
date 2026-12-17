// Builds the Electron main process and preload script with Vite.
// Each entry is bundled into a single CommonJS file: sandboxed preloads
// Cannot require local modules, so shared code must be inlined.
import { cp } from 'node:fs/promises';
import { builtinModules } from 'node:module';
import path from 'node:path';
import { build } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
const external = ['electron', ...builtinModules, ...builtinModules.map((m) => `node:${m}`)];

/** @param {'main' | 'preload'} name */
async function buildEntry(name) {
  await build({
    configFile: false,
    root,
    logLevel: 'warn',
    build: {
      outDir: 'dist/main',
      emptyOutDir: false,
      target: 'node22',
      minify: false,
      sourcemap: true,
      lib: {
        entry: path.resolve(root, `src/main/${name}.ts`),
        formats: ['cjs'],
        fileName: () => `${name}.js`,
      },
      rolldownOptions: { external },
    },
  });
}

export async function buildElectron() {
  await buildEntry('main');
  await buildEntry('preload');
  // Bundled data such as the Bible text, read by the main process at runtime.
  await cp(path.resolve(root, 'data'), path.resolve(root, 'dist/data'), { recursive: true });
}
