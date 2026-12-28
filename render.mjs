// node film/render.mjs still <t> ...   or   node film/render.mjs part <i> <n>
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { readFileSync, renameSync, writeFileSync } from 'node:fs'; import { once } from 'node:events';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright'); const FPS = 30, [mode, ...a] = process.argv.slice(2);
const tut = JSON.parse(readFileSync('src/tutorial.json')), rects = JSON.parse(readFileSync('film/rects.json'));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await p.goto(`file://${process.cwd()}/film/film.html`); await p.evaluate(([l, r]) => setup(l, r), [tut, rects]); await p.evaluate(() => document.fonts.ready);
const snap = () => p.screenshot({ type: 'jpeg', quality: 92 });
if (mode === 'still') for (const t of a) { await p.evaluate((x) => draw(x), +t); writeFileSync(`/tmp/f-${t}.jpg`, await snap()); }
else {
  const N = Math.round(tut.total * FPS), [i, n] = a.map(Number), from = Math.floor((N * i) / n), to = Math.floor((N * (i + 1)) / n), out = `film/part${i}`;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-g', '60', '-threads', '1', `${out}.tmp.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  let buf, drawn = 0; for (let f = from; f < to; f++) { if (await p.evaluate((x) => draw(x), f / FPS) || !buf) { buf = await snap(); drawn++; } if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain'); if ((f - from) % 300 === 0) console.log(i, f - from, '/', to - from, 'drawn', drawn); }
  ff.stdin.end(); const [code] = await once(ff, 'close'); if (code) process.exit(1); renameSync(`${out}.tmp.mp4`, `${out}.mp4`);
}
await b.close();
