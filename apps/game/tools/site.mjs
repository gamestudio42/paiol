// Turns the build (dist/) into the installable game (_site/, at the root): adds the manifest, the icons and
// the worker that keeps every file for playing without internet. Nothing is sent anywhere.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const game = resolve(import.meta.dirname, '..');
const root = resolve(game, '../..');
const out = join(root, '_site');

const HEAD = `<meta name="description" content="Monte uma propriedade no interior, peça por peça, até ela virar vila." />
    <meta name="theme-color" content="#c72d65" />
    <link rel="icon" type="image/png" sizes="96x96" href="icons/icon-96.png" />
    <link rel="manifest" href="manifest.webmanifest" />`;

/** Replaces one piece of text, or stops: a change that quietly does nothing would ship a broken game. */
function swap(text, from, to) {
  if (!text.includes(from)) throw new Error(`Not found: ${from}`);
  return text.replace(from, () => to);
}

rmSync(out, { recursive: true, force: true });
cpSync(join(game, 'dist'), out, { recursive: true });
cpSync(join(game, 'site'), out, { recursive: true });
for (const name of ['LICENSE', 'LICENSING.md', 'THIRD-PARTY.md']) if (existsSync(join(root, name))) cpSync(join(root, name), join(out, name));

const page = join(out, 'index.html');
writeFileSync(page, swap(readFileSync(page, 'utf8'), '<title>Paiol</title>', `<title>Paiol</title>\n    ${HEAD}`));

const paths = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(out, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .filter((path) => path !== 'sw.js' && !/(^LICENSE|\.md)$/.test(path))
  .sort((a, b) => statSync(join(out, a)).size - statSync(join(out, b)).size);
const files = Object.fromEntries(paths.map((path) => [path, createHash('sha256').update(readFileSync(join(out, path))).digest('hex').slice(0, 16)]));
const worker = join(out, 'sw.js');
writeFileSync(worker, swap(readFileSync(worker, 'utf8'), '__FILES__', JSON.stringify(files)));

const size = paths.reduce((sum, path) => sum + statSync(join(out, path)).size, 0);
console.log(`_site is ready: ${paths.length} files, ${(size / 1e6).toFixed(1)} MB`);
