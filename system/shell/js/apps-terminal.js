// TrimangeesOS Max 2.2 — Terminal: a real Linux terminal (bash), drawn with xterm.js (the same terminal VS Code uses).
// The friendly, talk-to-it terminal from 1.7 is now called TriShell.
(() => {
  const { h, Apps, WM, Notify } = Tri;
  let libs = null;
  const loadLibs = () => libs || (libs = new Promise((ok, bad) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'lib/xterm/xterm.css'; document.head.append(css);
    const js = src => new Promise((r, e) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = e; document.head.append(s); });
    js('lib/xterm/xterm.js').then(() => js('lib/xterm/addon-fit.js')).then(ok, bad);
  }));
  const post = (p, b) => fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }).then(r => r.json());
  const b64 = s => { const bin = atob(s); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };

  Apps.register('terminal', {
    name: 'Terminal', keywords: 'terminal linux bash shell console command sudo apt install programs', icon: () => Icons.A.terminal(), width: 940, height: 580, contentBg: false,
    async launch(win, args) {
      const info = await fetch('/api/term/info').then(r => r.json()).catch(() => ({}));
      if (!info.supported) {   // Windows exe: there is no Linux here, so open TriShell instead
        setTimeout(() => { WM.close(win); Apps.open('trishell', args); }, 0);
        Notify.push({ title: 'Terminal', body: 'The Linux terminal works when TrimangeesOS runs as its own system. Opening TriShell instead.', timeout: 5000 });
        return;
      }
      win.body.style.background = '#0c0f17';
      const host = h('div', { style: { position: 'absolute', inset: '6px 4px 4px 10px' } });
      win.body.style.position = 'relative'; win.body.append(host);
      await loadLibs();
      const term = new window.Terminal({
        fontFamily: '"Cascadia Mono", "DejaVu Sans Mono", "Ubuntu Mono", monospace', fontSize: 14, lineHeight: 1.15, cursorBlink: true, scrollback: 5000, allowProposedApi: true,
        theme: { background: '#0c0f17', foreground: '#dfe6f3', cursor: '#7cc4ff', selectionBackground: '#2b4a78', black: '#1b2130', red: '#ff6b7a', green: '#7fdc8f', yellow: '#ffd479',
          blue: '#6fb3ff', magenta: '#d79bff', cyan: '#6fe3e0', white: '#dfe6f3', brightBlack: '#5c6780', brightRed: '#ff8f9b', brightGreen: '#a2efb0', brightYellow: '#ffe4a3',
          brightBlue: '#9ccbff', brightMagenta: '#e6bdff', brightCyan: '#9af2ef', brightWhite: '#ffffff' } });
      const fit = new window.FitAddon.FitAddon(); term.loadAddon(fit); term.open(host);
      try { fit.fit(); } catch {}
      if (!Tri.Settings.get('termWelcomed')) {
        term.writeln('\x1b[1;36mTrimangeesOS Terminal\x1b[0m — a real Linux terminal (bash).');
        term.writeln('  Install a program:   \x1b[33msudo apt update\x1b[0m   (once), then   \x1b[33msudo apt install <name>\x1b[0m');
        term.writeln('  Copy: Ctrl+Shift+C    Paste: Ctrl+Shift+V or right-click    The friendly terminal is now called TriShell.');
        term.writeln('');
        Tri.Settings.set('termWelcomed', true);
      }
      const r = await post('/api/term/start', { cwd: args && args.cwd, cols: term.cols, rows: term.rows });
      if (!r.ok) { term.writeln('\x1b[31m' + (r.error || 'Could not start the terminal') + '\x1b[0m'); return; }
      const id = r.id;
      const es = new EventSource('/api/term/stream?id=' + id);
      es.onmessage = e => term.write(b64(e.data));
      es.addEventListener('exit', () => { es.close(); term.writeln('\r\n\x1b[90m[The terminal has ended. Close this window or open a new Terminal.]\x1b[0m'); ended = true; });
      let ended = false, queue = '', timer = 0;
      const send = () => { timer = 0; const d = queue; queue = ''; if (d && !ended) post('/api/term/input', { id, data: d }); };
      term.onData(d => { queue += d; if (!timer) timer = setTimeout(send, 4); });
      term.onTitleChange(t => t && WM.setTitle(win, 'Terminal — ' + t.slice(0, 60)));
      // copy / paste like other Linux terminals
      term.attachCustomKeyEventHandler(ev => {
        if (ev.type !== 'keydown' || !ev.ctrlKey || !ev.shiftKey) return true;
        if (ev.code === 'KeyC') { const s = term.getSelection(); if (s) navigator.clipboard.writeText(s).catch(() => {}); return false; }
        if (ev.code === 'KeyV') { navigator.clipboard.readText().then(t => t && term.paste(t)).catch(() => {}); return false; }
        return true;
      });
      host.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation();
        const sel = term.getSelection();
        Tri.menu(e.clientX, e.clientY, [
          { label: 'Copy', disabled: !sel, run: () => navigator.clipboard.writeText(sel).catch(() => {}) },
          { label: 'Paste', run: () => navigator.clipboard.readText().then(t => t && term.paste(t)).catch(() => {}) },
          '-', { label: 'Clear', run: () => term.clear() },
          { label: 'Open TriShell', run: () => Apps.open('trishell') }]); });
      let rz = 0;
      new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { try { fit.fit(); } catch {} if (!ended) post('/api/term/resize', { id, cols: term.cols, rows: term.rows }); }, 60); }).observe(host);
      win.onclose = () => { try { es.close(); } catch {} if (!ended) post('/api/term/kill', { id }); term.dispose(); };
      setTimeout(() => term.focus(), 50);
      host.addEventListener('mousedown', () => setTimeout(() => term.focus(), 0));
    },
  });
})();
