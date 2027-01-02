// TrimangeesOS Max 2.9.9 — system tools (desktop side):
//  Task Manager (real programs, performance graphs, startup apps), battery health, Disk Cleanup, 7-Zip archives,
//  USB formatter, Scanner, saved snap layouts, magnifier lens, on-screen keyboard and game mode (Ctrl+Alt+G).
(function () {
  const { h, fmtSize, baseName, Settings, Bus, Notify, Apps, WM, confirmBox, dialog, menu } = Tri;
  const I = Icons; const me = () => Settings.user;
  const api = (u, b) => b === undefined ? fetch(u, { cache: 'no-store' }).then(r => r.json()) : fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
  const ti = (a, b, g) => (window.TriTileIcon || ((x, y, z) => `<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${x}"/><text x="24" y="33" font-size="24" text-anchor="middle">${z}</text></svg>`))(a, b, g);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rate = b => fmtSize(Math.round(b)) + '/s';
  const Jobs = () => window.TriJobs;

  const css = h('style', { text: `
  .tm2 { display: flex; flex: 1; min-height: 0; } .tm2 .nav { width: 176px; padding: 10px 8px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 2px; background: var(--panel-2); }
  .tm2 .nav div { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 8px; font-size: 13.5px; } .tm2 .nav div:hover { background: var(--hover); } .tm2 .nav div.on { background: var(--hover); font-weight: 600; box-shadow: inset 3px 0 0 var(--accent); } .tm2 .nav svg { width: 18px; height: 18px; }
  .tm2 .main { flex: 1; min-width: 0; overflow: auto; padding: 14px 18px; }
  .tm2 .top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; } .tm2 .top h2 { margin: 0; font-size: 20px; font-weight: 600; flex: 1; }
  .tm2 table { width: 100%; border-collapse: collapse; font-size: 12.5px; table-layout: fixed; } .tm2 th { text-align: left; font-weight: 500; color: var(--text-2); padding: 6px 8px; border-bottom: 1px solid var(--border); position: sticky; top: -14px; background: var(--panel); cursor: default; white-space: nowrap; }
  .tm2 th.r, .tm2 td.r { text-align: right; } .tm2 td { padding: 5px 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .tm2 tr.sel td { background: var(--accent-soft, rgba(80,140,255,.18)); } .tm2 tbody tr:hover td { background: var(--hover); }
  .tm2 td.heat { background-image: linear-gradient(90deg, rgba(255,196,0,var(--h)), rgba(255,196,0,var(--h))); }
  .tm2 .grp td { font-weight: 600; color: var(--text-2); padding-top: 12px; }
  .tm2 .perf { display: grid; grid-template-columns: 210px 1fr; gap: 14px; } .tm2 .plist { display: flex; flex-direction: column; gap: 6px; }
  .tm2 .pitem { display: flex; gap: 10px; align-items: center; padding: 8px; border-radius: 8px; border: 1px solid transparent; } .tm2 .pitem.on { border-color: var(--accent); background: var(--hover); } .tm2 .pitem canvas { width: 70px; height: 40px; border: 1px solid var(--border); border-radius: 4px; }
  .tm2 .pitem b { display: block; font-size: 13px; } .tm2 .pitem span { font-size: 11.5px; color: var(--text-2); }
  .tm2 .big canvas { width: 100%; height: 230px; border: 1px solid var(--border); border-radius: 8px; display: block; } .tm2 .cores { display: grid; gap: 4px; margin-top: 6px; } .tm2 .cores canvas { width: 100%; height: 52px; border: 1px solid var(--border); border-radius: 4px; }
  .tm2 .stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px 20px; margin-top: 12px; } .tm2 .stats div span { display: block; font-size: 11.5px; color: var(--text-2); } .tm2 .stats div b { font-size: 17px; font-weight: 600; }
  .tm2 .srow { display: flex; align-items: center; gap: 12px; padding: 9px 10px; border-bottom: 1px solid var(--border); } .tm2 .srow .ic { width: 28px; height: 28px; } .tm2 .srow .ic svg { width: 100%; height: 100%; } .tm2 .srow .n { flex: 1; }
  .dc { flex: 1; overflow: auto; padding: 20px 24px; } .dc .sect { border: 1px solid var(--border); border-radius: 12px; margin-bottom: 12px; overflow: hidden; }
  .dc .sect > .hd { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: var(--panel-2); } .dc .sect > .hd b { flex: 1; } .dc .items { max-height: 300px; overflow: auto; }
  .dc .it { display: flex; align-items: center; gap: 10px; padding: 6px 14px; font-size: 12.5px; border-top: 1px solid var(--border); } .dc .it .p { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .dc .it .k { color: #46a758; font-size: 11px; }
  .dc .dupg { border-top: 1px solid var(--border); padding: 4px 0; } .dc .dupg .it { border-top: 0; }
  .dc .bar { display: flex; gap: 10px; align-items: center; position: sticky; bottom: -20px; background: var(--panel); padding: 12px 0; border-top: 1px solid var(--border); }
  .tool { flex: 1; overflow: auto; padding: 20px 24px; } .tool .card { padding: 14px 16px; margin-bottom: 12px; } .tool .drv { display: flex; align-items: center; gap: 14px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 10px; margin-bottom: 8px; cursor: default; }
  .tool .drv.on { border-color: var(--accent); background: var(--hover); } .tool .drv .e { font-size: 28px; } .tool .drv b { display: block; } .tool label.f { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: var(--text-2); margin: 8px 0; }
  .tool .preview { background: #fff; border-radius: 8px; max-width: 100%; max-height: 420px; display: block; margin: 10px auto; box-shadow: 0 4px 20px rgba(0,0,0,.3); }
  .arc-list { font: 12.5px ui-monospace, monospace; max-height: 360px; overflow: auto; border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; } .arc-list div { display: flex; gap: 10px; } .arc-list div span:first-child { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .snap-saved { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 4px; border-top: 1px solid var(--border); padding-top: 8px; margin-top: 2px; font-size: 12px; }
  .snap-saved button { text-align: left; background: none; border: 0; color: inherit; padding: 5px 8px; border-radius: 6px; font: inherit; display: flex; gap: 8px; align-items: center; } .snap-saved button:hover { background: var(--hover); } .snap-saved .x { margin-left: auto; opacity: .5; }
  .tri-lens { position: fixed; z-index: 2147483600; width: 280px; height: 280px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 8px 40px rgba(0,0,0,.6), 0 0 0 1px rgba(0,0,0,.4); pointer-events: none; overflow: hidden; background: #000; }
  .tri-lens canvas { width: 100%; height: 100%; } .tri-lens i { position: absolute; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; border: 2px solid rgba(255,60,60,.9); border-radius: 50%; }
  .tri-osk { position: fixed; left: 50%; bottom: 58px; transform: translateX(-50%); z-index: 2147483500; background: rgba(24,26,34,.96); border: 1px solid rgba(255,255,255,.12); border-radius: 14px; padding: 8px; box-shadow: 0 12px 50px rgba(0,0,0,.5); user-select: none; color: #eef; width: min(880px, 96vw); }
  .tri-osk .hd { display: flex; align-items: center; gap: 8px; padding: 0 4px 6px; font-size: 12px; color: #aab; cursor: move; } .tri-osk .hd span { flex: 1; } .tri-osk .hd button { background: none; border: 0; color: inherit; font-size: 15px; padding: 2px 8px; border-radius: 6px; } .tri-osk .hd button:hover { background: rgba(255,255,255,.1); }
  .tri-osk .r { display: flex; gap: 5px; margin-bottom: 5px; } .tri-osk .k { flex: 1 1 0; height: 44px; border-radius: 8px; background: #343847; display: grid; place-items: center; font: 500 15px system-ui; cursor: default; }
  .tri-osk .k:hover { background: #404559; } .tri-osk .k:active, .tri-osk .k.dn { background: var(--accent, #3d7bff); } .tri-osk .k.w15 { flex-grow: 1.5; } .tri-osk .k.w2 { flex-grow: 2.2; } .tri-osk .k.sp { flex-grow: 7; } .tri-osk .k.on { background: #3d7bff; }
  .tri-game { position: fixed; inset: 0; z-index: 2147483400; background: rgba(6,8,14,.55); backdrop-filter: blur(3px); display: flex; gap: 16px; padding: 22px; align-items: flex-start; flex-wrap: wrap; }
  .tri-game .gp { background: rgba(22,24,32,.96); border: 1px solid rgba(255,255,255,.1); border-radius: 14px; padding: 14px 16px; color: #eef; min-width: 250px; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
  .tri-game .gp h3 { margin: 0 0 10px; font-size: 14px; display: flex; align-items: center; gap: 8px; } .tri-game .big { font: 700 38px/1 ui-monospace, monospace; }
  .tri-game .row2 { display: flex; justify-content: space-between; font-size: 12.5px; padding: 3px 0; } .tri-game .row2 b { font-family: ui-monospace, monospace; }
  .tri-game .close { position: absolute; top: 16px; right: 20px; } .tri-game .pad { display: grid; grid-template-columns: repeat(8, 1fr); gap: 4px; margin-top: 8px; } .tri-game .pad i { height: 20px; border-radius: 4px; background: #333847; font: 10px/20px system-ui; text-align: center; font-style: normal; } .tri-game .pad i.on { background: #46a758; }
  .tri-game .axes { display: flex; gap: 14px; margin-top: 8px; } .tri-game .stick { width: 64px; height: 64px; border-radius: 50%; border: 1px solid #556; position: relative; } .tri-game .stick b { position: absolute; width: 12px; height: 12px; margin: -6px; border-radius: 50%; background: #3d7bff; left: 50%; top: 50%; }
  .tri-gamebadge { position: fixed; top: 8px; left: 50%; transform: translateX(-50%); z-index: 2147483300; background: rgba(20,22,30,.85); color: #bfc; font: 600 11.5px system-ui; padding: 4px 10px; border-radius: 20px; pointer-events: none; }
  ` }); document.head.append(css);

  // ==================================================================== 1. Task Manager
  let perfCache = null, perfT = 0; const hist = { cpu: [], mem: [], disk: [], net: [], cores: [] }; const HN = 60;
  async function perf() {
    if (Date.now() - perfT < 900 && perfCache) return perfCache;
    perfT = Date.now(); const p = await api('/api/v299/perf').catch(() => null); if (!p || !p.ok) return perfCache;
    const add = (k, v) => { hist[k].push(v); if (hist[k].length > HN) hist[k].shift(); };
    add('cpu', p.cpu); add('mem', (1 - p.mem.avail / p.mem.total) * 100); add('disk', p.disk.read + p.disk.write); add('net', p.net.down + p.net.up);
    p.cores.forEach((c, i) => { (hist.cores[i] = hist.cores[i] || []).push(c); if (hist.cores[i].length > HN) hist.cores[i].shift(); });
    return perfCache = p;
  }
  function graph(cv, data, color, max) {
    const r = cv.getBoundingClientRect(); const W = cv.width = Math.max(40, r.width * devicePixelRatio | 0), H = cv.height = Math.max(20, r.height * devicePixelRatio | 0); const x = cv.getContext('2d');
    x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(128,128,128,.18)'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, H * i / 4); x.lineTo(W, H * i / 4); x.stroke(); }
    const m = max || Math.max(1, ...data) * 1.15; if (!data.length) return;
    x.beginPath(); data.forEach((v, i) => { const px = W - (data.length - 1 - i) * W / (HN - 1), py = H - Math.min(1, v / m) * H; i ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.strokeStyle = color; x.lineWidth = 1.6 * devicePixelRatio; x.stroke(); x.lineTo(W, H); x.lineTo(W - (data.length - 1) * W / (HN - 1), H); x.closePath(); x.fillStyle = color + '2e'; x.fill();
  }
  const dur = s => { s = s | 0; const d = s / 86400 | 0, hh = s % 86400 / 3600 | 0, mm = s % 3600 / 60 | 0; return (d ? d + ':' : '') + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const oldTM = Apps.get('taskmgr');   // 2.9.9 replaces the Task Manager below (its Desktops page is kept)
  Apps.register('taskmgr', {
    name: 'Task Manager', keywords: 'task manager processes performance cpu memory disk network startup end task kill', icon: () => (oldTM && oldTM.icon ? oldTM.icon() : I.A.taskmgr()), width: 960, height: 640, single: true,
    launch(win, args) {
      let tab = (args && args.tab) || 'proc', sort = ['cpu', -1], q = '', selPid = null, pitem = 'cpu';
      const nav = h('div', { class: 'nav' }), main = h('div', { class: 'main' }); win.body.append(h('div', { class: 'tm2' }, nav, main));
      const TABS = [['proc', 'Processes', I.U.apps], ['perf', 'Performance', I.U.cpu], ['startup', 'Startup apps', I.U.play], ['desks', 'Desktops', I.U.taskview]];
      TABS.forEach(([id, n, ic]) => { const d = h('div', { html: (ic || '') + n, onclick: () => { tab = id; build(); } }); d.dataset.id = id; nav.append(d); });
      win.onargs = a => { if (a && a.tab) { tab = a.tab; build(); } };
      let refresh = () => {};
      function build() {
        nav.querySelectorAll('div').forEach(d => d.classList.toggle('on', d.dataset.id === tab)); main.innerHTML = ''; refresh = () => {};
        if (tab === 'proc') procTab(); else if (tab === 'perf') perfTab(); else if (tab === 'startup') startupTab(); else desksTab();
      }
      // ---------------- processes
      function procTab() {
        const search = h('input', { class: 'input', placeholder: 'Search by name or ID', style: { width: '220px' }, value: q, oninput: () => { q = search.value.toLowerCase(); draw(); } });
        const endB = h('button', { class: 'btn', text: 'End task', disabled: true, onclick: () => end(false) });
        main.append(h('div', { class: 'top' }, h('h2', { text: 'Processes' }), search, endB));
        const table = h('table'); main.append(table); const foot = h('div', { class: 'small muted', style: { marginTop: '10px' } }); main.append(foot);
        const cols = [['name', 'Name', '40%'], ['pid', 'PID', '9%'], ['user', 'User', '11%'], ['cpu', 'CPU', '10%'], ['mem', 'Memory', '13%'], ['threads', 'Threads', '9%']];
        async function end(force) {
          const p = perfCache && perfCache.procs.find(x => x.pid === selPid); if (!p) return;
          if (!force && !(await confirmBox('End ' + p.name + '?', 'Anything unsaved in it will be lost.', win.body, 'End task'))) return;
          const r = await api('/api/v299/kill', { pid: p.pid, force }); if (!r.ok) Notify.push({ app: 'Task Manager', title: 'Couldn\'t end ' + p.name, body: r.error });
          selPid = null; setTimeout(async () => { perfT = 0; await perf(); draw(); }, 600);
        }
        function draw() {
          const p = perfCache; table.innerHTML = '';
          const hr = h('tr', {}, cols.map(([k, n, w]) => h('th', { class: ['cpu', 'mem', 'threads', 'pid'].includes(k) ? 'r' : '', style: { width: w }, text: n + (sort[0] === k ? (sort[1] < 0 ? ' ▾' : ' ▴') : ''), onclick: () => { sort = [k, sort[0] === k ? -sort[1] : (k === 'name' || k === 'user' ? 1 : -1)]; draw(); } })));
          table.append(h('thead', {}, hr)); const tb = h('tbody'); table.append(tb);
          // the desktop's own windows first, like the Apps group in Windows
          const wins = WM.wins.filter(w => !q || w.title.toLowerCase().includes(q));
          if (wins.length) { tb.append(h('tr', { class: 'grp' }, h('td', { colSpan: 6, text: `Apps (${wins.length})` })));
            wins.forEach(w => tb.append(h('tr', { ondblclick: () => WM.focus(w), oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Switch to', run: () => { WM.focus(w); if (w.state === 'min') WM.restore(w); } }, { label: 'End task', run: () => { w.onclose && w.onclose(); w.onclose = null; WM.close(w); } }]); } },
              h('td', { html: `<span style="display:inline-flex;width:16px;height:16px;vertical-align:-3px;margin-right:6px">${w.icon || ''}</span>${esc(w.title)}` }), h('td', { class: 'r muted', text: '—' }), h('td', { class: 'muted', text: 'Desktop ' + (w.desk + 1) }),
              h('td', { class: 'r muted', text: w.state === 'min' ? 'min' : '' }), h('td'), h('td', {}, h('button', { class: 'btn', style: { padding: '1px 10px', fontSize: '11.5px' }, text: 'Close', onclick: () => WM.close(w) }))))); }
          if (!p) { tb.append(h('tr', {}, h('td', { colSpan: 6, class: 'muted', text: 'Reading programs…' }))); return; }
          let list = p.procs.filter(x => !q || x.name.toLowerCase().includes(q) || String(x.pid) === q || x.cmd.toLowerCase().includes(q));
          const [k, d] = sort; list.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : a[k] - b[k]) * d);
          tb.append(h('tr', { class: 'grp' }, h('td', { colSpan: 6, text: `Programs and background processes (${list.length})` })));
          const memT = p.mem.total;
          list.slice(0, 400).forEach(x => { const tr = h('tr', { class: x.pid === selPid ? 'sel' : '', title: x.cmd, onclick: () => { selPid = x.pid; endB.disabled = x.protected; tb.querySelectorAll('tr.sel').forEach(t => t.classList.remove('sel')); tr.classList.add('sel'); },
            oncontextmenu: e => { e.preventDefault(); selPid = x.pid; endB.disabled = x.protected; menu(e.clientX, e.clientY, [{ label: 'End task', disabled: x.protected, run: () => end(false) }, { label: 'End now (force)', disabled: x.protected, run: () => end(true) }, '-', { label: 'Copy command line', run: () => navigator.clipboard.writeText(x.cmd) }, { label: 'Search online', run: () => Apps.open('browser', { url: 'https://duckduckgo.com/?q=' + encodeURIComponent(x.name + ' linux process') }) }]); } },
            h('td', { text: (x.protected ? '🔒 ' : '') + x.name }), h('td', { class: 'r muted', text: x.pid }), h('td', { class: 'muted', text: x.user }),
            h('td', { class: 'r heat', style: { '--h': Math.min(.6, x.cpu / 50) }, text: x.cpu.toFixed(1) + '%' }), h('td', { class: 'r heat', style: { '--h': Math.min(.6, x.mem / memT * 4) }, text: fmtSize(x.mem) }), h('td', { class: 'r muted', text: x.threads }));
            tb.append(tr); });
          foot.textContent = `${p.count} processes · CPU ${p.cpu}% · Memory ${fmtSize(p.mem.total - p.mem.avail)} of ${fmtSize(p.mem.total)} · 🔒 = part of the system, can't be ended here`;
        }
        draw(); refresh = draw;
      }
      // ---------------- performance
      function perfTab() {
        const items = () => { const p = perfCache || { cpu: 0, mem: { total: 1, avail: 1 }, disk: { read: 0, write: 0 }, net: { up: 0, down: 0 } };
          return [['cpu', 'CPU', `${p.cpu}%${p.freq ? ' · ' + (p.freq / 1000).toFixed(2) + ' GHz' : ''}`, hist.cpu, '#3d9bff', 100], ['mem', 'Memory', `${fmtSize(p.mem.total - p.mem.avail)} / ${fmtSize(p.mem.total)}`, hist.mem, '#a56bff', 100],
            ['disk', 'Disk', `R ${rate(p.disk.read)} · W ${rate(p.disk.write)}`, hist.disk, '#46a758'], ['net', 'Network', `↓ ${rate(p.net.down)} · ↑ ${rate(p.net.up)}`, hist.net, '#e5a00d']]; };
        const list = h('div', { class: 'plist' }), detail = h('div', { class: 'big' }); main.append(h('div', { class: 'top' }, h('h2', { text: 'Performance' })), h('div', { class: 'perf' }, list, detail));
        const minis = {};
        items().forEach(([id, n]) => { const c = h('canvas'); const s = h('span'); minis[id] = [c, s]; list.append(h('div', { class: 'pitem' + (pitem === id ? ' on' : ''), onclick: e => { pitem = id; list.querySelectorAll('.pitem').forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); drawDetail(true); } }, c, h('div', {}, h('b', { text: n }), s))); });
        let bigC, coreBox, stats;
        function drawDetail(rebuild) {
          const p = perfCache; const it = items().find(x => x[0] === pitem);
          if (rebuild || !bigC) { detail.innerHTML = ''; bigC = h('canvas'); coreBox = h('div', { class: 'cores' }); stats = h('div', { class: 'stats' });
            detail.append(h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' } }, h('b', { style: { fontSize: '18px' }, text: it[1] }), h('span', { class: 'muted small', text: pitem === 'cpu' && p ? p.model : '' })), bigC, coreBox, stats); }
          graph(bigC, it[3], it[4], it[5]);
          if (!p) return; const st = []; coreBox.innerHTML = '';
          if (pitem === 'cpu') {
            const n = p.cores.length; coreBox.style.gridTemplateColumns = `repeat(${Math.min(8, n)}, 1fr)`;
            if (n > 1) p.cores.forEach((_, i) => { const c = h('canvas', { title: 'Core ' + (i + 1) }); coreBox.append(c); requestAnimationFrame(() => graph(c, hist.cores[i] || [], '#3d9bff', 100)); });
            st.push(['Use', p.cpu + '%'], ['Speed', p.freq ? (p.freq / 1000).toFixed(2) + ' GHz' : '—'], ['Cores', p.cores.length || '—'], ['Processes', p.count], ['Load (1 min)', p.load[0].toFixed(2)], ['Up time', dur(p.uptime)]);
            if (p.temps.length) { const hot = p.temps.reduce((a, b) => b.c > a.c ? b : a); st.push(['Hottest sensor', `${hot.c} °C`]); }
          } else if (pitem === 'mem') st.push(['In use', fmtSize(p.mem.total - p.mem.avail)], ['Available', fmtSize(p.mem.avail)], ['Cached', fmtSize(p.mem.cached)], ['Total', fmtSize(p.mem.total)], ['Swap used', p.mem.swapTotal ? fmtSize(p.mem.swapTotal - p.mem.swapFree) + ' / ' + fmtSize(p.mem.swapTotal) : 'none']);
          else if (pitem === 'disk') st.push(['Read', rate(p.disk.read)], ['Write', rate(p.disk.write)]);
          else st.push(['Download', rate(p.net.down)], ['Upload', rate(p.net.up)], ['Connection', navigator.onLine ? 'Online' : 'Offline']);
          stats.innerHTML = st.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('');
          if (pitem === 'cpu' && p.temps.length) stats.insertAdjacentHTML('afterend', '');
        }
        refresh = () => { items().forEach(([id, , sub, data, col, max]) => { const [c, s] = minis[id]; s.textContent = sub; graph(c, data, col, max); }); drawDetail(); };
        refresh();
      }
      // ---------------- startup apps
      function startupTab() {
        main.append(h('div', { class: 'top' }, h('h2', { text: 'Startup apps' })), h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: 'These open by themselves when you sign in. Safe start skips them.' }));
        const on = new Set(Settings.get('startupApps') || []);
        const apps = Apps.all().filter(a => !['settings'].includes(a.id)).sort((a, b) => (on.has(b.id) - on.has(a.id)) || a.name.localeCompare(b.name));
        for (const a of apps) { const t = h('input', { type: 'checkbox', checked: on.has(a.id), onchange: () => { if (t.checked) on.add(a.id); else on.delete(a.id); Settings.set('startupApps', [...on]); } });
          main.append(h('label', { class: 'srow' }, h('span', { class: 'ic', html: Apps.icon(a.id) }), h('span', { class: 'n', text: a.name }), h('span', { class: 'muted small', text: on.has(a.id) ? 'Opens at sign-in' : '' }), t)); }
      }
      function desksTab() {
        main.append(h('div', { class: 'top' }, h('h2', { text: 'Virtual desktops' })));
        for (let i = 0; i < WM.desks; i++) main.append(h('div', { class: 'srow' }, h('span', { class: 'n', text: 'Desktop ' + (i + 1) + (i === WM.desk ? ' (current)' : '') }), h('span', { class: 'muted small', text: WM.wins.filter(w => w.desk === i).length + ' windows' }), h('button', { class: 'btn', text: 'Switch', onclick: () => { WM.switchDesk(i); build(); } })));
        if (WM.addDesk) main.append(h('button', { class: 'btn', style: { marginTop: '10px' }, html: I.U.plus + 'New desktop', onclick: () => { WM.addDesk(); build(); } }));
      }
      build();
      const iv = setInterval(async () => { if (!win.el.isConnected) return clearInterval(iv); if (win.state === 'min') return; await perf(); if (tab === 'proc' || tab === 'perf') refresh(); }, 1500);
      perf().then(() => refresh());
      const off = Bus.on('wins', () => tab === 'proc' && win.el.isConnected && refresh());
      win.onclose = () => { clearInterval(iv); off && off(); };
    }
  });

  // ---- startup apps open after sign-in (not in safe start)
  Bus.on('signedin', async () => {
    const list = Settings.get('startupApps') || []; if (!list.length) return;
    const st = await api('/api/status').catch(() => ({})); if (st.safeBoot || st.safeMode) return;
    let d = 2500; for (const id of list) { if (!Apps.get(id)) continue; setTimeout(() => { if (!WM.wins.some(w => w.app === id)) Apps.open(id); }, d); d += 1200; }
  });

  // ==================================================================== 2. battery health (Settings page)
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['batteryhealth', 'Battery health', I.U.battery || '', async ({ main, title, sub }) => {
    title('Battery health'); const b = await api('/api/v299/battery').catch(() => ({}));
    if (!b.present) { main.append(h('div', { class: 'card', style: { padding: '18px' }, html: '<b>No battery found</b><div class="small muted">This PC runs from the mains (or it is a virtual machine), so there is nothing to show.</div>' })); return; }
    const health = b.health; const col = health == null ? '#888' : health >= 80 ? '#46a758' : health >= 60 ? '#e5a00d' : '#e5484d';
    main.append(h('div', { class: 'card', style: { padding: '18px', display: 'flex', gap: '22px', alignItems: 'center', marginBottom: '14px' } },
      h('div', { style: { width: '110px', height: '110px', borderRadius: '50%', display: 'grid', placeItems: 'center', background: `conic-gradient(${col} ${(health || 0) * 3.6}deg, var(--panel-2) 0)` } }, h('div', { style: { width: '88px', height: '88px', borderRadius: '50%', background: 'var(--panel)', display: 'grid', placeItems: 'center', fontSize: '24px', fontWeight: 700 }, text: health != null ? Math.round(health) + '%' : '?' })),
      h('div', { style: { flex: 1 } }, h('b', { style: { fontSize: '17px' }, text: health == null ? 'Health unknown' : health >= 80 ? 'Healthy battery' : health >= 60 ? 'Worn — still fine for daily use' : 'Worn out — think about replacing it' }),
        h('div', { class: 'small muted', style: { marginTop: '4px', lineHeight: 1.6 }, html: `It holds <b>${b.fullWh ? b.fullWh.toFixed(1) + ' Wh' : '?'}</b> when full, out of <b>${b.designWh ? b.designWh.toFixed(1) + ' Wh' : '?'}</b> when it was new.<br>${b.cycles ? `${b.cycles} charge cycles · ` : ''}${esc([b.maker, b.model, b.tech].filter(Boolean).join(' · '))}` }))));
    const rows = [['Charge now', (b.level ?? '?') + '% · ' + b.status], ['Power draw', b.watts != null ? b.watts.toFixed(1) + ' W' : '—'], ['Voltage', b.volts ? b.volts.toFixed(2) + ' V' : '—'], ['Charge cycles', b.cycles ?? 'not reported']];
    main.append(h('div', { class: 'card', style: { padding: '6px 18px', marginBottom: '14px' } }, rows.map(([a, v]) => h('div', { style: { display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)' } }, h('span', { text: a }), h('b', { text: v })))));
    sub('Last 7 days');
    const cv = h('canvas', { style: { width: '100%', height: '170px', display: 'block' } }); main.append(h('div', { class: 'card', style: { padding: '12px' } }, cv), h('div', { class: 'small muted', style: { marginTop: '6px' }, text: b.hist.length < 3 ? 'The chart fills in as TrimangeesOS runs (a reading every 10 minutes).' : 'Green = charging.' }));
    requestAnimationFrame(() => { const r = cv.getBoundingClientRect(), W = cv.width = r.width * devicePixelRatio, H = cv.height = r.height * devicePixelRatio, x = cv.getContext('2d'); const t0 = Date.now() - 7 * 864e5;
      x.strokeStyle = 'rgba(128,128,128,.2)'; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, H * i / 4); x.lineTo(W, H * i / 4); x.stroke(); }
      b.hist.forEach((p, i) => { const q = b.hist[i + 1]; if (!q || q.t - p.t > 40 * 60e3) return; x.strokeStyle = p.s === 'C' ? '#46a758' : '#3d9bff'; x.lineWidth = 2 * devicePixelRatio; x.beginPath(); x.moveTo((p.t - t0) / (7 * 864e5) * W, H - p.l / 100 * H); x.lineTo((q.t - t0) / (7 * 864e5) * W, H - q.l / 100 * H); x.stroke(); }); });
    main.append(h('div', { class: 'small muted', style: { marginTop: '12px', lineHeight: 1.6 }, text: 'Tips: batteries last longest kept between about 20% and 80%, and away from heat. Battery saver in the power menu helps on long days.' }));
  }]);

  // ==================================================================== 3. Disk Cleanup
  Apps.register('cleanup', {
    name: 'Disk Cleanup', keywords: 'disk cleanup duplicates big files old downloads empty folders free space storage', icon: () => ti('#14b8a6', '#134e4a', '🧹'), width: 820, height: 640, single: true,
    launch(win) {
      const m = h('div', { class: 'dc' }); win.body.append(m);
      const intro = () => { m.innerHTML = ''; m.append(h('h2', { style: { margin: '0 0 6px', fontSize: '22px' }, text: 'Disk Cleanup' }), h('div', { class: 'muted', style: { marginBottom: '16px', lineHeight: 1.6 }, text: 'Finds copies of the same file, very big files, old downloads and empty folders in your folders. Nothing is removed until you choose — and what you remove goes to the Recycle Bin, so you can get it back.' }),
        h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' } }, h('label', { class: 'small' }, 'Big files over ', bigSel, ' MB'), h('label', { class: 'small' }, 'Downloads older than ', oldSel, ' days'), h('span', { style: { flex: 1 } }), h('button', { class: 'btn primary', text: 'Scan my files', onclick: scan }))); };
      const bigSel = h('select', { class: 'input', style: { width: 'auto' } }, [50, 100, 200, 500, 1000].map(v => h('option', { value: v, text: v, selected: v === 200 })));
      const oldSel = h('select', { class: 'input', style: { width: 'auto' } }, [30, 60, 90, 180, 365].map(v => h('option', { value: v, text: v, selected: v === 90 })));
      async function scan() {
        m.innerHTML = ''; m.append(h('div', { style: { textAlign: 'center', padding: '80px 0' } }, h('div', { class: 'spinner', html: '<i></i><i></i><i></i><i></i><i></i>' }), h('div', { class: 'muted', style: { marginTop: '16px' }, text: 'Looking through your files…' })));
        const r = await api('/api/v299/cleanup', { user: me(), bigMB: +bigSel.value, oldDays: +oldSel.value }).catch(e => ({ ok: false, error: e.message }));
        if (!r.ok) { m.innerHTML = ''; m.append(h('div', { class: 'card', style: { padding: '16px' }, text: 'Could not scan: ' + r.error })); return; }
        show(r);
      }
      function show(r) {
        m.innerHTML = ''; const chosen = new Map();   // path → size
        const total = h('b'); const go = h('button', { class: 'btn primary', text: 'Move to Recycle Bin', onclick: remove });
        const upd = () => { let s = 0; chosen.forEach(v => s += v); total.textContent = chosen.size ? `${chosen.size} chosen · frees ${fmtSize(s)}` : 'Nothing chosen'; go.disabled = !chosen.size; };
        const item = (p, size, extra, on) => { const c = h('input', { type: 'checkbox', checked: !!on, onchange: () => { c.checked ? chosen.set(p, size) : chosen.delete(p); upd(); } }); if (on) chosen.set(p, size);
          return h('label', { class: 'it' }, c, h('span', { class: 'p', title: p, text: p.replace(/^\/Users\/[^/]+/, '~') }), extra || '', h('span', { class: 'muted', text: size != null ? fmtSize(size) : '' }), h('button', { class: 'btn', style: { padding: '0 8px', fontSize: '11px' }, text: 'Show', onclick: e => { e.preventDefault(); Apps.open('explorer', { path: p.replace(/\/[^/]*$/, '') || '/' }); } })); };
        const sect = (icon, name, desc, n, body, all) => { const items = h('div', { class: 'items' }, body); const s = h('div', { class: 'sect' }, h('div', { class: 'hd' }, h('span', { style: { fontSize: '20px' }, text: icon }), h('div', { style: { flex: 1 } }, h('b', { text: `${name} (${n})` }), h('div', { class: 'small muted', text: desc })),
          n ? h('button', { class: 'btn', text: 'Choose all', onclick: () => { items.querySelectorAll('input').forEach(c => { if (!c.checked && !c.closest('.keep')) { c.checked = true; c.onchange(); } }); } }) : ''), n ? items : ''); m.append(s); };
        const dupSize = r.dups.reduce((a, g) => a + g.size * (g.files.length - 1), 0);
        m.append(h('div', { class: 'card', style: { padding: '14px 16px', marginBottom: '14px' }, html: `Looked at <b>${r.files.toLocaleString()}</b> files. Copies use <b>${fmtSize(dupSize)}</b> you can get back.` }));
        sect('👯', 'Duplicate files', 'The oldest copy of each is kept; the newer copies are ticked.', r.dups.length, r.dups.map(g => h('div', { class: 'dupg' }, g.files.map((f, i) => { const row = item(f.path, g.size, i === 0 ? h('span', { class: 'k', text: 'keep' }) : '', i > 0); if (i === 0) row.classList.add('keep'); return row; }))));
        sect('🐘', 'Big files', 'Only you know if you still need these — nothing is ticked.', r.big.length, r.big.map(f => item(f.path, f.size, h('span', { class: 'muted small', text: new Date(f.mtime).toLocaleDateString() }), false)));
        sect('📥', 'Old downloads', `In Downloads and not changed for ${oldSel.value} days.`, r.oldDl.length, r.oldDl.map(f => item(f.path, f.size, h('span', { class: 'muted small', text: new Date(f.mtime).toLocaleDateString() }), false)));
        sect('📂', 'Empty folders', 'Folders with nothing inside (your main folders are never listed).', r.empty.length, r.empty.map(p => item(p, 0, '', true)));
        m.append(h('div', { class: 'bar' }, total, h('span', { style: { flex: 1 } }), h('button', { class: 'btn', text: 'Scan again', onclick: scan }), go)); upd();
        async function remove() {
          const list = [...chosen.keys()]; if (!(await confirmBox('Move ' + list.length + ' items to the Recycle Bin?', 'You can restore them from the Recycle Bin until you empty it.', win.body, 'Move to Recycle Bin'))) return;
          go.disabled = true; let n = 0, bad = 0; for (const p of list.sort((a, b) => b.length - a.length)) { try { const x = await API.trash(p, me()); if (x && x.ok === false) bad++; else n++; } catch { bad++; } go.textContent = `Moving… ${n}/${list.length}`; }
          Bus.emit('fs:changed', '/RecycleBin/' + me()); Notify.push({ app: 'Disk Cleanup', icon: ti('#14b8a6', '#134e4a', '🧹'), title: `Moved ${n} items to the Recycle Bin`, body: bad ? `${bad} couldn't be moved (maybe open in an app).` : 'Empty the Recycle Bin to free the space for good.' });
          scan();
        }
      }
      intro();
    }
  });

  // ==================================================================== 4. 7-Zip archives
  const ARCH = ['7z', 'rar', 'tar', 'gz', 'tgz', 'bz2', 'tbz2', 'xz', 'txz', 'zst', 'iso', 'cab', 'wim', 'arj', 'lzh'];
  const TriArchive = window.TriArchive = {
    isArchive: p => ARCH.includes((p.split('.').pop() || '').toLowerCase()),
    async ensure(host) {
      const s = await api('/api/v299/archive').catch(() => ({})); if (s.installed) return true;
      if (!s.supported) { Notify.push({ app: '7-Zip', title: '7-Zip works in the PC and VirtualBox editions', body: 'ZIP files still open anywhere.' }); return false; }
      const box = h('div', { style: { width: '380px' } }, h('div', { class: 'small', style: { marginBottom: '10px' }, text: '7-Zip opens 7z, rar, tar and many more. It downloads once (about 2 MB) from Ubuntu.' }));
      let done = null; const okP = new Promise(r => done = r);
      dialog({ title: 'Install 7-Zip?', body: box, host, buttons: [{ label: 'Close', value: false }] }).then(() => done(false));
      const b = h('button', { class: 'btn primary', text: 'Install 7-Zip', onclick: () => { b.remove(); const jb = h('div'); box.append(jb); Jobs().run('/api/v299/archive', { action: 'install' }, jb, ok => { if (ok) { box.closest('.dialog')?.querySelector('.btn')?.click(); done(true); } }); } });
      box.append(b); return okP;
    },
    async extract(p, host, password) {
      if (!(await TriArchive.ensure(host))) return;
      const r = await api('/api/v299/archive', { action: 'extract', path: p, password });
      if (!r.ok) return Notify.push({ app: '7-Zip', title: 'Could not extract', body: r.error });
      TriArchive.watch(r.job, 'Extracting ' + baseName(p), () => { const dir = p.replace(/\/[^/]*$/, '') || '/'; Bus.emit('fs:changed', dir); Notify.push({ app: '7-Zip', title: 'Extracted ' + baseName(p), body: 'Next to the archive, in ' + (baseName(dir) || 'the same folder'), actions: [{ label: 'Open folder', primary: true, run: () => Apps.open('explorer', { path: dir }) }] }); },
        async () => { const pw = await Tri.promptBox('Archive password', '', host, 'This archive may need a password. Type it to try again, or Cancel.'); if (pw) TriArchive.extract(p, host, pw); });
    },
    async compress(paths, host) {
      if (!(await TriArchive.ensure(host))) return;
      const fmt = h('select', { class: 'input' }, [['7z', '7z — smallest'], ['zip', 'zip — opens everywhere'], ['tar', 'tar — Linux, no compression']].map(([v, n]) => h('option', { value: v, text: n })));
      const lvl = h('select', { class: 'input' }, [[1, 'Fastest'], [5, 'Normal'], [9, 'Ultra (slow)']].map(([v, n]) => h('option', { value: v, text: n, selected: v === 5 })));
      const pw = h('input', { class: 'input', type: 'password', placeholder: 'No password', autocomplete: 'off' });
      const ok = await dialog({ title: `Compress ${paths.length === 1 ? baseName(paths[0]) : paths.length + ' items'}`, host, body: h('div', { class: 'tool', style: { padding: 0, width: '340px' } }, h('label', { class: 'f' }, 'Format', fmt), h('label', { class: 'f' }, 'Compression', lvl), h('label', { class: 'f' }, 'Password (optional — 7z also hides the file names)', pw)),
        buttons: [{ label: 'Cancel', value: false }, { label: 'Compress', value: true, primary: true }] });
      if (!ok) return;
      const r = await api('/api/v299/archive', { action: 'compress', paths, format: fmt.value, level: +lvl.value, password: pw.value || undefined });
      if (!r.ok) return Notify.push({ app: '7-Zip', title: 'Could not compress', body: r.error });
      TriArchive.watch(r.job, 'Compressing', () => { Bus.emit('fs:changed', r.out.replace(/\/[^/]*$/, '')); Notify.push({ app: '7-Zip', title: 'Made ' + baseName(r.out), actions: [{ label: 'Show', primary: true, run: () => Apps.open('explorer', { path: r.out.replace(/\/[^/]*$/, '') }) }] }); });
    },
    watch(id, title, ok, bad) {   // a small progress card in the corner
      const box = h('div', { style: { position: 'fixed', right: '18px', bottom: '64px', width: '320px', zIndex: 99990, padding: '12px 14px' }, class: 'card' }); document.body.append(box);
      Jobs().watch(id, box, success => { setTimeout(() => box.remove(), success ? 1500 : 6000); if (success) ok && ok(); else bad && bad(); });
    }
  };
  Apps.register('archiver', {
    name: '7-Zip Archives', keywords: '7zip 7z rar tar gz archive extract compress unzip', icon: () => ti('#64748b', '#1e293b', '🗜'), width: 720, height: 560,
    launch(win, args) {
      const m = h('div', { class: 'tool' }); win.body.append(m); let file = args && args.path, pass = '';
      win.onargs = a => { if (a && a.path) { file = a.path; draw(); } };
      async function draw() {
        m.innerHTML = '';
        if (!file) { m.append(h('h2', { style: { margin: '0 0 8px' }, text: '7-Zip Archives' }), h('div', { class: 'muted', style: { marginBottom: '14px' }, text: 'Open 7z, rar, tar, gz, iso and more. In Files you can also right-click → Extract with 7-Zip or Compress with 7-Zip.' }),
          h('button', { class: 'btn primary', text: 'Open an archive…', onclick: async () => { const p = await Tri.filePicker({ title: 'Open an archive', host: win.body, start: '/Users/' + me() + '/Downloads', filter: [...ARCH, 'zip'] }); if (p) { file = p; draw(); } } })); return; }
        Tri.WM.setTitle(win, baseName(file) + ' — 7-Zip');
        if (!(await TriArchive.ensure(win.body))) { m.append(h('div', { class: 'muted', text: '7-Zip is not installed.' })); return; }
        m.append(h('div', { class: 'muted', text: 'Reading…' }));
        const r = await api('/api/v299/archive', { action: 'list', path: file, password: pass }); m.innerHTML = '';
        m.append(h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '12px' } }, h('div', { style: { flex: 1 } }, h('b', { style: { fontSize: '17px' }, text: baseName(file) }), h('div', { class: 'small muted', text: r.ok ? `${r.count} items · ${fmtSize(r.items.reduce((a, x) => a + x.size, 0))} unpacked` : '' })),
          h('button', { class: 'btn primary', text: 'Extract all', onclick: () => TriArchive.extract(file, win.body, pass || undefined) })));
        if (!r.ok) { m.append(h('div', { class: 'card', style: { padding: '14px' } }, h('div', { text: r.error }), r.needPassword ? h('button', { class: 'btn', style: { marginTop: '10px' }, text: 'Enter password', onclick: async () => { pass = await Tri.promptBox('Archive password', '', win.body, 'Type the archive password') || ''; draw(); } }) : '')); return; }
        m.append(h('div', { class: 'arc-list' }, r.items.slice(0, 2000).map(x => h('div', {}, h('span', { text: (x.dir ? '📁 ' : '📄 ') + x.path }), h('span', { class: 'muted', text: x.dir ? '' : fmtSize(x.size) })))));
      }
      draw();
    }
  });
  Tri.fileApps && Tri.fileApps.add('archiver', ARCH, { label: '7-Zip Archives', primary: true });

  // ==================================================================== 5. USB formatter
  Apps.register('usbformat', {
    name: 'USB Formatter', keywords: 'usb format pendrive stick exfat fat32 ntfs ext4 erase drive', icon: () => ti('#ef4444', '#7f1d1d', '💾'), width: 640, height: 600, single: true,
    launch(win) {
      const m = h('div', { class: 'tool' }); win.body.append(m); let pick = null;
      async function draw() {
        m.innerHTML = ''; m.append(h('h2', { style: { margin: '0 0 6px' }, text: 'USB Formatter' }), h('div', { class: 'muted small', style: { marginBottom: '14px', lineHeight: 1.6 }, text: 'Only removable USB drives are listed. Your PC\'s own drives (C: and D:), the TrimangeesOS stick and the drive your files are saved on never appear here.' }));
        const r = await api('/api/v299/usb').catch(() => ({}));
        if (!r.supported) { m.append(h('div', { class: 'card', html: '<b>PC and VirtualBox editions only</b><div class="small muted">Formatting needs the Linux system underneath.</div>' })); return; }
        if (!r.disks.length) { m.append(h('div', { class: 'card', html: '<b>No USB drives found</b><div class="small muted">Plug one in — this list updates by itself.</div>' })); return; }
        if (pick && !r.disks.some(d => d.dev === pick)) pick = null;
        r.disks.forEach(d => m.append(h('div', { class: 'drv' + (pick === d.dev ? ' on' : ''), onclick: () => { pick = d.dev; draw(); } }, h('span', { class: 'e', text: '🔌' }),
          h('div', { style: { flex: 1 } }, h('b', { text: `${d.model} — ${fmtSize(d.size)}` }), h('span', { class: 'small muted', text: d.parts.length ? d.parts.map(p => `${p.label || 'no name'} (${p.fs || 'unknown'})`).join(', ') : 'Empty' })), h('input', { type: 'radio', checked: pick === d.dev }))));
        if (!pick) return;
        const d = r.disks.find(x => x.dev === pick);
        const fsSel = h('select', { class: 'input' }, [['exfat', 'exFAT — best for Windows + Mac + big files (recommended)'], ['fat32', 'FAT32 — works almost everywhere, files up to 4 GB'], ['ntfs', 'NTFS — Windows'], ['ext4', 'ext4 — Linux only']].map(([v, n]) => h('option', { value: v, text: n })));
        const lab = h('input', { class: 'input', value: 'USB', maxLength: 16 }); const conf = h('input', { class: 'input', placeholder: 'Type FORMAT here', autocomplete: 'off' });
        const go = h('button', { class: 'btn primary', style: { background: '#c4372b', borderColor: '#c4372b' }, text: 'Erase and format', disabled: true });
        conf.oninput = () => go.disabled = conf.value.trim().toUpperCase() !== 'FORMAT';
        const jb = h('div');
        m.append(h('div', { class: 'card' }, h('label', { class: 'f' }, 'Format', fsSel), h('label', { class: 'f' }, 'Name', lab),
          h('div', { style: { background: 'rgba(229,72,77,.12)', border: '1px solid rgba(229,72,77,.4)', borderRadius: '8px', padding: '10px 12px', margin: '10px 0', fontSize: '13px' }, html: `⚠ <b>Everything on ${esc(d.model)} (${fmtSize(d.size)}) will be erased.</b> This can't be undone.` }),
          h('label', { class: 'f' }, 'To confirm, type FORMAT', conf), h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '10px' } }, go), jb));
        go.onclick = () => { go.disabled = true; conf.disabled = true; Jobs().run('/api/v299/usb/format', { dev: d.dev, fs: fsSel.value, label: lab.value, confirm: conf.value }, jb, () => setTimeout(draw, 2500)); };
      }
      draw(); const iv = setInterval(() => { if (!win.el.isConnected) return clearInterval(iv); if (!m.querySelector('.job-box') && !m.querySelector('input:focus')) draw(); }, 6000); win.onclose = () => clearInterval(iv);
    }
  });

  // ==================================================================== 6. Scanner
  Apps.register('scanner', {
    name: 'Scanner', keywords: 'scanner scan document photo paper sane printer', icon: () => ti('#0ea5e9', '#0c4a6e', '🖨'), width: 700, height: 640, single: true,
    launch(win) {
      const m = h('div', { class: 'tool' }); win.body.append(m);
      async function draw() {
        m.innerHTML = ''; m.append(h('h2', { style: { margin: '0 0 12px' }, text: 'Scanner' }));
        const s = await api('/api/v299/scanner').catch(() => ({}));
        if (!s.supported) { m.append(h('div', { class: 'card', html: '<b>PC and VirtualBox editions only</b>' })); return; }
        if (!s.installed) { const jb = h('div'); m.append(h('div', { class: 'card' }, h('b', { text: 'Scanner support isn\'t installed yet' }), h('div', { class: 'small muted', style: { margin: '4px 0 10px' }, text: 'It downloads once from Ubuntu and works with most USB and network scanners (including ones in printers).' }), h('button', { class: 'btn primary', text: 'Install', onclick: e => { e.target.remove(); Jobs().run('/api/v299/scanner', { action: 'install' }, jb, ok => ok && draw()); } }), jb)); return; }
        if (!s.devices.length) { m.append(h('div', { class: 'card' }, h('b', { text: 'No scanner found' }), h('div', { class: 'small muted', style: { margin: '4px 0 10px' }, text: 'Turn it on, plug it in (or join the same Wi-Fi), then look again.' }), h('button', { class: 'btn', text: 'Look again', onclick: draw }))); return; }
        const dev = h('select', { class: 'input' }, s.devices.map(d => h('option', { value: d.id, text: d.name })));
        const mode = h('select', { class: 'input' }, [['Color', 'Colour'], ['Gray', 'Black & white (grey)'], ['Lineart', 'Text only (sharpest)']].map(([v, n]) => h('option', { value: v, text: n })));
        const dpi = h('select', { class: 'input' }, [[150, '150 — quick'], [200, '200 — documents'], [300, '300 — photos'], [600, '600 — fine detail (slow)']].map(([v, n]) => h('option', { value: v, text: n, selected: v === 200 })));
        const out = h('div'); const go = h('button', { class: 'btn primary', text: 'Scan', onclick: scan });
        m.append(h('div', { class: 'card' }, h('label', { class: 'f' }, 'Scanner', dev), h('div', { style: { display: 'flex', gap: '10px' } }, h('label', { class: 'f', style: { flex: 1 } }, 'Colour', mode), h('label', { class: 'f', style: { flex: 1 } }, 'Quality (DPI)', dpi)), h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '8px' } }, go)), out);
        async function scan() { go.disabled = true; go.textContent = 'Scanning…'; out.innerHTML = '';
          const r = await api('/api/v299/scanner', { device: dev.value, mode: mode.value, dpi: +dpi.value, user: me() }).catch(e => ({ ok: false, error: e.message })); go.disabled = false; go.textContent = 'Scan';
          if (!r.ok) { out.append(h('div', { class: 'card', style: { color: '#ff7b72' }, text: 'Scanning failed: ' + r.error })); return; }
          Bus.emit('fs:changed', r.path.replace(/\/[^/]*$/, ''));
          out.append(h('img', { class: 'preview', src: API.fileUrl ? API.fileUrl(r.path) : '/api/fs/read?path=' + encodeURIComponent(r.path) }), h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' } }, h('span', { class: 'small muted', style: { alignSelf: 'center' }, text: 'Saved to Pictures › Scans' }),
            h('button', { class: 'btn', text: 'Open', onclick: () => Tri.openFile(r.path) }), window.TriOCR ? h('button', { class: 'btn', text: '🔤 Copy text', onclick: () => TriOCR.fromFile(r.path, win.body) }) : '', h('button', { class: 'btn', text: 'Show in Files', onclick: () => Apps.open('explorer', { path: r.path.replace(/\/[^/]*$/, '') }) }))); }
      }
      draw();
    }
  });

  // ==================================================================== 7. saved snap layouts
  const layouts = () => Settings.get('savedLayouts') || [];
  async function saveLayout() {
    const A = WM.area(); const ws = WM.wins.filter(w => w.desk === WM.desk && w.state !== 'min');
    if (!ws.length) return Notify.push({ title: 'Nothing to save', body: 'Open and arrange some windows first.' });
    const name = await Tri.promptBox('Save this layout', 'Layout ' + (layouts().length + 1), undefined, 'A name for this arrangement of ' + ws.length + ' windows'); if (!name) return;
    const L = { name: name.slice(0, 40), wins: ws.map(w => ({ app: w.app, state: w.state, x: w.x / A.w, y: w.y / A.h, w: w.w / A.w, h: w.h / A.h })) };
    Settings.set('savedLayouts', [...layouts().filter(l => l.name !== L.name), L].slice(-12)); Notify.push({ title: 'Layout saved', body: `“${L.name}” — open it from the snap menu (hover the maximise button).`, silent: true });
  }
  async function applyLayout(L) {
    const A = WM.area(); const used = new Set();
    for (const s of L.wins) {
      if (!Apps.get(s.app)) continue;
      let w = WM.wins.find(x => x.app === s.app && x.desk === WM.desk && !used.has(x)); if (!w) { w = Apps.open(s.app); await new Promise(r => setTimeout(r, 250)); }
      if (!w || !w.el) continue; used.add(w); if (w.state === 'min') WM.restore(w);
      if (s.state === 'max') { WM.maximize(w); continue; }
      if (w.state === 'max') WM.restore(w);
      w.state = s.state === 'snap' ? 'snap' : 'normal'; WM.place(w, { x: Math.round(s.x * A.w), y: Math.round(s.y * A.h), w: Math.round(s.w * A.w), h: Math.round(s.h * A.h) }); WM.focus(w);
    }
    Bus.emit('wins');
  }
  if (WM.snapFlyout) { const orig = WM.snapFlyout.bind(WM); WM.snapFlyout = function (win) { orig(win); const f = document.querySelector('.snap-flyout'); if (!f) return;
    const box = h('div', { class: 'snap-saved' }); layouts().forEach(L => box.append(h('button', { onclick: () => { f.remove(); applyLayout(L); } }, '▦ ' + L.name, h('span', { class: 'x', text: '✕', title: 'Forget', onclick: e => { e.stopPropagation(); Settings.set('savedLayouts', layouts().filter(x => x.name !== L.name)); e.target.closest('button').remove(); } }))));
    box.append(h('button', { onclick: () => { f.remove(); saveLayout(); } }, '💾 Save this layout…')); f.append(box); }; }
  window.TriLayouts = { save: saveLayout, apply: applyLayout, list: layouts };

  // ==================================================================== 8. magnifier lens + on-screen keyboard
  let lens = null;
  async function toggleLens(on = !lens) {
    if (!on) { if (lens) { lens.stream.getTracks().forEach(t => t.stop()); lens.el.remove(); cancelAnimationFrame(lens.raf); lens = null; } return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop', maxFrameRate: 30 } } }); }
    catch (e) { return Notify.push({ title: 'Lens magnifier', body: 'Could not see the screen: ' + e.message + '. The full-screen magnifier (Ctrl+Alt+M) still works.' }); }
    const v = h('video', { muted: true }); v.srcObject = stream; await v.play().catch(() => {});
    const cv = h('canvas', { width: 280, height: 280 }); const el = h('div', { class: 'tri-lens' }, cv, h('i')); document.body.append(el);
    lens = { el, stream, zoom: Settings.get('lensZoom') || 2.5, mx: innerWidth / 2, my: innerHeight / 2, raf: 0 };
    const x = cv.getContext('2d');
    const loop = () => { if (!lens) return; const L = lens; const sx = v.videoWidth / innerWidth, sy = v.videoHeight / innerHeight; const span = 280 / L.zoom;
      // the lens sits beside the pointer, so it never covers (or re-magnifies) what it shows
      let lx = L.mx + 40, ly = L.my - 320; if (lx + 280 > innerWidth) lx = L.mx - 320; if (ly < 0) ly = L.my + 40; el.style.left = lx + 'px'; el.style.top = ly + 'px';
      if (v.videoWidth) { x.imageSmoothingEnabled = false; x.drawImage(v, (L.mx - span / 2) * sx, (L.my - span / 2) * sy, span * sx, span * sy, 0, 0, 280, 280); }
      L.raf = requestAnimationFrame(loop); };
    loop(); Notify.push({ title: 'Lens magnifier on', body: 'Ctrl+Alt+L turns it off. Ctrl+Alt+wheel zooms.', silent: true, timeout: 3000 });
  }
  addEventListener('mousemove', e => { if (lens) { lens.mx = e.clientX; lens.my = e.clientY; } }, true);
  addEventListener('wheel', e => { if (lens && e.ctrlKey && e.altKey) { e.preventDefault(); lens.zoom = Math.max(1.5, Math.min(8, lens.zoom + (e.deltaY < 0 ? .5 : -.5))); Settings.set('lensZoom', lens.zoom); } }, { passive: false, capture: true });

  let osk = null, lastEdit = null;
  const editable = el => el && (el.isContentEditable || (el.tagName === 'TEXTAREA') || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(el.type)));
  function deepActive() { let a = document.activeElement; try { while (a && a.tagName === 'IFRAME' && a.contentDocument) a = a.contentDocument.activeElement; } catch {} return a; }
  addEventListener('focusin', () => { const a = deepActive(); if (editable(a)) lastEdit = a; }, true);
  function typeKey(k, mods) {
    let t = deepActive(); if (!editable(t) && lastEdit && lastEdit.isConnected) { t = lastEdit; t.focus(); }
    if (!editable(t)) { if (window.__triIso !== false) api('/api/v299/xkey', k.length === 1 ? { text: k } : { key: { Backspace: 'BackSpace', Enter: 'Return', Tab: 'Tab', ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', Escape: 'Escape' }[k] || k }).catch(() => {}); return; }
    const doc = t.ownerDocument, win = doc.defaultView;
    const ev = (type) => t.dispatchEvent(new win.KeyboardEvent(type, { key: k, bubbles: true, cancelable: true, ctrlKey: !!mods.ctrl, shiftKey: !!mods.shift, altKey: !!mods.alt }));
    const go = ev('keydown'); if (!go || mods.ctrl || mods.alt) { ev('keyup'); return; }
    if (k.length === 1) doc.execCommand('insertText', false, k);
    else if (k === 'Backspace') doc.execCommand('delete'); else if (k === 'Delete') doc.execCommand('forwardDelete');
    else if (k === 'Enter') { if (t.tagName === 'INPUT') { const f = t.form; if (f) f.requestSubmit ? f.requestSubmit() : f.submit(); } else doc.execCommand('insertLineBreak') || doc.execCommand('insertText', false, '\n'); }
    else if (k === 'Tab') doc.execCommand('insertText', false, '\t');
    else if (k.startsWith('Arrow') && 'selectionStart' in t && t.selectionStart != null) { const p = t.selectionStart + (k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0); t.setSelectionRange(Math.max(0, p), Math.max(0, p)); }
    ev('keyup');
  }
  function toggleOsk(on = !osk) {
    if (!on) { if (osk) osk.remove(); osk = null; return; }
    const mods = { shift: false, caps: false, ctrl: false, alt: false };
    const ROWS = [['`1234567890-=', 'Backspace'], ['Tab', 'qwertyuiop[]\\'], ['Caps', "asdfghjkl;'", 'Enter'], ['Shift', 'zxcvbnm,./', 'Shift'], ['Ctrl', 'Alt', ' ', '←', '↑', '↓', '→']];
    const SH = { '`': '~', 1: '!', 2: '@', 3: '#', 4: '$', 5: '%', 6: '^', 7: '&', 8: '*', 9: '(', 0: ')', '-': '_', '=': '+', '[': '{', ']': '}', '\\': '|', ';': ':', "'": '"', ',': '<', '.': '>', '/': '?' };
    const el = h('div', { class: 'tri-osk' }); const body = h('div');
    const hd = h('div', { class: 'hd' }, h('span', { text: '⌨ On-screen keyboard — types where the cursor is' }), h('button', { text: '✕', title: 'Close (Ctrl+Alt+K)', onclick: () => toggleOsk(false) })); el.append(hd, body);
    const draw = () => { body.innerHTML = ''; for (const row of ROWS) { const r = h('div', { class: 'r' });
      for (const part of row) { const keys = ['Backspace', 'Tab', 'Caps', 'Enter', 'Shift', 'Ctrl', 'Alt', ' ', '←', '↑', '↓', '→'].includes(part) ? [part] : [...part];
        for (const k of keys) { const up = mods.shift !== mods.caps; const label = k === ' ' ? '' : k.length > 1 || /[←↑↓→]/.test(k) ? k : mods.shift ? (SH[k] || k.toUpperCase()) : up ? k.toUpperCase() : k;
          const cls = 'k' + (k === 'Backspace' || k === 'Enter' ? ' w2' : k === 'Tab' || k === 'Caps' || k === 'Shift' ? ' w15' : k === ' ' ? ' sp' : '') + ((k === 'Shift' && mods.shift) || (k === 'Caps' && mods.caps) || (k === 'Ctrl' && mods.ctrl) || (k === 'Alt' && mods.alt) ? ' on' : '');
          const b = h('div', { class: cls, text: label });
          b.onmousedown = e => { e.preventDefault(); e.stopPropagation();   // keep the text box focused
            if (k === 'Shift') { mods.shift = !mods.shift; return draw(); } if (k === 'Caps') { mods.caps = !mods.caps; return draw(); } if (k === 'Ctrl') { mods.ctrl = !mods.ctrl; return draw(); } if (k === 'Alt') { mods.alt = !mods.alt; return draw(); }
            const name = { '←': 'ArrowLeft', '→': 'ArrowRight', '↑': 'ArrowUp', '↓': 'ArrowDown' }[k] || (k.length > 1 ? k : label || ' ');
            typeKey(name, mods); if (mods.shift || mods.ctrl || mods.alt) { mods.shift = mods.ctrl = mods.alt = false; draw(); } };
          r.append(b); } }
      body.append(r); } };
    draw();
    hd.onmousedown = e => { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mv = ev => { el.style.left = (ev.clientX - dx) + 'px'; el.style.top = (ev.clientY - dy) + 'px'; el.style.bottom = 'auto'; el.style.transform = 'none'; }; const upF = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', upF); }; addEventListener('mousemove', mv); addEventListener('mouseup', upF); };
    document.body.append(el); osk = el;
  }
  window.TriAccess = Object.assign(window.TriAccess || {}, { lens: toggleLens, keyboard: toggleOsk });

  (window.TriSettingsPages = window.TriSettingsPages || []).push(['seekeys', 'Magnifier & keyboard', I.U.search || '', async ({ main, title, sub, row, toggle, refresh }) => {
    title('Magnifier & on-screen keyboard');
    main.append(row(I.U.search, 'Full-screen magnifier', 'Zooms the whole screen around the pointer · Ctrl+Alt+M', h('button', { class: 'btn', text: 'Turn on / off', onclick: () => window.TriAccess.magnifier && TriAccess.magnifier() })));
    main.append(row(I.U.search, 'Lens magnifier', 'A round lens beside the pointer · Ctrl+Alt+L · Ctrl+Alt+wheel zooms', h('button', { class: 'btn', text: lens ? 'Turn off' : 'Turn on', onclick: async () => { await toggleLens(); refresh(); } })));
    main.append(row('', 'On-screen keyboard', 'Type with the mouse or a touch screen · Ctrl+Alt+K', h('button', { class: 'btn', text: osk ? 'Hide' : 'Show', onclick: () => { toggleOsk(); refresh(); } })));
    main.append(row('', 'Show the keyboard when I tap a text box', 'Handy on touch screens', toggle(!!Settings.get('oskAuto'), v => Settings.set('oskAuto', v))));
  }]);
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && Settings.get('oskAuto') && editable(e.target) && !osk) setTimeout(() => toggleOsk(true), 50); }, true);

  // ==================================================================== 8b. More options: switches for things that had no off switch
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['moreopts', 'More options', I.U.settings || I.U.info || '', async ({ main, title, sub, row, toggle }) => {
    title('More options');
    const T = (key, name, desc) => main.append(row('', name, desc, toggle(Settings.get(key) !== false, v => Settings.set(key, v))));
    sub('Windows'); T('snapAssist', 'Snap assist', 'After you snap a window to one side, suggest other windows for the rest of the screen');
    sub('Files'); T('filesRestoreTabs', 'Reopen my Files tabs', 'Files opens with the tabs you had last time');
    sub('Updates'); T('ghAuto', 'Look for new versions once a day', 'Only tells you when one is on GitHub — it never installs by itself. TriUpdate → Check now always works.');
    T('extrasAuto', 'Set up PC extras by themselves', 'PC and VirtualBox editions: install the missing system parts (printers, Bluetooth …) in the background');
    sub('Stories and TriHub'); T('storyAutoRead', 'Keep reading aloud to the next page', 'In stories, reading aloud carries on page after page');
    T('storyGloss', 'Explain hard words in stories', 'Underlines science words and shows what they mean');
    T('ecoRecap', 'Evening recap', 'A short TriHub summary of your day after 7 pm');
  }]);

  // ==================================================================== 9. game mode + Game Bar (Ctrl+Alt+G)
  let game = null, bar = null, fps = 0;
  (function fpsLoop() { let n = 0, t0 = performance.now(); const f = t => { n++; if (t - t0 >= 1000) { fps = Math.round(n * 1000 / (t - t0)); n = 0; t0 = t; } requestAnimationFrame(f); }; requestAnimationFrame(f); })();
  async function setGame(on) {
    if (on && !game) {
      game = { focus: Settings.get('focus'), eff: Settings.get('efficiency'), mode: null };
      Settings.set('focus', true); if (!game.eff) Settings.set('efficiency', true);
      await fetch('/api/hw/power-mode', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'performance' }) }).catch(() => {}); Bus.emit('power:mode', 'performance');
      await api('/api/v299/gamemode', { on: true }).catch(() => {});
      document.body.append(game.badge = h('div', { class: 'tri-gamebadge', text: '🎮 Game mode' }));
      Notify.push({ title: 'Game mode on', body: 'Notifications are quiet, the PC runs at full speed and scheduled scans and backups wait. Ctrl+Alt+G for the Game Bar.', silent: true, timeout: 4000 });
    } else if (!on && game) {
      Settings.set('focus', !!game.focus); if (!game.eff) Settings.set('efficiency', false);
      await fetch('/api/hw/power-mode', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'balanced' }) }).catch(() => {}); Bus.emit('power:mode', 'balanced');
      await api('/api/v299/gamemode', { on: false }).catch(() => {}); game.badge && game.badge.remove(); game = null;
      Notify.push({ title: 'Game mode off', silent: true, timeout: 2500 });
    }
  }
  function gameBar(on = !bar) {
    if (!on) { if (bar) { bar.remove(); clearInterval(bar._iv); cancelAnimationFrame(bar._raf); } bar = null; return; }
    const perfP = h('div', { class: 'gp' }, h('h3', { text: '📊 Performance' }), h('div', { class: 'big', text: fps + ' fps' }), h('div', { class: 'rows' }));
    const modeP = h('div', { class: 'gp' }, h('h3', { text: '🎮 Game mode' }), h('div', { class: 'small', style: { color: '#aab', marginBottom: '10px', maxWidth: '240px', lineHeight: 1.5 }, text: 'Quiet notifications, best performance, no glass effects, and scheduled scans, backups and updates wait until you finish.' }),
      h('button', { class: 'btn primary', text: game ? 'Turn off' : 'Turn on', onclick: async e => { await setGame(!game); e.target.textContent = game ? 'Turn off' : 'Turn on'; } }));
    const capP = h('div', { class: 'gp' }, h('h3', { text: '📸 Capture' }), h('div', { style: { display: 'flex', gap: '8px' } },
      h('button', { class: 'btn', text: 'Screenshot', onclick: () => { gameBar(false); setTimeout(() => window.TriSnip ? TriSnip.start('full') : Apps.open('snip'), 300); } }), h('button', { class: 'btn', text: 'Record', onclick: () => { gameBar(false); Apps.open('screenrec'); } })));
    const padP = h('div', { class: 'gp' }, h('h3', { text: '🕹 Controller test' }), h('div', { class: 'pads small', style: { color: '#aab' }, text: 'Press a button on a controller…' }));
    bar = h('div', { class: 'tri-game', onclick: e => { if (e.target === bar) gameBar(false); } }, perfP, modeP, capP, padP, h('button', { class: 'btn close', text: '✕  Esc', onclick: () => gameBar(false) }));
    document.body.append(bar);
    const upd = async () => { const p = await perf(); perfP.querySelector('.big').textContent = fps + ' fps'; if (!p) return; const hot = p.temps.length ? Math.max(...p.temps.map(t => t.c)) : null;
      perfP.querySelector('.rows').innerHTML = [['CPU', p.cpu + '%'], ['Memory', Math.round((1 - p.mem.avail / p.mem.total) * 100) + '%'], ['Temperature', hot != null ? hot + ' °C' : '—'], ['Network', '↓ ' + rate(p.net.down)]].map(([a, b]) => `<div class="row2"><span>${a}</span><b>${b}</b></div>`).join(''); };
    upd(); bar._iv = setInterval(upd, 1000);
    const padLoop = () => { if (!bar) return; const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); const box = padP.querySelector('.pads');
      if (pads.length) { box.innerHTML = ''; for (const g of pads.slice(0, 2)) { box.append(h('div', { style: { color: '#eef', fontSize: '12px', margin: '6px 0 2px' }, text: g.id.slice(0, 40) }), h('div', { class: 'pad' }, g.buttons.slice(0, 16).map((b, i) => h('i', { class: b.pressed ? 'on' : '', text: i }))),
        h('div', { class: 'axes' }, [0, 2].filter(a => g.axes.length > a + 1).map(a => h('div', { class: 'stick' }, h('b', { style: { left: (50 + g.axes[a] * 42) + '%', top: (50 + g.axes[a + 1] * 42) + '%' } }))))); } }
      bar._raf = requestAnimationFrame(padLoop); };
    padLoop();
  }
  window.TriGame = { bar: gameBar, set: setGame, get on() { return !!game; } };

  // ==================================================================== keys + Files menu
  addEventListener('keydown', e => {
    if (!me()) return;
    const k = (e.key || '').toLowerCase();
    if (e.ctrlKey && e.altKey && !e.shiftKey && k === 'g' || e.metaKey && k === 'g') { e.preventDefault(); e.stopPropagation(); gameBar(); }
    else if (e.ctrlKey && e.altKey && k === 'l') { e.preventDefault(); e.stopPropagation(); toggleLens(); }
    else if (e.ctrlKey && e.altKey && k === 'k') { e.preventDefault(); e.stopPropagation(); toggleOsk(); }
    else if (e.key === 'Escape' && bar) { e.preventDefault(); gameBar(false); }
  }, true);
  // Files' right-click menu asks this for extra entries (see apps-files.js)
  window.TriFilesExtra = (window.TriFilesExtra || []).concat([(p, it, sel) => {
    const many = sel && sel.size > 1 && sel.has(p) ? [...sel] : [p];
    const out = [];
    if (!it.dir && TriArchive.isArchive(p)) out.push({ label: 'Extract with 7-Zip', icon: I.U.zip, run: () => TriArchive.extract(p) }, { label: 'Open in 7-Zip', icon: I.U.zip, run: () => Apps.open('archiver', { path: p }) });
    out.push({ label: 'Compress with 7-Zip…', icon: I.U.zip, run: () => TriArchive.compress(many) });
    return out;
  }]);
})();
