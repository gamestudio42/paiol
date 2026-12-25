// Desenha os moldes das aberturas (selo e letras) em branco no preto, com a letra do Paiol. Roda de novo so se o texto mudar.
// uso: CHROME=/caminho/do/chrome node ferramentas/moldes.mjs    (o texto da dedicatoria fica em abertura/dedicatoria.json)
import fs from 'fs'; import { pathToFileURL } from 'url';
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const P = new URL('../abertura/', import.meta.url), le = n => fs.readFileSync(new URL(n, P)), W = 1920, H = 1080, S = 1.2;
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] }), p = await b.newPage({ viewport: { width: W, height: H } });
const foto = (n, h) => p.setContent(`<style>@font-face{font-family:L;src:url(data:font/woff2;base64,${le('moldes/letra.woff2').toString('base64')})}*{margin:0}body{background:#000;color:#fff;font:800 100px L;width:${W}px;height:${H}px;position:relative;overflow:hidden}.t{position:absolute;white-space:nowrap}svg{position:absolute}</style>${h}`).then(() => p.evaluate(() => document.fonts.ready)).then(() => p.screenshot({ path: new URL(`moldes/${n}.png`, P).pathname }));
const selo = le('moldes/selo.svg').toString(), poe = (R, cy, some) => { const l = R * 64 / 30.45 * S; return selo.replace('<svg ', `<svg style="left:${W / 2 - l / 2}px;top:${cy * S - l / 2}px;width:${l}px;height:${l}px" `).replace(`id="${some}"`, 'display="none"'); };
for (const [n, some] of [['aro', 'rosto'], ['rosto', 'aro']]) { await foto(n, poe(274, 352, some)); await foto('sol-' + n, poe(262, 330, some)); }
const LINHAS = [['estudio', 'Game Studio 42', 800, 812, 112], ...JSON.parse(le('dedicatoria.json')).map((l, i) => [`linha${i}`, ...l])], mede = {};
for (const [n, txt, x, y, t] of LINHAS) {
  const span = [...txt].map(c => `<span>${c}</span>`).join(''); await foto(n, `<div class="t" id="t" style="left:${x * S}px;top:${y * S}px;font-size:${t * S}px;line-height:1;transform:translate(-50%,-50%)">${span}</div>`);
  mede[n] = await p.evaluate(() => [...document.querySelectorAll('#t span')].map(s => { const r = s.getBoundingClientRect(); return [s.textContent, r.left, r.right]; }));
}
fs.writeFileSync(new URL('moldes/letras.json', P), JSON.stringify(mede));
await p.setViewportSize({ width: 1100, height: 520 }); // o nome do jogo, letra por letra, no lugar em que esta no logotipo dos menus
for (let k = 0; k < 5; k++) await foto(`paiol${k}`, `<div style="font-size:340px;line-height:520px;width:1100px;text-align:center;white-space:nowrap">${[...'Paiol'].map((c, i) => `<span style="color:${i === k ? '#fff' : 'transparent'}">${c}</span>`).join('')}</div>`);
await b.close();
