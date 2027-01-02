// TrimangeesOS Max 2.9.7 — Key-Max Security: folders that only open while your key drive is plugged in.
//
// How it works
//  • A key drive is any USB drive with a random 256-bit secret in TRIMANGEES-KEY/ (nothing else on it is touched).
//  • Each Key-Max folder has its own random master key. Its files are stored encrypted (AES-256-GCM) in
//    Users/<you>/.keymax/<id>/ — names and all. The master key is saved only "wrapped" (encrypted) by the key drive's
//    secret (plus your password, if you set one), and by a recovery code you write down.
//  • Unlocking decrypts the folder into memory (a RAM disk) at Users/<you>/Key-Max/<name>, so the readable files
//    never touch the stick. Changes are encrypted back every few seconds. Pull the key out and it locks at once.
//  • PC and VirtualBox editions only (it needs Linux RAM disks).
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), crypto = require('crypto'), os = require('os');

module.exports = function ({ json, dataRoot, resolve, routes }) {
  const linux = process.platform === 'linux', ISO = linux && fs.existsSync('/opt/trimangees');
  const V = global.__triV29 || {};
  // tests only: TRI_TEST_KEYDIR is a folder that stands in for a USB drive (plugged in while it exists)
  const TK = process.env.TRI_TEST && process.env.TRI_TEST_KEYDIR;
  const fakeG = TK && { usbDrives: async () => fs.existsSync(TK) ? [{ dev: '/dev/testkey', label: 'TESTKEY', model: 'Test', size: 8e9 }] : [], mountUsb: async () => ({ mnt: TK }), unmountUsb: async () => {}, log: () => {} };
  const TG = () => fakeG || global.__triGuard;
  const push = ev => { try { global.__triPush && global.__triPush(ev); } catch {} };
  const run = V.run || (() => Promise.resolve({ ok: false, out: '', err: '' }));
  const busy = ms => { try { global.__triOwnBusy && global.__triOwnBusy(ms); } catch {} };
  const KEYDIR = 'TRIMANGEES-KEY';
  const ALG = 'aes-256-gcm';
  const b64 = b => Buffer.from(b).toString('base64'), unb64 = s => Buffer.from(String(s || ''), 'base64');
  const users = () => { try { return fs.readdirSync(path.join(dataRoot(), 'Users'), { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.')).map(d => d.name); } catch { return []; } };
  const safeUser = u => String(u || '').replace(/[^\w .-]/g, '');
  const safeName = n => String(n || '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '').trim().slice(0, 60);
  const storeOf = (user, id) => path.join(dataRoot(), 'Users', user, '.keymax', id);
  const mountOf = (user, name) => path.join(dataRoot(), 'Users', user, 'Key-Max', name);

  // ---------------------------------------------------------------- never leave readable copies behind
  const inKM = p => /[\\/]Users[\\/][^\\/]+[\\/]Key-Max([\\/]|$)/.test(String(p));
  const keep = global.__triKeepVersion; if (keep) global.__triKeepVersion = async full => inKM(full) ? null : keep(full);
  global.__triKeyMaxPath = inKM;

  // ---------------------------------------------------------------- small crypto helpers
  function seal(key, data) { const iv = crypto.randomBytes(12); const c = crypto.createCipheriv(ALG, key, iv); const ct = Buffer.concat([c.update(data), c.final()]); return Buffer.concat([iv, ct, c.getAuthTag()]); }
  function open(key, buf) { const iv = buf.subarray(0, 12), tag = buf.subarray(buf.length - 16), ct = buf.subarray(12, buf.length - 16); const d = crypto.createDecipheriv(ALG, key, iv); d.setAuthTag(tag); return Buffer.concat([d.update(ct), d.final()]); }
  const wrapKeyFor = (secret, pwSalt, password) => { const parts = [secret]; if (pwSalt) parts.push(crypto.scryptSync(String(password || ''), unb64(pwSalt), 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 << 20 })); return crypto.createHash('sha256').update(Buffer.concat([Buffer.from('keymax-v1'), ...parts])).digest(); };
  const codeKey = (code, salt) => crypto.scryptSync(String(code).toUpperCase().replace(/[^A-Z2-9]/g, ''), unb64(salt), 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 << 20 });
  const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.randomBytes(25); let s = ''; for (let i = 0; i < 25; i++) s += A[b[i] % 32]; return s.match(/.{5}/g).join('-'); };
  async function encFile(key, src, dst) {   // streamed: [iv][ciphertext][tag]
    const iv = crypto.randomBytes(12); const c = crypto.createCipheriv(ALG, key, iv);
    await new Promise((ok, bad) => { const out = fs.createWriteStream(dst); out.write(iv); fs.createReadStream(src).on('error', bad).pipe(c).on('error', bad).pipe(out, { end: false });
      c.on('end', () => { out.end(c.getAuthTag()); }); out.on('finish', ok); out.on('error', bad); });
  }
  async function decFile(key, src, dst) {
    const st = await fsp.stat(src); if (st.size < 28) throw new Error('damaged file');
    const fd = await fsp.open(src, 'r'); const iv = Buffer.alloc(12), tag = Buffer.alloc(16);
    await fd.read(iv, 0, 12, 0); await fd.read(tag, 0, 16, st.size - 16); await fd.close();
    const d = crypto.createDecipheriv(ALG, key, iv); d.setAuthTag(tag);
    await new Promise((ok, bad) => { const out = fs.createWriteStream(dst, { mode: 0o600 }); fs.createReadStream(src, { start: 12, end: st.size - 17 }).on('error', bad).pipe(d).on('error', bad).pipe(out); out.on('finish', ok); out.on('error', bad); });
  }

  // ---------------------------------------------------------------- key drives
  // { keyId: { dev, label, secret } } for key drives plugged in right now
  let present = {}; const driveKeys = {};
  async function scanKeys() {
    const g = TG(); if (!g || !ISO) return present;
    const now = {}; const list = await g.usbDrives().catch(() => []);
    for (const d of list) {
      let keys = driveKeys[d.dev];
      if (!keys) {
        keys = [];
        try { const m = await g.mountUsb(d.dev, false); const dir = path.join(m.mnt, KEYDIR);
          if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/^keymax-[\w-]+\.key$/.test(f)) { try { const k = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (k.keyId && k.secret) keys.push({ keyId: k.keyId, secret: unb64(k.secret), name: k.name || '' }); } catch {} }
        } catch {} finally { await g.unmountUsb(d.dev).catch(() => {}); }
        driveKeys[d.dev] = keys;
      }
      for (const k of keys) now[k.keyId] = { dev: d.dev, label: d.label || d.model || 'USB drive', secret: k.secret, name: k.name };
    }
    for (const dev of Object.keys(driveKeys)) if (!list.some(d => d.dev === dev)) delete driveKeys[dev];
    const had = new Set(Object.keys(present)), has = new Set(Object.keys(now));
    const added = [...has].filter(k => !had.has(k)), removed = [...had].filter(k => !has.has(k));
    present = now;
    if (removed.length) for (const f of Object.values(unlocked)) if (!f.keyIds.some(k => has.has(k))) { await lock(f.id, 'key removed').catch(() => {}); }
    if (added.length) { const waiting = folders().filter(f => f.locked && f.keyIds.some(k => added.includes(k))); if (waiting.length) push({ type: 'keymax', state: 'key-in', label: now[added[0]].label, folders: waiting.map(f => ({ id: f.id, name: f.name, user: f.user, pw: f.pw })) }); }
    return present;
  }
  async function makeKey(dev, name) {
    const g = TG(); if (!g) throw new Error('Needs TriGuard parts');
    const d = (await g.usbDrives()).find(x => x.dev === dev); if (!d) throw new Error('That USB drive is not plugged in.');
    const keyId = crypto.randomBytes(6).toString('hex'); const secret = crypto.randomBytes(32);
    try { const m = await g.mountUsb(dev, true); const dir = path.join(m.mnt, KEYDIR); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `keymax-${keyId}.key`), JSON.stringify({ keyMax: 1, keyId, name: String(name || d.label || 'Key').slice(0, 40), made: new Date().toISOString(), secret: b64(secret) }));
      fs.writeFileSync(path.join(dir, 'READ ME.txt'), 'This USB drive is a TrimangeesOS Key-Max key.\r\nThe .key files in this folder unlock Key-Max folders. Do not delete or edit them, and keep this drive safe.\r\nIf you lose it, use the recovery code you wrote down when you made the folder.\r\n');
      await run('sync', [], { timeout: 60000 });
    } finally { await g.unmountUsb(dev).catch(() => {}); }
    delete driveKeys[dev]; await scanKeys(); return { keyId, label: d.label || d.model || 'USB drive' };
  }

  // ---------------------------------------------------------------- folders
  const headerOf = (user, id) => { try { return JSON.parse(fs.readFileSync(path.join(storeOf(user, id), 'header.json'), 'utf8')); } catch { return null; } };
  function folders() {
    const out = [];
    for (const u of users()) { const base = path.join(dataRoot(), 'Users', u, '.keymax'); let ids = []; try { ids = fs.readdirSync(base); } catch {}
      for (const id of ids) { const hd = headerOf(u, id); if (!hd) continue; const un = unlocked[id];
        out.push({ id, user: u, name: hd.name, created: hd.created, locked: !un, pw: !!hd.pwSalt, keyIds: hd.wraps.filter(w => w.type === 'drive').map(w => w.keyId), keyNames: hd.wraps.filter(w => w.type === 'drive').map(w => w.label), files: hd.files || 0, size: hd.size || 0, path: un ? '/Users/' + u + '/Key-Max/' + hd.name : null, keyIn: hd.wraps.some(w => w.type === 'drive' && present[w.keyId]) }); } }
    return out;
  }
  const unlocked = {};   // id → { id, user, name, key, mnt, idx, keyIds, timer }
  async function readIndex(f) { try { return JSON.parse(open(f.key, await fsp.readFile(path.join(storeOf(f.user, f.id), 'index.km'))).toString('utf8')); } catch (e) { if (e.code === 'ENOENT') return { files: {}, dirs: [] }; throw new Error('The folder index could not be read (wrong key?)'); } }
  async function writeIndex(f) {
    const p = path.join(storeOf(f.user, f.id), 'index.km'); const tmp = p + '.tmp';
    await fsp.writeFile(tmp, seal(f.key, Buffer.from(JSON.stringify(f.idx)))); await fsp.rename(tmp, p);
    const hd = headerOf(f.user, f.id); if (hd) { hd.files = Object.keys(f.idx.files).length; hd.size = Object.values(f.idx.files).reduce((a, x) => a + x.size, 0); fs.writeFileSync(path.join(storeOf(f.user, f.id), 'header.json'), JSON.stringify(hd, null, 1)); }
  }
  async function create({ user, name, keyId, password, fromPath }) {
    if (!ISO) throw new Error('Key-Max works on the PC and VirtualBox editions.');
    user = safeUser(user); name = safeName(name); if (!user || !name) throw new Error('Give the folder a name.');
    if (folders().some(f => f.user === user && f.name.toLowerCase() === name.toLowerCase())) throw new Error('You already have a Key-Max folder with that name.');
    const k = present[keyId]; if (!k) throw new Error('Plug in the key drive first.');
    let src = null; if (fromPath) { src = resolve(fromPath); if (!fs.existsSync(src) || !fs.statSync(src).isDirectory() || inKM(src)) throw new Error('Choose a normal folder.'); }
    const id = crypto.randomBytes(8).toString('hex'); const master = crypto.randomBytes(32);
    const pwSalt = password ? b64(crypto.randomBytes(16)) : null;
    const code = newCode(), codeSalt = b64(crypto.randomBytes(16));
    const hd = { keyMax: 1, id, name, user, created: Date.now(), pwSalt,
      wraps: [{ type: 'drive', keyId, label: k.label, data: b64(seal(wrapKeyFor(k.secret, pwSalt, password), master)) }, { type: 'recovery', salt: codeSalt, data: b64(seal(codeKey(code, codeSalt), master)) }], files: 0, size: 0 };
    const dir = storeOf(user, id); fs.mkdirSync(path.join(dir, 'blobs'), { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(dir, 'header.json'), JSON.stringify(hd, null, 1));
    const f = { id, user, name, key: master, idx: { files: {}, dirs: [] }, keyIds: [keyId] };
    if (src) {   // encrypt an existing folder, then remove the readable copy
      busy(600e3);
      const walk = async (d, rel) => { for (const e of await fsp.readdir(d, { withFileTypes: true })) { const full = path.join(d, e.name), r = rel ? rel + '/' + e.name : e.name;
        if (e.isDirectory()) { f.idx.dirs.push(r); await walk(full, r); } else if (e.isFile()) { const st = await fsp.stat(full); const blob = crypto.randomBytes(12).toString('hex'); await encFile(master, full, path.join(dir, 'blobs', blob)); f.idx.files[r] = { blob, size: st.size, mtime: st.mtimeMs }; } } };
      await walk(src, ''); await writeIndex(f);
      await fsp.rm(src, { recursive: true, force: true }); busy(5000);
    } else await writeIndex(f);
    TG() && TG().log({ kind: 'keymax', action: 'create', name, user });
    return { id, code };
  }
  async function unlock(id, password) {
    if (unlocked[id]) return { ok: true, path: '/Users/' + unlocked[id].user + '/Key-Max/' + unlocked[id].name };
    const f0 = folders().find(x => x.id === id); if (!f0) throw new Error('Not found');
    const hd = headerOf(f0.user, id); let master = null, used = [];
    for (const w of hd.wraps.filter(w => w.type === 'drive')) { const k = present[w.keyId]; if (!k) continue;
      try { master = open(wrapKeyFor(k.secret, hd.pwSalt, password), unb64(w.data)); used.push(w.keyId); break; } catch { if (hd.pwSalt) throw new Error('Wrong password.'); } }
    if (!master) throw new Error(hd.wraps.some(w => w.type === 'drive' && present[w.keyId]) ? 'That key does not open this folder.' : 'Plug in the key drive for this folder.');
    return mountAndDecrypt(f0, hd, master);
  }
  async function mountAndDecrypt(f0, hd, master) {
    const f = { id: f0.id, user: f0.user, name: hd.name, key: master, keyIds: hd.wraps.filter(w => w.type === 'drive').map(w => w.keyId) };
    f.idx = await readIndex(f);
    const mnt = mountOf(f.user, f.name); f.mnt = mnt;
    busy(120e3);
    fs.mkdirSync(mnt, { recursive: true });
    const need = Object.values(f.idx.files).reduce((a, x) => a + x.size, 0);
    const ram = Math.max(256 << 20, Math.min(os.totalmem() * 0.45, need * 2 + (512 << 20)));
    const r = await run('mount', ['-t', 'tmpfs', '-o', `size=${Math.round(ram / 1048576)}m,mode=0700,uid=1000,gid=1000,nosuid,nodev`, 'keymax-' + f.id, mnt], { timeout: 20000 });
    if (!r.ok) { try { fs.rmdirSync(mnt); } catch {} throw new Error('Could not make the memory space: ' + (r.err || '').slice(0, 120)); }
    try {
      for (const d of f.idx.dirs) fs.mkdirSync(path.join(mnt, d), { recursive: true });
      for (const [rel, x] of Object.entries(f.idx.files)) { const to = path.join(mnt, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); await decFile(master, path.join(storeOf(f.user, f.id), 'blobs', x.blob), to); await fsp.utimes(to, new Date(), new Date(x.mtime)); }
      await run('chown', ['-R', '1000:1000', mnt]);
    } catch (e) { await run('umount', ['-l', mnt]); try { fs.rmdirSync(mnt); } catch {} throw new Error('Could not open the folder: ' + e.message); }
    unlocked[f.id] = f; f.timer = setInterval(() => syncBack(f).catch(() => {}), 5000);
    TG() && TG().log({ kind: 'keymax', action: 'unlock', name: f.name, user: f.user });
    push({ type: 'keymax', state: 'unlocked', id: f.id, name: f.name });
    return { ok: true, path: '/Users/' + f.user + '/Key-Max/' + f.name };
  }
  // encrypt what changed in memory back to the stick
  async function syncBack(f) {
    if (f.syncing) return f.syncing;
    f.syncing = (async () => {
      const seen = new Set(), dirs = []; let changed = false; const blobs = path.join(storeOf(f.user, f.id), 'blobs');
      const walk = async (d, rel) => { let l; try { l = await fsp.readdir(d, { withFileTypes: true }); } catch { return; }
        for (const e of l) { const full = path.join(d, e.name), r = rel ? rel + '/' + e.name : e.name;
          if (e.isDirectory()) { dirs.push(r); await walk(full, r); continue; } if (!e.isFile()) continue;
          seen.add(r); let st; try { st = await fsp.stat(full); } catch { continue; } const old = f.idx.files[r];
          if (old && old.size === st.size && Math.abs(old.mtime - st.mtimeMs) < 1) continue;
          const blob = crypto.randomBytes(12).toString('hex'); await encFile(f.key, full, path.join(blobs, blob));
          if (old) await fsp.rm(path.join(blobs, old.blob), { force: true });
          f.idx.files[r] = { blob, size: st.size, mtime: st.mtimeMs }; changed = true; } };
      await walk(f.mnt, '');
      for (const r of Object.keys(f.idx.files)) if (!seen.has(r)) { await fsp.rm(path.join(blobs, f.idx.files[r].blob), { force: true }); delete f.idx.files[r]; changed = true; }
      if (dirs.join('\n') !== f.idx.dirs.join('\n')) { f.idx.dirs = dirs; changed = true; }
      if (changed) await writeIndex(f);
    })().finally(() => { f.syncing = null; });
    return f.syncing;
  }
  async function lock(id, why) {
    const f = unlocked[id]; if (!f) return { ok: true };
    clearInterval(f.timer); busy(30e3);
    try { await syncBack(f); } catch (e) { console.error('[keymax] sync', e.message); }
    let r = await run('umount', [f.mnt], { timeout: 20000 });
    if (!r.ok) { await run('fuser', ['-km', f.mnt], { timeout: 10000 }); r = await run('umount', ['-l', f.mnt], { timeout: 20000 }); }   // a program still had a file open
    try { fs.rmdirSync(f.mnt); } catch {} try { const km = path.dirname(f.mnt); if (!fs.readdirSync(km).length) fs.rmdirSync(km); } catch {}
    f.key.fill(0); delete unlocked[id];
    TG() && TG().log({ kind: 'keymax', action: 'lock', name: f.name, user: f.user, why: why || 'locked' });
    push({ type: 'keymax', state: 'locked', id, name: f.name, why: why || '' });
    return { ok: true };
  }
  async function addKey(id, keyId, password) {
    const f = unlocked[id]; if (!f) throw new Error('Unlock the folder first.'); const k = present[keyId]; if (!k) throw new Error('Plug in the new key drive.');
    const hd = headerOf(f.user, id); if (hd.wraps.some(w => w.keyId === keyId)) return { ok: true };
    if (hd.pwSalt) { let ok = false; for (const w of hd.wraps.filter(w => w.type === 'drive')) { const kk = present[w.keyId]; if (!kk) continue; try { open(wrapKeyFor(kk.secret, hd.pwSalt, password), unb64(w.data)); ok = true; break; } catch {} } if (!ok) throw new Error('Wrong password.'); }
    hd.wraps.push({ type: 'drive', keyId, label: k.label, data: b64(seal(wrapKeyFor(k.secret, hd.pwSalt, password), f.key)) });
    fs.writeFileSync(path.join(storeOf(f.user, id), 'header.json'), JSON.stringify(hd, null, 1)); f.keyIds.push(keyId); return { ok: true };
  }
  async function recover(id, code, newKeyId, password) {   // lost the key: the recovery code opens it and a new key drive takes over
    const f0 = folders().find(x => x.id === id); if (!f0) throw new Error('Not found'); const hd = headerOf(f0.user, id);
    const w = hd.wraps.find(w => w.type === 'recovery'); let master;
    try { master = open(codeKey(code, w.salt), unb64(w.data)); } catch { throw new Error('That recovery code is not right.'); }
    const k = present[newKeyId]; if (!k) throw new Error('Plug in the new key drive.');
    const pwSalt = password ? b64(crypto.randomBytes(16)) : null;
    hd.pwSalt = pwSalt; hd.wraps = hd.wraps.filter(x => x.type === 'recovery'); hd.wraps.unshift({ type: 'drive', keyId: newKeyId, label: k.label, data: b64(seal(wrapKeyFor(k.secret, pwSalt, password), master)) });
    fs.writeFileSync(path.join(storeOf(f0.user, id), 'header.json'), JSON.stringify(hd, null, 1));
    TG() && TG().log({ kind: 'keymax', action: 'recover', name: hd.name, user: f0.user });
    return mountAndDecrypt(f0, hd, master);
  }
  async function remove(id) {
    const f = unlocked[id]; if (!f) throw new Error('Unlock the folder first, to prove it is yours.');
    const { user, name } = f; await lock(id, 'deleted'); await fsp.rm(storeOf(user, id), { recursive: true, force: true });
    TG() && TG().log({ kind: 'keymax', action: 'delete', name, user }); return { ok: true };
  }

  // ---------------------------------------------------------------- start-up: tidy any memory space left by a crash, then watch for key drives
  if (ISO) {
    setTimeout(async () => {
      try { for (const l of fs.readFileSync('/proc/mounts', 'utf8').split('\n')) { const [src, mp] = l.split(' '); if (/^keymax-/.test(src || '')) { await run('umount', ['-l', mp]); try { fs.rmdirSync(mp); } catch {} } } } catch {}
      await scanKeys().catch(() => {});
      setInterval(() => { if (folders().length || Object.keys(unlocked).length) scanKeys().catch(() => {}); }, 2000);
    }, 8000);
    const bye = async () => { for (const id of Object.keys(unlocked)) await lock(id, 'shut down').catch(() => {}); };
    process.on('SIGTERM', () => { bye().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 8000); });
  }

  // ---------------------------------------------------------------- routes
  return {
    'GET /api/v297/keymax': async () => { if (!ISO) return { ok: true, supported: false, folders: [] };
      await scanKeys().catch(() => {});
      const g = TG(); const drives = g ? (await g.usbDrives().catch(() => [])).map(d => ({ dev: d.dev, label: d.label || d.model || 'USB drive', size: d.size, keys: (driveKeys[d.dev] || []).map(k => k.keyId) })) : [];
      return { ok: true, supported: true, folders: folders(), keys: Object.entries(present).map(([keyId, k]) => ({ keyId, label: k.label, dev: k.dev, name: k.name })), drives }; },
    'POST /api/v297/keymax': async req => {
      const b = await json(req);
      try {
        switch (b.action) {
          case 'makekey': return { ok: true, ...(await makeKey(b.dev, b.name)) };
          case 'create': return { ok: true, ...(await create(b)) };
          case 'unlock': return await unlock(b.id, b.password);
          case 'lock': return await lock(b.id, 'locked');
          case 'lockall': for (const id of Object.keys(unlocked)) await lock(id, 'locked'); return { ok: true };
          case 'addkey': return await addKey(b.id, b.keyId, b.password);
          case 'recover': return await recover(b.id, b.code, b.keyId, b.password);
          case 'delete': return await remove(b.id);
        }
        return { ok: false, error: 'Unknown' };
      } catch (e) { return { ok: false, error: e.message }; }
    }
  };
};
