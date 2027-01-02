// TrimangeesOS Max 3.0 — server side:
//  • a search index of the words inside your files, including Word, Excel, PowerPoint, OpenDocument and PDF
//    (so "search inside files" is instant and finds text in Office files too)
//  • copy / move one file at a time with "replace", "skip" or "keep both" (Files' progress window uses it)
//  • self-repair: checks the running system's files against the list made when the update was built
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), zlib = require('zlib'), crypto = require('crypto'), cp = require('child_process');

module.exports = function ({ json, dataRoot, resolve, routes }) {
  const V = global.__triV29 || {};
  const has = V.has || (c => { try { cp.execFileSync('which', [c], { stdio: 'ignore' }); return true; } catch { return false; } });
  const rel = full => '/' + path.relative(dataRoot(), full).split(path.sep).join('/');

  // ------------------------------------------------------------------ a tiny zip reader (Office files are zips)
  function unzip(buf, want) {
    const out = {}; let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return out;
    let p = buf.readUInt32LE(eocd + 16); const n = buf.readUInt16LE(eocd + 10);
    for (let k = 0; k < n && p + 46 <= buf.length; k++) {
      if (buf.readUInt32LE(p) !== 0x02014b50) break;
      const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
      const name = buf.toString('utf8', p + 46, p + 46 + nl); p += 46 + nl + el + cl;
      if (!want(name)) continue;
      const lnl = buf.readUInt16LE(lo + 26), lel = buf.readUInt16LE(lo + 28); const data = buf.subarray(lo + 30 + lnl + lel, lo + 30 + lnl + lel + csize);
      try { out[name] = method === 0 ? data : zlib.inflateRawSync(data); } catch {}
    }
    return out;
  }
  const xmlText = x => x.replace(/<\/(w:p|a:p|text:p|text:h|row)>/g, '\n').replace(/<(w:tab|w:br|a:br|text:tab|text:line-break)\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/[ \t]+/g, ' ');
  const TEXT = /\.(txt|md|markdown|rtf|html?|tridoc|trish|csv|tsv|json|js|ts|css|py|c|h|cpp|java|ino|xml|ya?ml|ini|log|bat|sh|vcf|ics|svg|url|tex|srt|lua|rb|go|rs|kt|swift|trislides)$/i;
  const OFFICE = /\.(docx|xlsx|pptx|odt|ods|odp)$/i;
  async function extract(full) {
    const name = path.basename(full);
    if (TEXT.test(name)) { let t = await fsp.readFile(full, 'utf8'); if (/\.(html?|tridoc|svg)$/i.test(name)) t = t.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' '); return t; }
    if (OFFICE.test(name)) {
      const z = unzip(await fsp.readFile(full), n => /^word\/(document|footnotes|endnotes)\.xml$|^xl\/sharedStrings\.xml$|^xl\/worksheets\/sheet\d+\.xml$|^ppt\/slides\/slide\d+\.xml$|^ppt\/notesSlides\/.*\.xml$|^content\.xml$/.test(n));
      return Object.keys(z).sort().map(k => /sheet\d+\.xml$/.test(k) ? [...z[k].toString('utf8').matchAll(/<c [^>]*?(?:t="(?:n|str)")?[^>]*><v>([^<]+)<\/v>/g)].map(m => m[1]).join(' ') : xmlText(z[k].toString('utf8'))).join('\n');
    }
    if (/\.pdf$/i.test(name) && has('pdftotext')) return await new Promise(res => cp.execFile('pdftotext', ['-q', '-l', '60', full, '-'], { timeout: 20000, maxBuffer: 8 << 20 }, (e, o) => res(e ? '' : String(o))));
    return null;
  }

  // ------------------------------------------------------------------ the index: path → { m: mtime, s: size, t: text }
  const SKIP = new Set(['System', 'System.old', 'RecycleBin', 'Backups', 'node_modules', 'TriGuard', 'Key-Max', '.keymax', '.tri', '.git']);
  let idx = new Map(), building = null, lastBuild = 0, dirtyWrites = 0;
  const idxFile = () => path.join(dataRoot() || '/tmp', '.tri-search-index.json');
  try { const j = JSON.parse(fs.readFileSync(idxFile(), 'utf8')); idx = new Map(Object.entries(j)); } catch {}
  async function walk(dir, fn, depth = 0) {
    if (depth > 10) return; let ents; try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) { if (e.name.startsWith('.') || SKIP.has(e.name)) continue; const full = path.join(dir, e.name); if (e.isDirectory()) await walk(full, fn, depth + 1); else if (e.isFile()) await fn(full); }
  }
  async function build() {
    if (building) return building;
    return building = (async () => {
      const root = dataRoot(); if (!root) return; const seen = new Set(); let changed = 0; let total = 0; for (const v of idx.values()) total += (v.t || '').length;
      await walk(path.join(root, 'Users'), async full => {
        const name = path.basename(full); if (!TEXT.test(name) && !OFFICE.test(name) && !/\.pdf$/i.test(name)) return;
        let st; try { st = await fsp.stat(full); } catch { return; } if (st.size > 40e6) return;
        const k = rel(full); seen.add(k); const old = idx.get(k); if (old && old.m === st.mtimeMs && old.s === st.size) return;
        let t = null; if (total < 80e6) { try { t = await extract(full); } catch {} } t = (t || '').slice(0, 100000); total += t.length; idx.set(k, { m: st.mtimeMs, s: st.size, t }); changed++;   // each file keeps up to 100k characters; the whole index stays under about 80 MB
        if (changed % 50 === 0) await new Promise(r => setImmediate(r));
      });
      for (const k of [...idx.keys()]) if (!seen.has(k)) { idx.delete(k); changed++; }
      if (changed) { try { await fsp.writeFile(idxFile(), JSON.stringify(Object.fromEntries(idx))); } catch {} }
      lastBuild = Date.now();
    })().finally(() => { building = null; });
  }
  setTimeout(() => build().catch(() => {}), 20000); setInterval(() => build().catch(() => {}), 10 * 60e3);
  // any write through the OS marks the index as needing a refresh
  for (const k of ['POST /api/fs/write', 'POST /api/fs/move', 'POST /api/fs/rename', 'POST /api/fs/delete', 'POST /api/fs/trash', 'POST /api/fs/copy']) { const f = routes[k]; if (f) routes[k] = async (...a) => { dirtyWrites++; return f(...a); }; }

  async function search(base, q, limit = 80) {
    if (dirtyWrites || Date.now() - lastBuild > 60e3) { dirtyWrites = 0; await Promise.race([build(), new Promise(r => setTimeout(r, 2500))]); }
    const b0 = rel(base).replace(/\/$/, ''); const prefix = b0 ? b0 + '/' : '/'; const ql = q.toLowerCase(); const words = ql.split(/\s+/).filter(Boolean); const out = [];
    for (const [k, v] of idx) {
      if (!k.startsWith(prefix)) continue; if (!v.t) continue;
      const low = v.t.toLowerCase(); if (!words.every(w => low.includes(w))) continue;
      const i = low.indexOf(words[0]); const snip = v.t.slice(Math.max(0, i - 50), i + 90).replace(/\s+/g, ' ').trim();
      out.push({ name: path.basename(k), path: k, dir: false, line: snip, score: low.split(ql).length - 1 + (path.basename(k).toLowerCase().includes(ql) ? 5 : 0) });
      if (out.length >= 400) break;
    }
    return out.sort((a, b) => b.score - a.score).slice(0, limit).map(({ score, ...x }) => x);
  }

  // ------------------------------------------------------------------ one-file copy / move with a choice when the name is taken
  async function uniq(p) { if (!fs.existsSync(p)) return p; const ext = path.extname(p), base = p.slice(0, p.length - ext.length); for (let i = 2; ; i++) { const q = `${base} (${i})${ext}`; if (!fs.existsSync(q)) return q; } }
  async function transfer(b) {
    const src = resolve(b.from), dir = resolve(b.toDir); if (!fs.existsSync(src)) return { ok: false, error: 'It is not there any more' };
    if (path.resolve(dir).startsWith(path.resolve(src) + path.sep) || path.resolve(dir) === path.resolve(src)) return { ok: false, error: 'A folder can\'t go inside itself' };
    let dst = path.join(dir, b.name || path.basename(src));
    const exists = fs.existsSync(dst);
    if (exists && path.resolve(dst) === path.resolve(src)) { if (b.move) return { ok: true, skipped: true }; dst = await uniq(dst); }
    else if (exists) { if (!b.on) return { ok: false, conflict: true, name: path.basename(dst) }; if (b.on === 'skip') return { ok: true, skipped: true }; if (b.on === 'keep') dst = await uniq(dst); if (b.on === 'replace') { if (global.__triKeepVersion) { try { await global.__triKeepVersion(dst); } catch {} } await fsp.rm(dst, { recursive: true, force: true }); } }
    await fsp.mkdir(path.dirname(dst), { recursive: true });
    if (b.move) { try { await fsp.rename(src, dst); } catch (e) { if (e.code !== 'EXDEV') throw e; await fsp.cp(src, dst, { recursive: true }); await fsp.rm(src, { recursive: true, force: true }); } }
    else await fsp.cp(src, dst, { recursive: true, errorOnExist: false, force: true });
    dirtyWrites++; return { ok: true, path: rel(dst) };
  }

  // ------------------------------------------------------------------ self-repair: compare the system with its file list
  function sysDir() { try { return path.resolve(__dirname, '..'); } catch { return null; } }
  async function checkSystem() {
    const root = sysDir(); const listF = path.join(root, 'files.sha256'); if (!fs.existsSync(listF)) return { ok: true, checked: 0, bad: [], note: 'No file list in this build' };
    const bad = []; let n = 0;
    for (const line of (await fsp.readFile(listF, 'utf8')).split('\n')) { const m = /^([0-9a-f]{64})  (.+)$/.exec(line.trim()); if (!m) continue; n++;
      const f = path.join(root, m[2]); let h = null; try { h = crypto.createHash('sha256').update(await fsp.readFile(f)).digest('hex'); } catch {} if (h !== m[1]) bad.push(m[2]); }
    return { ok: true, checked: n, bad };
  }
  async function repair() {
    // copy damaged files back from the built-in system (the ISO / exe copy), when it is the same version
    const r = await checkSystem(); if (!r.bad.length) return { ok: true, fixed: 0 };
    const cands = ['/opt/trimangees/system', path.join(process.env.TRI_BUILTIN || '', 'system')].filter(p => p && fs.existsSync(path.join(p, 'version.json')));
    const mine = JSON.parse(fs.readFileSync(path.join(sysDir(), 'version.json'), 'utf8')).version; let fixed = 0; const left = [];
    for (const c of cands) { let v; try { v = JSON.parse(fs.readFileSync(path.join(c, 'version.json'), 'utf8')).version; } catch { continue; } if (v !== mine || path.resolve(c) === path.resolve(sysDir())) continue;
      for (const f of r.bad) { try { await fsp.copyFile(path.join(c, f), path.join(sysDir(), f)); fixed++; } catch { left.push(f); } } return { ok: true, fixed, left }; }
    return { ok: true, fixed: 0, left: r.bad, note: 'Reinstall the .triupdate for ' + mine + ' (TriUpdate → Install from a .triupdate file) to put back the damaged files.' };
  }

  return {
    'GET /api/fs/grep': async (req, u) => search(resolve(u.searchParams.get('path') || '/'), (u.searchParams.get('q') || '').trim()),
    'GET /api/v300/search': async (req, u) => { const q = (u.searchParams.get('q') || '').trim(); if (!q) return { ok: true, results: [] }; return { ok: true, results: await search(resolve(u.searchParams.get('path') || '/Users'), q, +u.searchParams.get('limit') || 30), indexed: idx.size } },
    'POST /api/v300/index': async () => { await build(); return { ok: true, files: idx.size }; },
    'POST /api/v300/transfer': async req => { try { return await transfer(await json(req)); } catch (e) { return { ok: false, error: e.message }; } },
    'GET /api/v300/syscheck': async () => checkSystem(),
    'POST /api/v300/repair': async () => repair()
  };
};
