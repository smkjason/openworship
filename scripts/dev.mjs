// Development: serve the renderer with Vite (hot reload), build main +
// preload, then launch Electron pointed at the dev server. Restart this
// script after changing files in src/main.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { buildElectron } from './electron-build.mjs';

const electronCli = createRequire(import.meta.url).resolve('electron/cli.js');

const server = await createServer();
await server.listen();
await buildElectron();

const child = spawn(process.execPath, [electronCli, '.', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: server.resolvedUrls?.local[0] ?? '' },
});

await once(child, 'close');
await server.close();
process.exit(child.exitCode ?? 0);
