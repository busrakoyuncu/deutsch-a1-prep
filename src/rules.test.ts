import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from './i18n/en.json';

/**
 * House rules that a type check cannot see. Each one was broken at least once before it was written down here.
 */
const root = join(import.meta.dirname, '.');

function filesIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

const sources = filesIn(root)
  .filter((path) => /\.(ts|tsx|css)$/.test(path) && !/\.test\.ts$/.test(path))
  .map((path) => ({ path: relative(root, path), text: readFileSync(path, 'utf8') }));
const code = sources.filter(({ path }) => !path.endsWith('.css'));

describe('interface texts', () => {
  const keysOf = (value: unknown, prefix = ''): string[] =>
    typeof value === 'object' && value !== null
      ? Object.entries(value).flatMap(([key, inner]) => keysOf(inner, prefix ? `${prefix}.${key}` : key))
      : [prefix.replace(/_(one|other)$/, '')];
  const keys = [...new Set(keysOf(en))];
  const all = code.map(({ text }) => text).join('\n');
  /** Keys that are put together while the app runs, such as `parts.${part}.name`: what stands before and after the changing piece. */
  const patterns = [...all.matchAll(/`([\w.-]+)\.\$\{[^`]*?\}((?:\.[\w-]+)*)`/g)].map(([, start = '', end = '']) => ({ start: `${start}.`, end }));

  it('has no text that nothing shows', () => {
    const quoted = new Set([...all.matchAll(/['"`]([\w-]+(?:\.[\w-]+)*)['"`]/g)].map(([, key]) => key));
    const unused = keys.filter((key) => !quoted.has(key) && !patterns.some(({ start, end }) => key.startsWith(start) && key.endsWith(end) && key.length > start.length + end.length));
    expect(unused).toEqual([]);
  });
});

describe('German text', () => {
  it('is never shown in another case than it was written in', () => {
    const changed = sources.filter(({ text }) => /\b(uppercase|lowercase|capitalize|small-caps)\b|text-transform|font-variant-caps/.test(text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')));
    expect(changed.map(({ path }) => path)).toEqual([]);
  });
});

describe('folders', () => {
  /** What a folder may not import from, so that the logic stays free of the screen and the shared parts free of single screens. */
  const forbidden: Record<string, string[]> = {
    core: ['app', 'db', 'features', 'i18n', 'providers', 'ui'],
    content: ['app', 'features', 'ui'],
    db: ['app', 'features', 'ui'],
    providers: ['app', 'features', 'ui'],
    ui: ['app', 'features'],
    features: ['app'],
  };

  it('only import from the folders below them', () => {
    const broken = code.flatMap(({ path, text }) => {
      const [folder = ''] = path.split('/');
      const banned = forbidden[folder] ?? [];
      return [...text.matchAll(/from '@\/([\w-]+)\//g)].filter(([, target = '']) => banned.includes(target)).map(([, target]) => `${path} imports from ${target}`);
    });
    expect(broken).toEqual([]);
  });

  it('keep the logic free of React', () => {
    const withReact = code.filter(({ path, text }) => path.startsWith('core/') && /from 'react/.test(text));
    expect(withReact.map(({ path }) => path)).toEqual([]);
  });
});
