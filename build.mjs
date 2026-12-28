// Builds one self-contained file: dist/index.html. Run with: npm run build
import { build } from 'esbuild';
import { compile } from 'tailwindcss';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const files = readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(`src/${f}`, 'utf8'));
const words = [...new Set(files.join('\n').split(/[\s"'`{}<>]+/).filter(Boolean))];
const css = await compile(readFileSync('src/index.css', 'utf8'), { base: process.cwd(), loadStylesheet: async (id, base) => { const path = req.resolve(id); return { path, base, content: readFileSync(path, 'utf8') }; } });
const js = await build({ entryPoints: ['src/main.tsx'], bundle: true, minify: true, write: false, jsx: 'automatic', target: 'es2021', charset: 'utf8', define: { 'process.env.NODE_ENV': '"production"' } });
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jamanat-Saathi prototype</title>
<meta name="claude:search" content="Jamanat-Saathi, an interactive competition prototype for Section 479 BNSS undertrial eligibility. Users check simulated prison records, run a fixed-rules calculation, draft an application, record a lawyer's approval, track cases and view a district audit. Navy, teal and ivory case-management dashboard with fictional data a tutorial video and a guided demo.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&family=Source+Serif+4:wght@400;600&display=swap">
<style>${css.build(words)}</style></head><body><div id="root"><p style="padding:24px">Loading Jamanat-Saathi…</p></div>
<script>${js.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
mkdirSync('dist', { recursive: true }); writeFileSync('dist/index.html', html);
if (existsSync('film/tutorial.mp4')) copyFileSync('film/tutorial.mp4', 'dist/tutorial.mp4');
console.log(`dist/index.html, ${(html.length / 1024).toFixed(0)} KB`);
