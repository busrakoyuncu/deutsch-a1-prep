import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const root = join(import.meta.dirname, '..');
const audio = join(root, 'content/a1/audio');

/** Size of all recordings in megabytes, for the text next to "keep all recordings". */
export const recordingsSize = (): number =>
  Math.round(readdirSync(audio).filter((name) => name.endsWith('.mp3')).reduce((sum, name) => sum + statSync(join(audio, name)).size, 0) / 1_000_000);

/**
 * Writes `/sw.js` from `scripts/service-worker.js` with the list of the files of this build.
 * With it the built app starts without a network, see `src/providers/offline.ts`.
 */
export function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((name) => name !== 'index.html' && !name.endsWith('.map'));
      const fixed = readdirSync(join(root, 'public'));
      const recordings = built.filter((name) => name.endsWith('.mp3')).map((name) => `/${name}`).sort();
      // "/" is the page. It is listed by that name, because some hosts answer "/index.html" with a redirect.
      const shell = ['/', ...[...built.filter((name) => !name.endsWith('.mp3')), ...fixed].map((name) => `/${name}`).sort()];
      // Built files carry their content in their names. The page and the files from public/ do not, so their content counts too.
      const version = createHash('sha256').update(JSON.stringify(shell));
      for (const file of [join(root, 'index.html'), join(root, 'scripts/service-worker.js'), ...fixed.map((name) => join(root, 'public', name))]) version.update(readFileSync(file));
      const source = readFileSync(join(root, 'scripts/service-worker.js'), 'utf8')
        .replace('__VERSION__', version.digest('hex').slice(0, 12))
        .replace('__SHELL__', JSON.stringify(shell))
        .replace('__RECORDINGS__', JSON.stringify(recordings));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
