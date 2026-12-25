import { join } from 'node:path';
import type { Plugin } from 'vite';
import { firstPages, pageFiles } from '../src/app/first-page.ts';

const root = join(import.meta.dirname, '..');

/**
 * Writes a few lines into the built `index.html` that fetch the files of the page being opened at once.
 * Without them the browser learns of these files only when the app itself has arrived and runs.
 */
export function preloadFirstPage(): Plugin {
  return {
    name: 'preload-first-page',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle, chunk: entry }) {
        if (!bundle || !entry) return;
        const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
        const withImports = (name: string, found = new Set<string>()): Set<string> => {
          if (name === entry.fileName || found.has(name)) return found;
          found.add(name);
          chunks.find((chunk) => chunk.fileName === name)?.imports.forEach((one) => withImports(one, found));
          return found;
        };
        const files = Object.fromEntries(Object.entries(pageFiles).map(([page, file]) => {
          const chunk = chunks.find(({ facadeModuleId }) => facadeModuleId === join(root, file));
          if (!chunk) throw new Error(`${file} has no file of its own in the build. Is it imported directly somewhere?`);
          return [page, [...withImports(chunk.fileName)]];
        }));
        const script = `(${((pages: Record<string, string>, files: Record<string, string[]>) => {
          for (const file of files[pages[location.pathname.split('/')[1] ?? ''] ?? ''] ?? []) {
            const link = document.createElement('link');
            link.rel = 'modulepreload';
            link.href = `/${file}`;
            document.head.append(link);
          }
        }).toString()})(${JSON.stringify(firstPages)},${JSON.stringify(files)})`;
        return [{ tag: 'script', children: script, injectTo: 'head' }];
      },
    },
  };
}
