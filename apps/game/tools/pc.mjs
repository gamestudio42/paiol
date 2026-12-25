// Turns the build (dist/) into a folder that installs on Windows without internet (_pc/Paiol, at the root).
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const game = resolve(import.meta.dirname, '..');
const root = resolve(game, '../..');
const out = join(root, '_pc', 'Paiol');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(game, 'dist'), join(out, 'jogo'), { recursive: true });
cpSync(join(game, 'pc', 'paiol.ico'), join(out, 'jogo', 'paiol.ico'));

// Windows wants its own line ends, and PowerShell 5 needs the mark at the start to read accents.
const windows = (name, mark = '') => writeFileSync(join(out, name), mark + readFileSync(join(game, 'pc', name), 'utf8').replace(/\r?\n/g, '\r\n'));
windows('Instalar Paiol.cmd');
windows('install.ps1', '\uFEFF');
windows('LEIA-ME.txt', '\uFEFF');

// A page opened from a file may not fetch its neighbours. Sounds and data go in a script that answers in their place.
const dist = join(game, 'dist');
const sounds = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(mp3|ogg|opus|m4a|wav|json)$/.test(entry.name))
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
if (sounds.length) {
  const files = Object.fromEntries(sounds.map((path) => [path, readFileSync(join(dist, path)).toString('base64')]));
  const shim = `const kept = ${JSON.stringify(files)};
const plain = window.fetch.bind(window);
window.fetch = (what, how) => {
  const url = new URL(what instanceof Request ? what.url : what, document.baseURI).href.split(/[?#]/)[0];
  const path = Object.keys(kept).find((name) => url === new URL(name, document.baseURI).href);
  return path ? Promise.resolve(new Response(Uint8Array.from(atob(kept[path]), (c) => c.charCodeAt(0)))) : plain(what, how);
};`;
  writeFileSync(join(out, 'jogo', 'sounds.js'), `{\n${shim}\n}\n`);
}

const page = join(out, 'jogo', 'index.html');
const html = readFileSync(page, 'utf8');
if (!html.includes('<title>Paiol</title>')) throw new Error('The title of the page changed');
const head = `<title>Paiol</title><link rel="icon" href="paiol.ico" /><meta name="theme-color" content="#c72d65" />${sounds.length ? '<script src="sounds.js"></script>' : ''}`;
writeFileSync(page, html.replace('<title>Paiol</title>', head));
console.log(`_pc/Paiol is ready, with ${sounds.length} sounds`);
