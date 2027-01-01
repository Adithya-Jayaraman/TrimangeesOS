// TrimangeesOS Max 2.5 — the picker window Chrome and other programs see when they ask for a file.
const { app, BrowserWindow, screen } = require('electron');
const a = process.argv.find(x => x.startsWith('--tri-picker='));
const opts = a ? a.slice(13) : Buffer.from('{}').toString('base64');
let done = false;
const finish = res => { if (done) return; done = true; process.stdout.write('TRI-PICKER-RESULT ' + JSON.stringify(res) + '\n'); setTimeout(() => app.exit(0), 50); };
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.whenReady().then(() => {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const w = new BrowserWindow({ width: Math.min(980, width - 60), height: Math.min(640, height - 60), frame: false, alwaysOnTop: true, show: false, backgroundColor: '#1b1f27', title: 'Choose a file — TrimangeesOS' });
  w.loadURL('http://127.0.0.1:7777/picker.html#' + opts);
  w.once('ready-to-show', () => { w.show(); w.focus(); });
  if (process.env.TRI_PICKER_AUTO) w.webContents.once('did-finish-load', () => setTimeout(() => w.webContents.executeJavaScript("(()=>{const f=[...document.querySelectorAll('tr.it')].find(t=>t.dataset.n.includes('.')); if(f) f.click(); document.getElementById('ok').click();})()"), 2500));   // automatic tests only
  w.on('page-title-updated', (e, t) => { if (t.startsWith('TRI-DONE:')) { e.preventDefault(); try { finish(JSON.parse(t.slice(9))); } catch { finish(null); } } });
  w.on('closed', () => finish(null));
  w.webContents.on('did-fail-load', () => finish(null));
});
app.on('window-all-closed', () => finish(null));
