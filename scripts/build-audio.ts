/** Makes the recordings for the listening exercises. Only new and changed ones, see the README for the setup. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { exercise } from '../src/content/schema';
import { isListening, jobOf } from './audio-jobs';

const root = join(import.meta.dirname, '..');
const python = join(root, '.audio/venv/bin/python');
const target = join(root, 'content/a1/audio');
const indexPath = join(target, 'index.json');
if (!existsSync(python)) {
  console.error('The speech program is not installed in .audio/. The README explains how to set it up.');
  process.exit(1);
}

mkdirSync(target, { recursive: true });
const items = z.array(exercise).parse(JSON.parse(readFileSync(join(root, 'content/a1/listening.json'), 'utf8'))).filter(isListening);
const index: Record<string, string> = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : {};
const wanted = items.map(jobOf);
const open = wanted.filter(({ job, hash }) => index[job.id] !== hash || !existsSync(join(target, `${job.id}.mp3`)));

for (const file of readdirSync(target)) if (file.endsWith('.mp3') && !items.some(({ id }) => file === `${id}.mp3`)) rmSync(join(target, file));

if (open.length > 0) {
  const { status } = spawnSync(python, [join(root, 'scripts/build_audio.py'), join(root, '.audio/voices'), target], { input: JSON.stringify(open.map(({ job }) => job)), stdio: ['pipe', 'inherit', 'inherit'] });
  if (status !== 0) process.exit(status ?? 1);
}
writeFileSync(indexPath, `${JSON.stringify(Object.fromEntries(wanted.map(({ job, hash }) => [job.id, hash])), null, 2)}\n`);
console.log(`Audio OK: ${items.length} recordings, ${open.length} made new`);
