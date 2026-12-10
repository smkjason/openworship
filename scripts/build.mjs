// Production build: renderer pages, then main + preload, into dist/.
import { rm } from 'node:fs/promises';
import { build } from 'vite';
import { buildElectron } from './electron-build.mjs';

await rm('dist', { recursive: true, force: true });
await build();
await buildElectron();
