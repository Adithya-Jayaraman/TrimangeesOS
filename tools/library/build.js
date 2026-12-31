// Builds the TrimangeesStore library: one standalone HTML file per app + index.json
// Usage: node tools/library/build.js  (writes to system/shell/library)
const fs = require('fs'), path = require('path');
const here = __dirname, out = path.join(here, '..', '..', 'system', 'shell', 'library');
const games = require('./apps-games.js');
const apps = [...require('./apps-calc.js'), ...require('./apps-learn.js'), ...require('./apps-sims.js'), ...games];
const kitJS = fs.readFileSync(path.join(here, 'kit.js'), 'utf8'), kitCSS = fs.readFileSync(path.join(here, 'kit.css'), 'utf8');
const VERSION = '1.2';
const ser = v => typeof v === 'function' ? '(' + v.toString() + ')' : Array.isArray(v) ? '[' + v.map(ser).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ':' + ser(x)).join(',') + '}' : JSON.stringify(v);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const icon = a => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a.c1}"/><stop offset="1" stop-color="${a.c2}"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="15" fill="url(#g)"/><text x="32" y="44" font-size="34" text-anchor="middle" font-family="Segoe UI Emoji,Noto Color Emoji,Apple Color Emoji,sans-serif">${a.icon}</text></svg>`);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const ids = new Set(); const index = [];
for (const a of apps) {
  if (ids.has(a.id)) throw new Error('Duplicate id ' + a.id); ids.add(a.id);
  const meta = { id: a.id, name: a.name, icon: a.icon, desc: a.desc, c1: a.c1, c2: a.c2, kind: a.kind };
  const runner = a.kind === 'custom' ? ser(a.run) : `(root, K, app) => { K.top(app, root); K.${a.kind}(root, app); }`;
  const extra = (a.kind === 'custom' && a.run.toString().includes('WORDS')) ? `const WORDS = ${JSON.stringify(games.WORDS)};\n` : '';
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(a.name)}</title>
<link rel="icon" href="${icon(a)}">
<meta name="trimangees-app" content="${a.id}" data-version="${VERSION}" data-category="${esc(a.cat)}">
<style>${kitCSS}:root{--c1:${a.c1};--c2:${a.c2}}</style>
<script src="/sdk/tri.js"></script>
</head><body><div id="app"></div>
<script>
// ${a.name} — part of the TrimangeesStore library for TrimangeesOS Max. Works on its own too.
${kitJS}
${extra}const APP = ${ser({ ...meta, spec: a.spec })};
(${runner})(document.getElementById('app'), K, APP);
</script></body></html>
`;
  fs.writeFileSync(path.join(out, a.id + '.html'), html);
  index.push({ id: a.id, name: a.name, icon: a.icon, iconData: icon(a), cat: a.cat, desc: a.desc, kind: a.kind, version: VERSION, size: Buffer.byteLength(html) });
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ version: VERSION, apps: index }, null, 1));
const cats = {}; index.forEach(a => cats[a.cat] = (cats[a.cat] || 0) + 1);
console.log(`Built ${index.length} apps into ${out}`); console.log(cats);
