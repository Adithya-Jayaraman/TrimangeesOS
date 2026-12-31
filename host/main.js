// TrimangeesOS Max — Electron host
// Shows the desktop full-screen, gives TriBrowse a real browser engine (<webview>),
// saves downloads to the pendrive and lets Snip capture the screen.
'use strict';
const { app, BrowserWindow, Menu, session, webContents, screen } = require('electron');
const http = require('http');
const path = require('path');
const fs = require('fs');

const SHELL = 'http://127.0.0.1:7777/';
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('enable-features', 'OverlayScrollbar');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win;

function getJSON(url) {
  return new Promise(res => http.get(url, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch { res(null); } }); }).on('error', () => res(null)));
}

function createWindow() {
  // there is no window manager on the ISO, so size the window to the whole screen ourselves
  const b = screen.getPrimaryDisplay().bounds;
  win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    fullscreen: true, kiosk: true, frame: false, backgroundColor: '#05070d', show: false,
    webPreferences: { webviewTag: true, contextIsolation: true, sandbox: false, spellcheck: true }
  });
  Menu.setApplicationMenu(null);
  const fit = () => { const d = screen.getPrimaryDisplay().bounds; win.setBounds({ x: d.x, y: d.y, width: d.width, height: d.height }); };
  screen.on('display-metrics-changed', fit); screen.on('display-added', fit); screen.on('display-removed', fit);
  setTimeout(fit, 1500);
  win.once('ready-to-show', () => win.show());
  const load = () => win.loadURL(SHELL).catch(() => setTimeout(load, 800));
  win.webContents.on('did-fail-load', () => setTimeout(load, 800));
  load();

  // Keys the desktop can't catch by itself
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F12') win.webContents.toggleDevTools();
    if (input.control && input.shift && input.key.toLowerCase() === 'r') win.webContents.reloadIgnoringCache();
  });
  win.webContents.on('render-process-gone', () => setTimeout(load, 500));
}

// TriBrowse tabs: links that open a new window become a new tab
app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => {
      win && win.webContents.executeJavaScript(`window.__triNewTab && window.__triNewTab(${JSON.stringify(url)})`).catch(() => {});
      return { action: 'deny' };
    });
  } else {
    contents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith(SHELL) || url.startsWith('blob:')) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true } };
      win && win.webContents.executeJavaScript(`window.__triNewTab && window.__triNewTab(${JSON.stringify(url)})`).catch(() => {});
      return { action: 'deny' };
    });
  }
});

// Downloads go straight to the signed-in user's Downloads folder on the pendrive
function handleDownloads(ses) {
  ses.on('will-download', async (_e, item) => {
    const info = await getJSON(SHELL + 'api/downloads-dir');
    const dir = (info && info.dir) || app.getPath('downloads');
    let target = path.join(dir, item.getFilename());
    for (let i = 2; fs.existsSync(target); i++) { const p = path.parse(item.getFilename()); target = path.join(dir, `${p.name} (${i})${p.ext}`); }
    item.setSavePath(target);
    item.once('done', (_ev, state) => {
      if (state === 'completed' && win) win.webContents.executeJavaScript(`window.__triDownloaded && window.__triDownloaded(${JSON.stringify(path.basename(target))})`).catch(() => {});
    });
  });
}

// Snip: http://127.0.0.1:7778/snip returns a PNG of the whole screen
function snipServer() {
  http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', SHELL.slice(0, -1));
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'POST' }); return res.end(); }
    if (req.url !== '/snip' || !win) { res.writeHead(404); return res.end(); }
    try { const img = await win.webContents.capturePage(); const png = img.toPNG(); res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length }); res.end(png); }
    catch (e) { res.writeHead(500); res.end(String(e)); }
  }).listen(7778, '127.0.0.1');
}

app.whenReady().then(() => {
  handleDownloads(session.defaultSession);
  app.on('session-created', handleDownloads);
  snipServer();
  createWindow();
});
app.on('window-all-closed', () => { /* the desktop never quits on its own */ createWindow(); });
