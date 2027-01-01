// TrimangeesOS Max — boot loader
// 1. Finds where to keep your files: VirtualBox shared folder, a TRIMANGEES drive, any USB drive with a
//    TrimangeesOS-Max folder, the stick it started from, or this computer's own TrimangeesOS space
// 2. Picks the newest system: the one baked into the ISO, or a TriUpdate saved on the pendrive
// 3. Starts the server from that system
//
// Run on Windows for testing:   node system\server\boot.js --data E:\TrimangeesOS-Max
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BAKED_ROOT = path.resolve(__dirname, '..');           // folder with shell/ server/ version.json
const MOUNT_POINT = '/mnt/trimangees';
const DATA_FOLDER = 'TrimangeesOS-Max';
const LABEL = 'TRIMANGEES';

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : null;
}

function sh(cmd, args) {
  try { return execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); }
  catch (e) { return null; }
}

function isMounted(p) {
  try { return fs.readFileSync('/proc/mounts', 'utf8').split('\n').some(l => l.split(' ')[1] === p); }
  catch { return false; }
}

// the partitions of removable / USB drives (never the computer's internal drives)
function removableParts() {
  let j; try { j = JSON.parse(sh('lsblk', ['-J', '-o', 'NAME,PATH,RM,HOTPLUG,TRAN,FSTYPE,LABEL,MOUNTPOINT,TYPE']) || '{}'); } catch { return []; }
  const out = [];
  const walk = (n, removable) => { const r = removable || n.rm === true || n.rm === '1' || n.hotplug === true || n.hotplug === '1' || n.tran === 'usb';
    if (n.type === 'part' && r && /^(vfat|exfat|ntfs|ntfs3|ext4|ext3|btrfs)$/.test(n.fstype || '')) out.push(n);
    (n.children || []).forEach(c => walk(c, r)); };
  (j.blockdevices || []).forEach(d => walk(d, false));
  return out;
}
function findRemovableWithData() {
  const probe = '/run/tri-probe'; fs.mkdirSync(probe, { recursive: true });
  for (const p of removableParts()) {
    if (p.mountpoint) { if (fs.existsSync(path.join(p.mountpoint, DATA_FOLDER))) return p.path; continue; }
    if (sh('mount', ['-o', 'ro', p.path, probe]) === null) continue;
    const has = fs.existsSync(path.join(probe, DATA_FOLDER)); sh('umount', [probe]);
    if (has) return p.path;
  }
  return null;
}
function liveMediumDevice() {   // the stick TrimangeesOS booted from (Rufus), if Windows can write to it (FAT / exFAT / NTFS)
  try { const m = fs.readFileSync('/proc/mounts', 'utf8').split('\n').map(l => l.split(' ')).find(x => x[1] === '/run/live/medium');
    if (m && /^(vfat|exfat|ntfs|ntfs3|fuseblk)$/.test(m[2])) return m[0]; } catch {}
  return null;
}
function mountDev(dev) {
  const type = sh('blkid', ['-o', 'value', '-s', 'TYPE', dev]) || '';
  // already mounted (for example as the stick TrimangeesOS started from): make it writable and use it
  let real = dev; try { real = fs.realpathSync(dev); } catch {}
  const live = (fs.readFileSync('/proc/mounts', 'utf8').split('\n').map(l => l.split(' ')).find(m => { try { return fs.realpathSync(m[0]) === real; } catch { return m[0] === dev; } }) || [])[1];
  if (live) {
    sh('mount', ['-o', 'remount,rw', live]);
    // FAT keeps no owners: show the stick as the user's, so Windows apps (Wine) can save to it too
    if (sh('which', ['bindfs']) === null || sh('bindfs', ['--force-user=1000', '--force-group=1000', '--perms=u+rwX:g+rwX', live, MOUNT_POINT]) === null || !isMounted(MOUNT_POINT))
      sh('mount', ['--bind', live, MOUNT_POINT]);
    if (isMounted(MOUNT_POINT)) global.__triDriveSource = 'this USB stick ' + dev + ' (' + type + ')';
  } else {
    const opts = /fat|exfat|ntfs/.test(type) ? ['-o', 'uid=1000,gid=1000,umask=002'] : [];
    sh('mount', [...opts, dev, MOUNT_POINT]);
    if (isMounted(MOUNT_POINT)) global.__triDriveSource = 'USB drive ' + dev + ' (' + type + ')';
  }
}

