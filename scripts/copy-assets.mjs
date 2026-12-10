// Copies static renderer assets (HTML/CSS) from src/ to dist/.
import { cpSync } from 'node:fs';

cpSync('src/renderer', 'dist/renderer', {
  recursive: true,
  filter: (src) => !src.endsWith('.ts'),
});