// Returns { ok, root, source }
function findDrive() {
  const forced = arg('--data') || process.env.TRI_DATA;
  if (forced) {
    fs.mkdirSync(forced, { recursive: true });
    return { ok: true, root: path.resolve(forced), source: 'folder' };
  }
  if (process.platform !== 'linux') {
    return { ok: false, reason: 'Not on Linux and no --data folder given' };
  }
  fs.mkdirSync(MOUNT_POINT, { recursive: true });
  if (!isMounted(MOUNT_POINT)) {
    // A) VirtualBox shared folder named TRIMANGEES (the pendrive folder shared from Windows)
    sh('modprobe', ['vboxsf']);
    if (sh('mount', ['-t', 'vboxsf', '-o', 'uid=1000,gid=1000,dmode=0775,fmode=0664', LABEL, MOUNT_POINT]) !== null && isMounted(MOUNT_POINT)) {
      global.__triDriveSource = 'VirtualBox shared folder';
    } else {
      // B) a drive named TRIMANGEES; C) any removable drive that already has a TrimangeesOS-Max folder;
      // D) the stick TrimangeesOS started from, whatever its name. Internal drives (C:, D:) are never used.
      const dev = sh('blkid', ['-L', LABEL]) || findRemovableWithData() || liveMediumDevice();
      if (dev) mountDev(dev);
    }
    // E) nothing else: keep everything in this computer's own TrimangeesOS space (kept across restarts when the
    // stick has a persistent partition). Other devices are reached through Firebase, not through a shared drive.
    if (!isMounted(MOUNT_POINT)) {
      const local = '/var/lib/trimangees';
      fs.mkdirSync(path.join(local, DATA_FOLDER), { recursive: true });
      try { fs.chownSync(local, 1000, 1000); } catch {}
      return { ok: true, root: path.join(local, DATA_FOLDER), source: "this computer's own TrimangeesOS space" };
    }
  } else {
    global.__triDriveSource = global.__triDriveSource || 'already mounted';
  }
  const root = path.join(MOUNT_POINT, DATA_FOLDER);
  fs.mkdirSync(root, { recursive: true });
  return { ok: true, root, source: global.__triDriveSource };
}

function readVersion(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')); }
  catch { return null; }
}

function cmpVer(a, b) {
  const pa = String(a).split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0); }
  return 0;
}

function pickSystem(drive) {
  const baked = readVersion(BAKED_ROOT);
  if (drive.ok && !arg('--baked')) {
    const updRoot = path.join(drive.root, 'System');
    const upd = readVersion(updRoot);
    if (upd && fs.existsSync(path.join(updRoot, 'server', 'server.js')) && cmpVer(upd.version, baked.version) >= 0
        && path.resolve(updRoot) !== BAKED_ROOT) {
      return { root: updRoot, from: 'pendrive (TriUpdate)', version: upd.version };
    }
  }
  return { root: BAKED_ROOT, from: 'built-in', version: baked.version };
}

const drive = findDrive();
const sys = pickSystem(drive);
console.log('[TriBoot] drive:', drive.ok ? drive.root + ' via ' + drive.source : drive.reason);
console.log('[TriBoot] system:', sys.version, 'from', sys.from);

const opts = { drive, sys, bakedRoot: BAKED_ROOT, findDrive, port: parseInt(arg('--port') || '7777', 10) };
try {
  require(path.join(sys.root, 'server', 'server.js')).start(opts);
} catch (e) {
  console.error('[TriBoot] Updated system failed to start, falling back to built-in:', e);
  opts.sys = { root: BAKED_ROOT, from: 'built-in (safe mode)', version: readVersion(BAKED_ROOT).version, safeMode: true };
  require(path.join(BAKED_ROOT, 'server', 'server.js')).start(opts);
}
