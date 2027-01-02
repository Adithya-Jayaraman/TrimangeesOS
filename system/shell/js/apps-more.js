// TrimangeesOS Max 1.2 — TriMeet, TriCode, Sound Recorder, Camera, Cloud Atlas, Hail Sweep, Cloud Climb
(function () {
  const { $$, h, esc, joinPath, baseName, Settings, Bus, Notify, menu, WM, Apps, promptBox, confirmBox, filePicker, debounce } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const FAMILY = [{ name: 'Adithya', color: '#ff8a3d' }, { name: 'Tarun', color: '#3d9bff' }, { name: 'Arjun', color: '#36c98e' }];
  const stamp = () => { const d = new Date(); return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 8).replace(/:/g, '.')}`; };
  async function ensureDir(p) { if (!(await API.exists(p))) await API.mkdir(p); }

  // ---------- new icons ----------
  let n = 0; const gr = (c, x2 = 1, y2 = 1) => { const id = 'm' + (++n); return [id, `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${c.map((s, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient>`]; };
  const sv = (inner, defs = '') => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${inner}</svg>`;
  Object.assign(I.A, {
    meet: () => { const [a, d] = gr(['#2bd4c9', '#2a7fff']); return sv(`<rect x="4" y="12" width="28" height="24" rx="6" fill="url(#${a})"/><path d="M32 21l11-6v18l-11-6z" fill="#1d4f9a"/><circle cx="14" cy="22" r="3" fill="#fff"/><circle cx="22" cy="22" r="3" fill="#fff" opacity=".8"/><path d="M9 31c1-3 3-4 5-4s4 1 5 4M17 31c1-3 3-4 5-4s4 1 5 4" fill="none" stroke="#fff" stroke-width="2"/>`, d); },
    code: () => { const [a, d] = gr(['#2b3245', '#141824'], 0, 1); return sv(`<rect x="5" y="7" width="38" height="34" rx="7" fill="url(#${a})"/><path d="M18 18l-6 6 6 6M30 18l6 6-6 6" fill="none" stroke="#5cf2a8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 15l-4 18" stroke="#ff8a3d" stroke-width="3" stroke-linecap="round"/>`, d); },
    recorder: () => { const [a, d] = gr(['#ff6a88', '#e0344d']); return sv(`<circle cx="24" cy="24" r="19" fill="url(#${a})"/><rect x="19" y="11" width="10" height="17" rx="5" fill="#fff"/><path d="M15 23a9 9 0 0 0 18 0M24 32v5M19 37h10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`, d); },
    camera: () => { const [a, d] = gr(['#5d6680', '#2b3245'], 0, 1); return sv(`<path d="M8 15h7l3-5h12l3 5h7a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3z" fill="url(#${a})"/><circle cx="24" cy="27" r="9" fill="#1a1f2e"/><circle cx="24" cy="27" r="6" fill="#3d9bff"/><circle cx="22" cy="25" r="2" fill="#fff" opacity=".8"/><circle cx="37" cy="20" r="1.8" fill="#ffb36b"/>`, d); },
    atlas: () => { const [a, d] = gr(['#3d6bff', '#7cc4ff'], 0, 1); return sv(`<rect x="8" y="5" width="32" height="38" rx="4" fill="url(#${a})"/><rect x="8" y="5" width="6" height="38" rx="3" fill="#1d3f9a"/><path d="M19 27h16a5 5 0 0 0 0-10 7 7 0 0 0-13 2 4 4 0 0 0-3 8z" fill="#fff"/><path d="M22 31l-1 4M27 31l-1 4M32 31l-1 4" stroke="#cfe6ff" stroke-width="2" stroke-linecap="round"/>`, d); },
    hail: () => { const [a, d] = gr(['#8fa3bf', '#3a4a66'], 0, 1); return sv(`<rect x="5" y="5" width="38" height="38" rx="8" fill="url(#${a})"/><g fill="#5b6c8a"><rect x="9" y="9" width="9" height="9" rx="2"/><rect x="30" y="9" width="9" height="9" rx="2"/><rect x="9" y="30" width="9" height="9" rx="2"/></g><rect x="19.5" y="19.5" width="9" height="9" rx="2" fill="#dfe9ff"/><circle cx="24" cy="24" r="3" fill="#7cc4ff"/><path d="M31 31h8v8" fill="none" stroke="#ff4f7b" stroke-width="2.4"/><path d="M33 31v-3" stroke="#ff4f7b" stroke-width="2.4"/>`, d); },
    climb: () => { const [a, d] = gr(['#ffb36b', '#ff5f6d', '#7a5cff'], 0, 1); return sv(`<rect x="5" y="5" width="38" height="38" rx="8" fill="url(#${a})"/><path d="M14 36h20a5 5 0 0 0 0-10 8 8 0 0 0-15-1 5 5 0 0 0-5 11z" fill="#fff"/><path d="M18 22h12a4 4 0 0 0 0-8 6 6 0 0 0-11 0 4 4 0 0 0-1 8z" fill="#fff" opacity=".75"/><path d="M24 12V6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`, d); }
  });

  // ---------- Firebase helper (same database as the other Trimangees apps) ----------
  const DB = 'https://mysterysolver-trimangees-default-rtdb.firebaseio.com/trimangeesMeet';
  const fb = {
    url: p => `${DB}/${p}.json`,
    async get(p) { const r = await fetch(fb.url(p)); return r.json(); },
    async put(p, v) { return fetch(fb.url(p), { method: 'PUT', body: JSON.stringify(v) }); },
    async del(p) { return fetch(fb.url(p), { method: 'DELETE' }); },
    watch(p, cb) { const es = new EventSource(fb.url(p)); const f = () => fb.get(p).then(cb).catch(() => {}); es.addEventListener('put', f); es.addEventListener('patch', f); return () => es.close(); }
  };

  // =====================================================================================
  // TriMeet — one-to-one video calls between Adithya, Tarun and Arjun (WebRTC, Firebase signalling)
  // =====================================================================================
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
  const gathered = pc => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, 4000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); });
  let ringWatch = null, ringUser = null, ringing = null;
  function watchIncoming() {
    if (API.demo || !me() || ringUser === me()) return;
    if (ringWatch) ringWatch(); ringUser = me();
    try {
      ringWatch = fb.watch('calls/' + me(), call => {
        if (!call || !call.offer || Date.now() - call.t > 60000 || ringing === call.id) return;
        ringing = call.id; Tri.sound('startup');
        Notify.push({ app: 'TriMeet', icon: I.A.meet(), title: `${call.from} is calling`, body: call.video ? 'Video call' : 'Voice call', timeout: 30000,
          actions: [{ label: 'Answer', primary: true, run: () => Apps.open('meet', { incoming: call }) }, { label: 'Decline', run: () => { fb.put('sessions/' + call.id, { declined: true }); fb.del('calls/' + me()); } }] });
      });
    } catch {}
  }
  setInterval(watchIncoming, 4000);
  Apps.register('meet', {
    name: 'TriMeet', keywords: 'meet video call voice call family webrtc', icon: () => I.A.meet(), width: 1000, height: 660,
    launch(win, args) {
      win.body.style.background = '#0b0e18';
      let pc = null, local = null, sid = null, unwatch = null, timer = null, started = 0;
      const remoteV = h('video', { autoplay: true, playsinline: true, style: { width: '100%', height: '100%', objectFit: 'cover', background: '#0b0e18' } });
      const localV = h('video', { autoplay: true, playsinline: true, muted: true, style: { position: 'absolute', right: '16px', bottom: '86px', width: '220px', height: '140px', objectFit: 'cover', borderRadius: '12px', border: '2px solid rgba(255,255,255,.25)', background: '#1b1e2a', transform: 'scaleX(-1)', display: 'none' } });
      localV.muted = true;
      const statusEl = h('div', { style: { position: 'absolute', top: '16px', left: '50%', transform: 'translateX(-50%)', padding: '6px 14px', borderRadius: '16px', background: 'rgba(0,0,0,.5)', color: '#fff', fontSize: '13px' } });
      const lobby = h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '18px', color: '#fff', background: 'radial-gradient(ellipse at 50% 30%, rgba(43,212,201,.25), transparent 60%)' } });
      const ctl = h('div', { style: { position: 'absolute', bottom: '18px', left: '50%', transform: 'translateX(-50%)', display: 'none', gap: '12px' } });
      const stage = h('div', { style: { flex: 1, position: 'relative', overflow: 'hidden' } }, remoteV, lobby, localV, statusEl, ctl);
      win.body.append(stage);
      const round = (html, bg, fn, title) => h('button', { title, style: { width: '52px', height: '52px', borderRadius: '50%', border: 0, background: bg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }, html: `<span style="width:22px;display:block">${html}</span>`, onclick: fn });
      const micB = round(I.U.vol, 'rgba(255,255,255,.18)', () => { const t = local && local.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; micB.style.background = t.enabled ? 'rgba(255,255,255,.18)' : '#c4372b'; micB.firstChild.innerHTML = t.enabled ? I.U.vol : I.U.mute; } }, 'Microphone');
      const camB = round(I.U.videos, 'rgba(255,255,255,.18)', () => { const t = local && local.getVideoTracks()[0]; if (t) { t.enabled = !t.enabled; camB.style.background = t.enabled ? 'rgba(255,255,255,.18)' : '#c4372b'; } }, 'Camera');
      ctl.append(micB, camB, round(I.U.close, '#d93a2b', () => hangup(true), 'Hang up'));
      const setStatus = t => { statusEl.textContent = t; statusEl.style.display = t ? '' : 'none'; };
      function drawLobby() {
        lobby.innerHTML = ''; lobby.style.display = 'flex'; ctl.style.display = 'none'; localV.style.display = 'none'; setStatus('');
        lobby.append(h('div', { html: I.A.meet(), style: { width: '72px' } }), h('div', { style: { fontSize: '26px', fontWeight: 600 }, text: 'TriMeet' }), h('div', { style: { opacity: .7 }, text: 'Call your family — the other person needs TrimangeesOS Max open.' }));
        const row = h('div', { style: { display: 'flex', gap: '16px', marginTop: '10px' } });
        FAMILY.filter(f => f.name !== me()).forEach(f => row.append(h('div', { style: { width: '200px', padding: '20px', borderRadius: '16px', background: 'rgba(255,255,255,.07)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' } },
          h('div', { class: 'avatar', style: { '--c': f.color, width: '72px', height: '72px', fontSize: '28px' }, text: f.name[0] }), h('b', { text: f.name }),
          h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn primary', html: I.U.videos + 'Video', onclick: () => call(f.name, true) }), h('button', { class: 'btn', html: I.U.vol + 'Voice', onclick: () => call(f.name, false) })))));
        lobby.append(row);
        if (API.demo) lobby.append(h('div', { class: 'small', style: { opacity: .6 }, text: 'Calls work in the TrimangeesOS Max app, not the web preview.' }));
      }
      async function media(video) {
        local = await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { width: 1280, height: 720 } : false });
        localV.srcObject = local; localV.style.display = video ? 'block' : 'none';
      }
      function makePc() {
        pc = new RTCPeerConnection(ICE);
        local.getTracks().forEach(t => pc.addTrack(t, local));
        pc.ontrack = e => { remoteV.srcObject = e.streams[0]; };
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'connected') { started = Date.now(); lobby.style.display = 'none'; timer = setInterval(() => { const s = (Date.now() - started) / 1000 | 0; setStatus(`${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`); }, 1000); }
          if (['failed', 'disconnected'].includes(pc.connectionState)) { setStatus('Connection lost'); setTimeout(() => hangup(false), 2500); }
        };
      }
      function inCall(name, text) { lobby.innerHTML = ''; lobby.append(h('div', { class: 'avatar', style: { '--c': (FAMILY.find(f => f.name === name) || {}).color, width: '110px', height: '110px', fontSize: '44px' }, text: name[0] }), h('div', { style: { fontSize: '22px', fontWeight: 600 }, text: name }), h('div', { style: { opacity: .75 }, text })); ctl.style.display = 'flex'; WM.setTitle(win, 'TriMeet — ' + name); }
      async function call(to, video) {
        try { await media(video); } catch (e) { return Notify.push({ title: 'No camera or microphone', body: e.message }); }
        makePc(); sid = me() + '-' + Date.now(); inCall(to, 'Calling…');
        const offer = await pc.createOffer(); await pc.setLocalDescription(offer); await gathered(pc);
        try { await fb.put('calls/' + to, { from: me(), id: sid, video, t: Date.now(), offer: pc.localDescription.sdp }); } catch { setStatus('No internet'); return; }
        const giveUp = setTimeout(() => { if (pc && pc.connectionState !== 'connected') { inCall(to, 'No answer'); fb.del('calls/' + to); setTimeout(() => hangup(false), 2000); } }, 45000);
        unwatch = fb.watch('sessions/' + sid, async s => {
          if (!s || !pc) return;
          if (s.declined) { clearTimeout(giveUp); inCall(to, 'Declined'); setTimeout(() => hangup(false), 2000); }
          else if (s.hangup) { clearTimeout(giveUp); hangup(false); }
          else if (s.answer && !pc.currentRemoteDescription) { clearTimeout(giveUp); inCall(to, 'Connecting…'); await pc.setRemoteDescription({ type: 'answer', sdp: s.answer }); }
        });
      }
      async function answer(c) {
        sid = c.id;
        try { await media(c.video); } catch (e) { return Notify.push({ title: 'No camera or microphone', body: e.message }); }
        makePc(); inCall(c.from, 'Connecting…');
        await pc.setRemoteDescription({ type: 'offer', sdp: c.offer });
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans); await gathered(pc);
        await fb.put('sessions/' + sid, { answer: pc.localDescription.sdp }); fb.del('calls/' + me());
        unwatch = fb.watch('sessions/' + sid, s => { if (s && s.hangup) hangup(false); });
      }
      function hangup(tell) {
        if (tell && sid) fb.put('sessions/' + sid + '/hangup', true).catch(() => {});
        clearInterval(timer); if (unwatch) unwatch(); unwatch = null;
        if (pc) pc.close(); pc = null; if (local) local.getTracks().forEach(t => t.stop()); local = null; remoteV.srcObject = null; sid = null;
        WM.setTitle(win, 'TriMeet'); if (win.el.isConnected) drawLobby();
      }
      win.onclose = () => hangup(true);
      win.onargs = a => { if (a.incoming) answer(a.incoming); else if (a.call) call(a.call, a.video !== false); };
      drawLobby(); if (args.incoming) answer(args.incoming); else if (args.call) setTimeout(() => call(args.call, args.video !== false), 300);   // 2.9: ChatTrimangees starts calls
    }
  });

  // =====================================================================================
  // TriCode — HTML / CSS / JS editor with live preview
  // =====================================================================================
  const STARTER = { html: '<h1>Hello from TriCode</h1>\n<p>Edit the HTML, CSS and JS — the preview updates by itself.</p>\n<button id="b">Click me</button>', css: 'html, body { min-height: 100%; margin: 0; }\nbody { font-family: Inter, sans-serif; box-sizing: border-box; min-height: 100vh; background: linear-gradient(160deg,#1b2a55,#ff8a3d); color: white; padding: 30px; }\nbutton { padding: 10px 18px; border: 0; border-radius: 8px; font-size: 16px; }', js: "document.getElementById('b').onclick = () => alert('It works!');" };
  const joinDoc = c => `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${esc(c.title || 'TriCode page')}</title>\n<style>\n${c.css}\n</style>\n</head>\n<body>\n${c.html}\n<script>\n${c.js}\n<\/script>\n</body>\n</html>\n`;
  function splitDoc(t) {
    const css = [...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1].trim()).join('\n');
    const js = [...t.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].trim()).join('\n');
    const body = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(t) || [, t])[1].replace(/<script(?![^>]*src)[^>]*>[\s\S]*?<\/script>/gi, '').trim();
    return { html: body, css, js, title: (/<title>([^<]*)<\/title>/i.exec(t) || [])[1] };
  }
  Apps.register('code', {
    name: 'TriCode', keywords: 'code editor html css javascript programming ide', icon: () => I.A.code(), width: 1180, height: 720,
    launch(win, args) {
      let code = { ...STARTER }, tab = 'html', path = null, dirty = false;
      const ta = h('textarea', { spellcheck: false, style: { flex: 1, resize: 'none', border: 0, outline: 'none', background: '#0f1320', color: '#e6e9f2', padding: '14px 16px', font: '13.5px/1.6 "Cascadia Code","JetBrains Mono",Consolas,monospace', tabSize: 2 } });
      const tabs = h('div', { style: { display: 'flex', gap: '2px', padding: '6px 8px 0', background: '#161b2b' } });
      const frame = h('iframe', { sandbox: 'allow-scripts allow-modals allow-forms', style: { flex: 1, border: 0, background: '#fff' } });
      const cons = h('div', { style: { height: '110px', overflowY: 'auto', background: '#0b0e18', color: '#9fe7c9', font: '12px/1.5 Consolas, monospace', padding: '6px 10px', borderTop: '1px solid var(--border)', userSelect: 'text' } });
      const tb = h('div', { class: 'toolbar' },
        h('button', { class: 'tbb', html: I.U.newfile + 'New', onclick: () => { code = { ...STARTER }; path = null; dirty = false; show(); run(); title(); } }),
        h('button', { class: 'tbb', html: I.U.open + 'Open', onclick: async () => { const p = await filePicker({ host: win.body, start: `/Users/${me()}/Documents`, filter: ['html', 'htm'] }); if (p) open(p); } }),
        h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save() }),
        h('button', { class: 'tbb', html: I.U.sparkle + 'Starter projects', onclick: () => templates() }),
        h('button', { class: 'tbb lesson-btn', html: '🎓 Lessons', onclick: () => lessons() }), h('div', { class: 'sep' }),
        h('button', { class: 'tbb', html: I.U.play + 'Run', onclick: run }),
        h('button', { class: 'tbb', html: I.A.browser() + 'Open in browser', onclick: async () => { if (await save()) Apps.open('browser', { url: API.url(path), title: baseName(path) }); } }),
        h('button', { class: 'tbb', html: I.A.store() + 'Install as app', onclick: async () => { const n = await promptBox('App name', code.title || 'My app', win.body); if (!n) return; code.title = n; const f = await TriStoreAPI.install(n, n.replace(/[^\w\- ]/g, '') + '.html', joinDoc(code)); Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: n + ' installed', actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + f) }] }); } }));
      win.body.append(tb, h('div', { class: 'split' }, h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 } }, tabs, ta), h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, borderLeft: '1px solid var(--border)' } }, frame, cons)));
      const title = () => WM.setTitle(win, (dirty ? '• ' : '') + (path ? baseName(path) : 'Untitled.html') + ' — TriCode');
      function show() { tabs.innerHTML = ''; ['html', 'css', 'js'].forEach(t => tabs.append(h('button', { style: { padding: '6px 16px', border: 0, borderRadius: '6px 6px 0 0', background: t === tab ? '#0f1320' : 'transparent', color: t === tab ? '#fff' : '#8a93ab', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }, text: t.toUpperCase(), onclick: () => { tab = t; show(); } }))); ta.value = code[tab]; }
      const logHook = `<script>(()=>{const s=(t,a)=>parent.postMessage({tricode:1,t,m:a.map(x=>{try{return typeof x==='object'?JSON.stringify(x):String(x)}catch{return String(x)}}).join(' ')},'*');['log','warn','error'].forEach(k=>{const o=console[k];console[k]=(...a)=>{s(k,a);o(...a)}});addEventListener('error',e=>s('error',[e.message+' (line '+e.lineno+')']))})()<\/script>`;
      const domHook = `<script>(()=>{const send=()=>{try{parent.postMessage({tricode:1,t:'dom',m:(document.body?document.body.innerText:'').slice(0,3000),n:document.querySelectorAll('li').length},'*')}catch(e){}};addEventListener('load',()=>setTimeout(send,250));addEventListener('click',()=>setTimeout(send,80),true);addEventListener('input',()=>setTimeout(send,80),true);addEventListener('change',()=>setTimeout(send,80),true);setInterval(send,1500)})()<\/script>`;
      let lastDom = { text: '', li: 0 }, logs = [], lessonPanel = null;
      function run() { cons.innerHTML = ''; logs = []; frame.srcdoc = joinDoc(code).replace('<head>', '<head>' + logHook + domHook); }
      function lessons() {
        if (lessonPanel) { lessonPanel.el.remove(); lessonPanel = null; return; }
        const L = window.TriLessons || []; let i = Math.min(Settings.get('lessonAt') || 0, L.length - 1); const done = new Set(Settings.get('lessonsDone') || []);
        const el = h('div', { class: 'lesson-panel' }); win.body.append(el);
        const api = { el, check() {} }; lessonPanel = api;
        function draw() {
          const l = L[i]; el.innerHTML = ''; Settings.set('lessonAt', i);
          const st = h('div', { class: 'lesson-status' });
          el.append(h('div', { class: 'lesson-top' }, h('b', { text: `🎓 Lesson ${i + 1} of ${L.length}` }), h('button', { class: 'tbb', text: '✕', title: 'Close lessons', onclick: () => lessons() })),
            h('div', { class: 'lesson-dots' }, L.map((x, k) => h('span', { class: (k === i ? 'on ' : '') + (done.has(k) ? 'done' : ''), title: x.title, onclick: () => { i = k; draw(); } }))),
            h('h3', { text: l.title }), h('div', { class: 'lesson-body', html: l.body }),
            h('div', { class: 'lesson-goal', html: '<b>Your goal:</b> ' + l.goal }), st,
            h('div', { class: 'lesson-btns' },
              h('button', { class: 'btn', text: 'Load starter code', onclick: async () => { if (dirty && !(await Tri.confirmBox('Replace your code?', 'The lesson starter will replace what is in the editor.', win.body, 'Replace'))) return; code = { html: l.start.html || '', css: l.start.css || '', js: l.start.js || '', title: l.title }; path = null; dirty = false; tab = l.tab || 'html'; show(); run(); title(); } }),
              h('button', { class: 'btn', text: '💡 Hint', onclick: e => { const hn = el.querySelector('.lesson-hint'); if (hn) hn.remove(); else e.target.closest('.lesson-btns').after(h('div', { class: 'lesson-hint', html: l.hint })); } })),
            h('div', { class: 'lesson-nav' }, h('button', { class: 'btn', text: '‹ Back', disabled: i === 0, onclick: () => { i--; draw(); } }), h('button', { class: 'btn primary next', text: i === L.length - 1 ? 'Finish 🎉' : 'Next lesson ›', disabled: !done.has(i), onclick: () => { if (i < L.length - 1) { i++; draw(); } else { Notify.push({ app: 'TriCode', icon: I.A.code(), title: '🎉 You finished all the TriCode lessons!', body: 'You built ' + L.length + ' little apps. Try the Starter projects next.' }); lessons(); } } })));
          api.check = () => {
            let ok = false; try { ok = !!l.check({ html: code.html || '', css: code.css || '', js: code.js || '', text: lastDom.text, li: lastDom.li, logs }); } catch {}
            st.className = 'lesson-status ' + (ok ? 'ok' : '');
            st.textContent = ok ? '✅ ' + (l.yay || 'You did it!') : '⏳ Not yet — keep going. It checks by itself every time your page runs.';
            if (ok && !done.has(i)) { done.add(i); Settings.set('lessonsDone', [...done]); window.TriEco && TriEco.log({ app: 'tricode', kind: 'lesson', title: 'Finished lesson ' + (i + 1) + ': ' + l.title, n: done.size }); el.querySelector('.next').disabled = false; el.querySelectorAll('.lesson-dots span')[i].classList.add('done'); }
          };
          api.check();
        }
        if (!L.length) el.append(h('div', { text: 'No lessons found.' })); else draw();
      }
      async function templates() {
        let pick = null; const T = TriCodeKids.templates;
        const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', width: '520px' } }, T.map(t => h('div', { class: 'newtile', style: { alignItems: 'flex-start' }, onclick: e => { pick = t; e.currentTarget.closest('.dialog').querySelector('.dfoot .btn').click(); } }, h('div', {}, h('b', { text: t[0] }), h('small', { text: t[1] })))));
        await Tri.dialog({ title: 'Start from a ready-made project', host: win.body, body: h('div', {}, h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: 'Each one works straight away. Read the comments (lines starting with //) and change things to see what happens!' }), grid), buttons: [{ label: 'Cancel', value: null }] });
        if (!pick) return; if (dirty && !(await Tri.confirmBox('Replace what you have?', 'Your unsaved changes will be lost.', win.body, 'Replace'))) return;
        code = { ...pick[2], title: pick[0] }; path = null; dirty = false; tab = 'js'; show(); run(); title();
      }
      const onMsg0 = e => { if (e.source === frame.contentWindow && e.data && e.data.tricode && e.data.t === 'dom') { lastDom = { text: e.data.m || '', li: e.data.n || 0 }; lessonPanel && lessonPanel.check(); return true; } if (e.source === frame.contentWindow && e.data && e.data.tricode && e.data.t === 'log') logs.push(e.data.m); };
      const onMsg = e => { if (onMsg0(e)) return; if (e.source === frame.contentWindow && e.data && e.data.tricode && e.data.t === 'error') { const x = TriCodeKids.explain(e.data.m || ''); if (x) setTimeout(() => cons.append(h('div', { style: { color: '#ffd27a', paddingLeft: '14px' }, text: '💡 ' + x })), 0); }
        if (e.source === frame.contentWindow && e.data && e.data.tricode) cons.append(h('div', { style: { color: e.data.t === 'error' ? '#ff8a8a' : e.data.t === 'warn' ? '#ffd27a' : '#9fe7c9' }, text: '› ' + e.data.m })), cons.scrollTop = cons.scrollHeight; };
      addEventListener('message', onMsg); win.onclose = () => removeEventListener('message', onMsg);
      const autoRun = debounce(run, 700);
      ta.addEventListener('input', () => { code[tab] = ta.value; if (!dirty) { dirty = true; title(); } autoRun(); });
      ta.addEventListener('keydown', e => {
        if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
        if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); run(); }
      });
      async function save() {
        if (!path) { const dir = `/Users/${me()}/Documents/Code`; await ensureDir(dir); const p = await filePicker({ mode: 'save', name: 'My page.html', host: win.body, start: dir }); if (!p) return false; path = /\.html?$/i.test(p) ? p : p + '.html'; }
        await API.write(path, joinDoc(code)); dirty = false; title(); Bus.emit('fs:changed'); return true;
      }
      async function open(p) { code = splitDoc(await API.readText(p)); path = p; dirty = false; tab = 'html'; show(); run(); title(); }
      show(); run(); title(); if (args.path) open(args.path);
    }
  });

  // =====================================================================================
  // Sound Recorder
  // =====================================================================================
  Apps.register('recorder', {
    name: 'Sound Recorder', keywords: 'recorder voice microphone audio record', icon: () => I.A.recorder(), width: 640, height: 520, single: true,
    launch(win) {
      const dir = `/Users/${me()}/Music/Recordings`; let rec = null, stream = null, chunks = [], t0 = 0, iv = null, raf = null;
      const time = h('div', { style: { fontSize: '48px', fontWeight: 600, fontVariantNumeric: 'tabular-nums', textAlign: 'center' }, text: '00:00' });
      const cv = h('canvas', { width: 560, height: 70, style: { width: '100%', height: '70px' } });
      const btn = h('button', { style: { width: '74px', height: '74px', borderRadius: '50%', border: '4px solid var(--border-2)', background: '#e0344d', cursor: 'pointer', margin: '0 auto', display: 'block', transition: 'border-radius .2s' }, onclick: () => rec ? stop() : start() });
      const list = h('div', { style: { flex: 1, overflowY: 'auto', borderTop: '1px solid var(--border)', padding: '8px' } });
      win.body.append(h('div', { style: { padding: '24px 30px 16px', display: 'flex', flexDirection: 'column', gap: '14px' } }, time, cv, btn, h('div', { class: 'muted small', style: { textAlign: 'center' }, text: 'Saved to Music › Recordings on your pendrive' })), list);
      async function start() {
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return Notify.push({ title: 'No microphone', body: e.message }); }
        chunks = []; rec = new MediaRecorder(stream); rec.ondataavailable = e => chunks.push(e.data); rec.onstop = saveRec; rec.start(250);
        t0 = Date.now(); btn.style.borderRadius = '18px'; iv = setInterval(() => { const s = (Date.now() - t0) / 1000 | 0; time.textContent = `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }, 250);
        const ac = new AudioContext(), an = ac.createAnalyser(); ac.createMediaStreamSource(stream).connect(an); an.fftSize = 256; const d = new Uint8Array(an.frequencyBinCount); const c = cv.getContext('2d');
        const draw = () => { an.getByteFrequencyData(d); c.clearRect(0, 0, 560, 70); const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent'); c.fillStyle = acc; for (let i = 0; i < 64; i++) { const v = d[i] / 255 * 66 + 2; c.fillRect(i * 8.75, 35 - v / 2, 5, v); } raf = requestAnimationFrame(draw); }; draw();
        win._ac = ac;
      }
      function stop() { rec.stop(); stream.getTracks().forEach(t => t.stop()); clearInterval(iv); cancelAnimationFrame(raf); win._ac && win._ac.close(); btn.style.borderRadius = '50%'; }
      async function saveRec() { rec = null; await ensureDir(dir); const p = `${dir}/Recording ${stamp()}.webm`; await API.write(p, new Blob(chunks, { type: 'audio/webm' })); time.textContent = '00:00'; Bus.emit('fs:changed', dir); load(); }
      async function load() {
        list.innerHTML = ''; let items = []; try { items = (await API.list(dir)).filter(i => !i.dir).sort((a, b) => b.mtime - a.mtime); } catch {}
        if (!items.length) list.append(h('div', { class: 'empty', text: 'Press the red button to record.' }));
        items.forEach(i => { const p = joinPath(dir, i.name); const a = h('audio', { controls: true, src: API.url(p), style: { height: '32px', flex: 1 } });
          list.append(h('div', { class: 'set-row', style: { minHeight: '56px', gap: '10px' } }, h('div', { style: { width: '180px', fontSize: '12px' }, text: i.name.replace('.webm', '') }), a,
            h('button', { class: 'iconbtn', html: I.U.rename, onclick: async () => { const nn = await promptBox('Rename', i.name, win.body); if (nn) { await API.rename(p, joinPath(dir, nn)); load(); } } }), h('button', { class: 'iconbtn', html: I.U.trash, onclick: async () => { await API.trash(p, me()); load(); } }))); });
      }
      load = Tri.serial(load);
      win.onclose = () => { if (rec) stop(); };
      load();
    }
  });

  // =====================================================================================
  // Camera
  // =====================================================================================
  Apps.register('camera', {
    name: 'Camera', keywords: 'camera webcam photo selfie video', icon: () => I.A.camera(), width: 900, height: 640, single: true, contentBg: false,
    launch(win) {
      win.body.style.background = '#000';
      let stream = null, mode = 'photo', rec = null, chunks = [], mirror = true, last = null;
      const v = h('video', { autoplay: true, playsinline: true, muted: true, style: { width: '100%', height: '100%', objectFit: 'contain', transform: 'scaleX(-1)' } }); v.muted = true;
      const flash = h('div', { style: { position: 'absolute', inset: 0, background: '#fff', opacity: 0, pointerEvents: 'none', transition: 'opacity .3s' } });
      const shutter = h('button', { style: { width: '66px', height: '66px', borderRadius: '50%', border: '5px solid #fff', background: 'rgba(255,255,255,.25)', cursor: 'pointer' }, onclick: () => mode === 'photo' ? snap() : (rec ? stopVid() : startVid()) });
      const thumb = h('div', { style: { width: '52px', height: '52px', borderRadius: '10px', background: '#222 center/cover', border: '2px solid #fff', cursor: 'pointer' }, onclick: () => last && Tri.openFile(last) });
      const modeB = h('div', { style: { display: 'flex', gap: '6px', background: 'rgba(0,0,0,.45)', padding: '4px', borderRadius: '18px' } });
      const drawMode = () => { modeB.innerHTML = ''; [['photo', 'Photo'], ['video', 'Video']].forEach(([m, l]) => modeB.append(h('button', { style: { border: 0, borderRadius: '14px', padding: '6px 14px', background: mode === m ? '#fff' : 'transparent', color: mode === m ? '#000' : '#fff', cursor: 'pointer' }, text: l, onclick: () => { if (!rec) { mode = m; drawMode(); shutter.style.background = m === 'video' ? '#e0344d' : 'rgba(255,255,255,.25)'; } } }))); };
      const bar = h('div', { style: { position: 'absolute', bottom: '18px', left: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '40px' } }, thumb, shutter, modeB);
      const flip = h('button', { class: 'iconbtn', style: { position: 'absolute', top: '12px', right: '12px', color: '#fff', background: 'rgba(0,0,0,.4)' }, html: I.U.rotate, title: 'Mirror', onclick: () => { mirror = !mirror; v.style.transform = mirror ? 'scaleX(-1)' : 'none'; } });
      const msg = h('div', { style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', opacity: .8 }, text: 'Starting camera…' });
      win.body.append(h('div', { style: { flex: 1, position: 'relative' } }, v, msg, flash, flip, bar)); drawMode();
      navigator.mediaDevices.getUserMedia({ video: { width: 1920, height: 1080 }, audio: true }).then(s => { stream = s; v.srcObject = s; msg.remove(); }).catch(e => { msg.textContent = 'No camera found (' + e.message + ')'; });
      async function snap() {
        if (!stream) return; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d');
        if (mirror) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0);
        flash.style.opacity = .8; setTimeout(() => flash.style.opacity = 0, 120); Tri.sound('notify');
        const dir = `/Users/${me()}/Pictures/Camera`; await ensureDir(dir); last = `${dir}/Photo ${stamp()}.png`;
        const b = await new Promise(r => c.toBlob(r, 'image/png')); await API.write(last, b); thumb.style.backgroundImage = `url(${URL.createObjectURL(b)})`; Bus.emit('fs:changed', dir);
      }
      function startVid() { chunks = []; rec = new MediaRecorder(stream); rec.ondataavailable = e => chunks.push(e.data); rec.onstop = async () => { const dir = `/Users/${me()}/Videos/Camera`; await ensureDir(dir); last = `${dir}/Video ${stamp()}.webm`; await API.write(last, new Blob(chunks, { type: 'video/webm' })); Bus.emit('fs:changed', dir); Notify.push({ app: 'Camera', icon: I.A.camera(), title: 'Video saved', body: 'Videos › Camera', silent: true }); }; rec.start(500); shutter.style.borderRadius = '18px'; }
      function stopVid() { rec.stop(); rec = null; shutter.style.borderRadius = '50%'; }
      win.onclose = () => { if (rec) stopVid(); if (stream) stream.getTracks().forEach(t => t.stop()); };
    }
  });

  // =====================================================================================
  // Cloud Atlas — cloud guide + sighting log (written for Trimangees)
  // =====================================================================================
  // 2.9.9.2: the cloud set and photos from Adithya's cloud atlas chart — [name, height, what it looks like, precipitation, spotter tip, picture, group]
  const CG = { ci: 'Cirrus (Ci)', cc: 'Cirrocumulus (Cc)', cs: 'Cirrostratus (Cs)', ac: 'Altocumulus (Ac)', as: 'Altostratus (As)', ns: 'Nimbostratus (Ns)', st: 'Stratus (St)', sc: 'Stratocumulus (Sc)', cu: 'Cumulus (Cu)', cb: 'Cumulonimbus (Cb)',
    mam: 'Mammatus (Ac, Sc, Cb)', len: 'Lenticular (Ac, As)', anv: 'Anvil (Cb)', fog: 'Fog and Mist', con: 'Contrails', acc: 'Accessory Clouds', sp: 'Other Special Forms', sun: 'Clouds at Sunset' };
  const C = (name, g, height, look, rain, tip) => [name, height, look, rain, tip, 'img:' + name.toLowerCase().replace(/ /g, '-') + '.jpg', CG[g]];
  const CLOUDS = [
    C('Cirrus fibratus', 'ci', 'High (above 6 km)', 'Fine, straight or gently curved white strands of ice, with no hooks or tufts at the ends.', 'None reaching the ground.', 'Long streaks show the direction of the high winds far above you.'),
    C('Cirrus uncinus', 'ci', 'High (above 6 km)', 'Strands shaped like commas or hooks — the classic "mares\' tails" — with a tuft at one end.', 'None.', 'Thickening hooked cirrus coming from the west often means a front is a day or so away.'),
    C('Cirrus spissatus', 'ci', 'High (above 6 km)', 'Thick, dense patches of cirrus, grey when you look towards the sun. Often left over from a storm anvil.', 'None.', 'Spissatus near the horizon after a hot day is usually the leftover top of a far-away thunderstorm.'),
    C('Cirrus castellanus', 'ci', 'High (above 6 km)', 'Cirrus with little turrets rising from a common base, like the top of a castle wall.', 'None.', 'Turrets mean the air up high is unstable — storms can be nearby.'),
    C('Cirrocumulus stratiformis', 'cc', 'High (above 6 km)', 'A sheet of tiny white grains or ripples with no shading — a "mackerel sky".', 'None.', 'Short-lived: it often changes into cirrus or cirrostratus within minutes.'),
    C('Cirrocumulus lenticularis', 'cc', 'High (above 6 km)', 'Small, smooth lens or almond shapes high in the sky, often in a row.', 'None.', 'Made by waves in the high winds, usually downwind of hills or mountains.'),
    C('Cirrocumulus cumulogenitus', 'cc', 'High (above 6 km)', 'Cirrocumulus that grew from the tops of cumulus clouds rising very high.', 'None.', 'Shows that rising air from below reached the icy levels of the sky.'),
    C('Cirrostratus nebulosus', 'cs', 'High (above 6 km)', 'A thin, even milky veil with no detail, across much of the sky. The sun shines through it.', 'None.', 'Look for a halo around the sun or moon — a sign that rain may come within 12–24 hours.'),
    C('Cirrostratus uncinus', 'cs', 'High (above 6 km)', 'A thin ice veil, here with a bright 22° halo ring around the sun. (Weather services usually call a streaky veil "cirrostratus fibratus".)', 'None.', 'A halo plus a veil that thickens and lowers is one of the classic signs of rain on the way.'),
    C('Altocumulus stratiformis', 'ac', 'Middle (2–6 km)', 'A wide sheet of rounded grey-white patches with shaded sides — bigger than cirrocumulus.', 'Rarely any.', 'Hold out your arm: each patch is about the width of three fingers. Cirrocumulus is smaller than one finger.'),
    C('Altocumulus lenticularis', 'ac', 'Middle (2–6 km)', 'Smooth lens or saucer shapes in the middle of the sky that seem to stay in one place.', 'None.', 'Air flows through them in waves — a sign of strong winds over hills.'),
    C('Altocumulus castellanus', 'ac', 'Middle (2–6 km)', 'Altocumulus with small towers rising from a shared base, like turrets.', 'Sometimes showers later.', 'Seen on a humid morning, castellanus often means thunderstorms in the afternoon.'),
    C('Altocumulus cumulogenitus', 'ac', 'Middle (2–6 km)', 'Altocumulus that spread out from the tops of growing cumulus clouds.', 'Rarely any.', 'Shows the cumulus reached a layer where they could not keep rising.'),
    C('Altostratus translucidus', 'as', 'Middle (2–6 km)', 'A grey or bluish sheet thin enough to show where the sun is, as if through frosted glass — with no halo.', 'Light rain is possible.', 'If it thickens through the day, steady rain from nimbostratus usually follows.'),
    C('Altostratus opacus', 'as', 'Middle (2–6 km)', 'A thick grey sheet that hides the sun, or shows it only as a dim, watery disc.', 'Light rain or drizzle.', 'Usually part of a rain band moving in.'),
    C('Nimbostratus', 'ns', 'Low to middle', 'A thick, dark grey layer with no clear base that hides the sun completely.', 'Long, steady rain or snow.', 'Steady rather than stormy — usually no thunder or lightning.'),
    C('Stratus nebulosus', 'st', 'Low (below 2 km)', 'A flat, featureless grey layer, like fog that is not touching the ground.', 'Drizzle.', 'Morning stratus often lifts and breaks up as the ground warms.'),
    C('Stratus fractus', 'st', 'Low (below 2 km)', 'Ragged grey shreds of low cloud, often drifting under a rain cloud.', 'Usually none by itself.', 'Under nimbostratus these shreds are called "scud" and show the rain is close.'),
    C('Stratocumulus stratiformis', 'sc', 'Low (below 2 km)', 'Lumpy grey and white patches spread in a sheet or rolls, with gaps of blue.', 'Occasionally drizzle.', 'The most common cloud on Earth.'),
    C('Stratocumulus cumulogenitus', 'sc', 'Low (below 2 km)', 'Stratocumulus made when cumulus clouds spread out sideways, often in the evening.', 'Occasionally drizzle.', 'A sign the day\'s rising air is weakening.'),
    C('Cumulus humilis', 'cu', 'Low (below 2 km)', 'Small, flat fair-weather cumulus, wider than they are tall.', 'None.', 'Fair weather — the air is too stable for them to grow.'),
    C('Cumulus mediocris', 'cu', 'Low, growing upward', 'Medium cumulus about as tall as they are wide, with bumpy tops.', 'None.', 'Watch them: humilis → mediocris → congestus is how a storm begins.'),
    C('Cumulus congestus', 'cu', 'Low, growing upward to 6 km+', 'Tall towering cumulus with hard, cauliflower tops — taller than they are wide.', 'Showers are possible.', 'If the tops start to look soft and fuzzy, it is turning into cumulonimbus — thunder may follow.'),
    C('Cumulus fractus', 'cu', 'Low (below 2 km)', 'Ragged, broken pieces of cumulus with torn edges.', 'None.', 'Often the first bits of cumulus forming in the morning, or the last bits breaking up.'),
    C('Cumulonimbus calvus', 'cb', 'Base low, top up to 12 km+', 'A storm tower whose top has just started to turn smooth and soft, with no fibres yet.', 'Heavy showers, thunder possible.', 'The first stage of a thunderstorm cloud. Go indoors when you hear thunder.'),
    C('Cumulonimbus capillatus', 'cb', 'Base low, top up to 12 km+', 'A storm cloud with a fibrous, hair-like icy top.', 'Heavy rain, hail, lightning.', 'The icy top shows a fully grown thunderstorm.'),
    C('Cumulonimbus incus', 'cb', 'Base low, top up to 12 km+', 'A giant storm cloud whose top has spread into a flat anvil (incus).', 'Heavy rain, hail, lightning, strong gusts.', 'The anvil points the way the storm is moving with the upper winds.'),
    C('Cumulonimbus mammatus', 'cb', 'Under the anvil', 'Rounded pouches hanging from the underside of a cumulonimbus anvil.', 'Often near the storm.', 'Usually seen at the back of a storm, often glowing at sunset.'),
    C('Mammatus', 'mam', 'Under altocumulus, stratocumulus or cumulonimbus', 'Rounded pouches hanging down from the base of a cloud, made by sinking pockets of cool air.', 'Usually none by itself.', 'Most dramatic under storm anvils at sunset.'),
    C('Lenticularis', 'len', 'Middle, over hills', 'Smooth lens or flying-saucer shapes, sometimes stacked, that stay still over hills and mountains.', 'None.', 'Shows strong winds forming waves over high ground — a bumpy ride for planes.'),
    C('Anvil', 'anv', 'Top of a cumulonimbus (about 10–15 km)', 'The flat, spreading top of a thunderstorm, where the storm hits the top of the lower atmosphere.', 'Heavy storms below.', 'Anvils can spread 100 km or more from the storm that made them.'),
    C('Fog', 'fog', 'At the ground', 'A cloud touching the ground, cutting visibility to less than 1 km.', 'Drizzle, or dripping trees.', 'Forms on calm, clear nights as the ground cools the air above it.'),
    C('Mist', 'fog', 'At the ground', 'Thin fog — you can still see more than 1 km through it.', 'None.', 'Often lies in valleys and over water early in the morning.'),
    C('Contrail', 'con', 'High (8–12 km)', 'Straight white lines made by aircraft, when water vapour from the engines freezes into ice.', 'None.', 'Long-lasting contrails mean the air up high is humid — cirrus may follow.'),
    C('Pileus', 'acc', 'On top of a growing cloud', 'A smooth cap or hood that forms just above a fast-rising cumulus tower.', 'None by itself.', 'Pileus shows a very strong updraft — the tower may grow into a storm.'),
    C('Virga', 'acc', 'Hanging under a cloud', 'Streaks of rain or ice falling from a cloud that dry up before they reach the ground.', 'None reaching the ground.', 'Virga can bring sudden gusts as the falling rain cools the air.'),
    C('Kelvin-Helmholtz waves', 'sp', 'Any height', 'Rows of curling waves on top of a cloud, like breaking ocean waves.', 'None.', 'Made where two layers of air slide past each other at different speeds — a sign of turbulence.'),
    C('Undulatus asperatus', 'sp', 'Low to middle', 'A wild, wavy, rough underside, like a stormy sea seen from below. (Officially "asperitas".)', 'Usually none.', 'Added to the International Cloud Atlas in 2017.'),
    C('Stratocumulus at sunset', 'sun', 'Low (below 2 km)', 'Stratocumulus lit orange and red from below by the setting sun.', 'None.', 'Low clouds catch the last light because the sun shines up at their undersides.')
  ];
  // old names (from the forecast, sightings and earlier versions) still find the right cloud
  const ALIAS = { asperitas: 'Undulatus asperatus', 'shelf cloud': 'Cumulonimbus incus', lenticular: 'Lenticularis', stratocumulus: 'Stratocumulus stratiformis', altocumulus: 'Altocumulus stratiformis', cumulus: 'Cumulus mediocris', cumulonimbus: 'Cumulonimbus incus', cirrus: 'Cirrus uncinus', cirrostratus: 'Cirrostratus nebulosus', altostratus: 'Altostratus translucidus', stratus: 'Stratus nebulosus', cirrocumulus: 'Cirrocumulus stratiformis' };
  const findCloud = name => { if (!name) return null; const n = String(name).toLowerCase(); return CLOUDS.find(c => c[0].toLowerCase() === n) || CLOUDS.find(c => c[0] === ALIAS[n]) || CLOUDS.find(c => c[0].toLowerCase().startsWith(n.split(' ')[0])) || null; };
  function cloudArt(kind) {
    if (String(kind).startsWith('img:')) return `<img src="/clouds/${kind.slice(4)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`;
    const W = '#ffffff', G = '#c9d3e8', D = '#8f9ab8';
    const puff = (x, y, s, c = W) => `<g fill="${c}"><circle cx="${x}" cy="${y}" r="${10 * s}"/><circle cx="${x + 12 * s}" cy="${y - 6 * s}" r="${13 * s}"/><circle cx="${x + 26 * s}" cy="${y}" r="${10 * s}"/><rect x="${x}" y="${y}" width="${26 * s}" height="${10 * s}"/></g>`;
    const art = {
      wisps: `<path d="M20 70c40-30 80-10 120-40M40 90c30-20 70-10 110-30M60 50c20-10 40-12 60-30" stroke="${W}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>`,
      grains: Array.from({ length: 40 }, (_, i) => `<circle cx="${20 + (i % 10) * 14 + (i / 10 | 0) % 2 * 7}" cy="${40 + (i / 10 | 0) * 12}" r="4" fill="${W}" opacity=".85"/>`).join(''),
      veil: `<rect x="0" y="20" width="180" height="70" fill="${W}" opacity=".35"/><circle cx="90" cy="55" r="28" fill="none" stroke="#ffe7a3" stroke-width="2" opacity=".8"/><circle cx="90" cy="55" r="7" fill="#fff6cc"/>`,
      puffs: [0, 1, 2, 3, 4, 5].map(i => puff(10 + (i % 3) * 55, 45 + (i / 3 | 0) * 30, .7, i % 2 ? G : W)).join(''),
      sheet: `<rect x="0" y="25" width="180" height="60" fill="${G}"/><circle cx="120" cy="55" r="12" fill="#fff" opacity=".5"/>`,
      rain: `<rect x="0" y="15" width="180" height="50" fill="${D}"/>${Array.from({ length: 18 }, (_, i) => `<path d="M${8 + i * 10} 70l-4 30" stroke="#7cc4ff" stroke-width="2"/>`).join('')}`,
      rolls: [0, 1, 2, 3].map(i => `<ellipse cx="${25 + i * 44}" cy="60" rx="26" ry="16" fill="${i % 2 ? G : '#e3e9f5'}"/>`).join(''),
      layer: `<rect x="0" y="45" width="180" height="40" fill="${G}"/><rect x="0" y="95" width="180" height="15" fill="#3a6b3a"/>`,
      heap: puff(45, 75, 1.8) + `<rect x="45" y="92" width="94" height="4" fill="${G}"/>`,
      anvil: `<path d="M50 110h80l-6-40 8-30h30c-10-8-40-14-60-12-20-2-50 4-60 12h30l8 30z" fill="${W}"/><path d="M50 110h80" stroke="${D}" stroke-width="6"/><path d="M95 110l-6 12h6l-4 10" stroke="#ffcf4a" stroke-width="2.5" fill="none"/>`,
      pouches: `<rect x="0" y="10" width="180" height="30" fill="${G}"/>${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${10 + i * 20}" cy="44" rx="10" ry="12" fill="#e7b8a8"/>`).join('')}`,
      waves: `<path d="M0 50 Q 20 20 45 50 T 90 50 T 135 50 T 180 50 V 0 H0z" fill="${D}"/><path d="M0 70 Q 25 45 50 70 T 100 70 T 150 70 T 200 70" stroke="${G}" stroke-width="4" fill="none"/>`,
      shelf: `<path d="M0 40h180v20L120 75 30 92 0 95z" fill="${D}"/><path d="M0 95l30-3 90-17" stroke="${G}" stroke-width="4" fill="none"/>`,
      lens: `<ellipse cx="90" cy="45" rx="60" ry="12" fill="${W}"/><ellipse cx="90" cy="62" rx="48" ry="9" fill="${G}"/><path d="M0 110l50-35 40 25 40-30 50 40z" fill="#4a5a7a"/>`
    }[kind];
    return `<svg viewBox="0 0 180 120" style="width:100%;height:100%"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a78d8"/><stop offset="1" stop-color="#8cc2ff"/></linearGradient></defs><rect width="180" height="120" fill="url(#sky)"/>${art}</svg>`;
  }
  window.TriClouds = { CLOUDS, cloudArt, find: findCloud, groups: CG };
  Apps.register('atlas', {
    name: 'Cloud Atlas', keywords: 'clouds cloud atlas storm spotting sky weather log', icon: () => I.A.atlas(), width: 1060, height: 700, single: true,
    launch(win, args) {
      const logFile = () => `/Users/${me()}/.tri/sky-log.json`; let log = [], tab = 'guide', sel = 0, q = '';
      const takeArgs = a => { if (a.cloud) { const i = CLOUDS.indexOf(findCloud(a.cloud)); if (i > -1) { sel = i; tab = 'guide'; } } if (a.tab) tab = a.tab; };
      takeArgs(args || {}); win.onargs = a => { takeArgs(a); draw(); main.scrollTop = 0; };
      const nav = h('div', { class: 'sidenav', style: { width: '220px' } }); const main = h('div', { style: { flex: 1, overflowY: 'auto', padding: '20px 26px' } });
      win.body.append(h('div', { class: 'split' }, nav, main));
      function drawNav() {
        nav.innerHTML = '';
        nav.append(h('div', { class: 'navi' + (tab === 'today' ? ' on' : ''), html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 18z"/></svg>' + "Today's sky", onclick: () => { tab = 'today'; draw(); } }),
          h('div', { class: 'navi' + (tab === 'log' ? ' on' : ''), html: I.U.pen + 'My sightings (' + log.length + ')', onclick: () => { tab = 'log'; draw(); } }), h('div', { class: 'navsep' }));
        CLOUDS.forEach((c, i) => { if (!i || CLOUDS[i - 1][6] !== c[6]) nav.append(h('div', { class: 'small muted', style: { padding: '10px 12px 2px', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '.4px' }, text: c[6] })); nav.append(h('div', { class: 'navi' + (tab === 'guide' && sel === i ? ' on' : ''), text: c[0], onclick: () => { tab = 'guide'; sel = i; draw(); } })); });
      }
      async function draw() {
        drawNav(); main.innerHTML = '';
        if (tab === 'today') {
          const w = window.TriWeather && TriWeather.get(); const city = (Settings.get('city') || {}).name || '';
          main.append(h('h1', { class: 'pgtitle', style: { margin: '0 0 4px' }, text: "Today's sky" }), h('div', { class: 'muted', style: { marginBottom: '14px' }, text: `What the forecast for ${city} says you might see. Tap a cloud to learn how to spot it, then log it when you do.` }));
          if (!w) { main.append(h('div', { class: 'card', style: { padding: '18px' }, text: 'Loading the forecast… (needs the internet)' })); TriWeather.load().then(() => tab === 'today' && draw()); return; }
          const panel = h('div', { class: 'sky-atlas' }); panel.append(TriSky.cards(w)); main.append(panel);
          const f = TriSky.forecast(w);
          if (f && f.list.length) main.append(h('div', { style: { display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' } }, f.list.slice(0, 3).map(c => h('button', { class: 'btn', html: I.U.plus + 'I saw ' + c.name, onclick: () => addLog(c.name) }))));
          main.append(h('div', { class: 'small muted', style: { marginTop: '14px', lineHeight: 1.6 }, text: 'How it works: the forecast gives cloud cover at three heights (low, middle, high), storm energy (CAPE), rain, mist and gusts for every hour. Each cloud type has its own rule — for example lots of high cloud with a clear low sky means cirrus. Real skies can still surprise you, which is why your sightings matter.' }));
          return;
        }
        if (tab === 'guide') {
          const c = CLOUDS[sel]; const seen = log.filter(l => l.cloud === c[0]).length;
          main.append(h('div', { style: { display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' } },
            h('div', { style: { width: '360px', height: '240px', borderRadius: '14px', overflow: 'hidden', flex: 'none', boxShadow: 'var(--shadow)' }, html: cloudArt(c[5]) }),
            h('div', { style: { flex: 1, minWidth: '260px' } }, h('h1', { class: 'pgtitle', style: { margin: '0 0 6px' }, text: c[0] }), h('div', { class: 'muted', text: (c[6] ? c[6] + ' · ' : '') + c[1] }),
              h('p', { style: { fontSize: '15px', lineHeight: 1.6 }, text: c[2] }),
              h('div', { class: 'card', style: { padding: '12px 14px', marginBottom: '8px' } }, h('b', { text: 'Precipitation  ' }), h('span', { text: c[3] })),
              h('div', { class: 'card', style: { padding: '12px 14px', marginBottom: '14px', borderLeft: '4px solid var(--accent)' } }, h('b', { text: 'Spotter tip  ' }), h('span', { text: c[4] })),
              h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, h('button', { class: 'btn primary', html: I.U.plus + 'I saw this', onclick: () => addLog(c[0]) }), h('span', { class: 'muted small', text: seen ? `You've logged it ${seen} time${seen > 1 ? 's' : ''}` : 'Not logged yet' })))));
          main.append(h('div', { class: 'subt', text: 'All clouds' }));
          const g = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' } });
          CLOUDS.forEach((x, i) => g.append(h('div', { style: { borderRadius: '10px', overflow: 'hidden', cursor: 'pointer', border: '2px solid ' + (i === sel ? 'var(--accent)' : 'transparent') }, onclick: () => { sel = i; draw(); main.scrollTop = 0; } }, h('div', { style: { height: '86px' }, html: cloudArt(x[5]) }), h('div', { style: { padding: '6px 8px', fontSize: '12px', background: 'var(--panel-2)' }, text: x[0] }))));
          main.append(g);
        } else {
          const counts = {}; log.forEach(l => counts[l.cloud] = (counts[l.cloud] || 0) + 1);
          main.append(h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, h('h1', { class: 'pgtitle', style: { margin: 0 }, text: 'My sightings' }), h('button', { class: 'btn primary', html: I.U.plus + 'Log a sighting', onclick: () => addLog() })),
            h('div', { class: 'muted', style: { margin: '6px 0 16px' }, text: `${log.length} sightings · ${Object.keys(counts).length} of ${CLOUDS.length} cloud types spotted` }),
            h('div', { class: 'bar', style: { height: '8px', marginBottom: '18px' } }, h('i', { style: { width: (Object.keys(counts).length / CLOUDS.length * 100) + '%' } })));
          const search = h('input', { class: 'input', placeholder: 'Search notes', value: q, style: { width: '260px', marginBottom: '12px' }, oninput: e => { q = e.target.value; drawList(); } });
          const list = h('div'); main.append(search, list);
          function drawList() {
            list.innerHTML = ''; const f = log.filter(l => !q || (l.notes + l.cloud).toLowerCase().includes(q.toLowerCase()));
            if (!f.length) list.append(h('div', { class: 'empty', text: 'No sightings yet. Look up, then press "Log a sighting".' }));
            f.forEach(l => list.append(h('div', { class: 'set-row', style: { alignItems: 'flex-start' } },
              h('div', { style: { width: '90px', height: '60px', borderRadius: '8px', overflow: 'hidden', flex: 'none', background: l.photo ? `url("${API.url(l.photo)}") center/cover` : '' }, html: l.photo ? '' : cloudArt((findCloud(l.cloud) || CLOUDS[0])[5]) }),
              h('div', { class: 'sr-t' }, h('b', { text: l.cloud }), h('small', { text: new Date(l.t).toLocaleString() + (l.place ? ' · ' + l.place : '') }), l.notes ? h('div', { style: { marginTop: '4px', fontSize: '13px' }, text: l.notes }) : null),
              h('button', { class: 'iconbtn', html: I.U.trash, onclick: async () => { if (await confirmBox('Delete this sighting?', '', win.body, 'Delete')) { log = log.filter(x => x !== l); save(); draw(); } } }))));
          }
          drawList();
        }
      }
      const save = () => API.writeJSON(logFile(), log);
      async function addLog(cloud) {
        const body = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } });
        const sel2 = h('select', { class: 'select' }, CLOUDS.map(c => h('option', { value: c[0], text: c[0], selected: c[0] === cloud })));
        const place = h('input', { class: 'input', value: (Settings.get('city') || {}).name || '', placeholder: 'Where?' });
        const notes = h('textarea', { class: 'input', style: { height: '80px', padding: '8px' }, placeholder: 'What did it look like? Direction, time, weather…' });
        let photo = null; const pBtn = h('button', { class: 'btn', html: I.U.pics + 'Attach a photo', onclick: async () => { const p = await filePicker({ host: win.body, start: `/Users/${me()}/Pictures`, filter: ['png', 'jpg', 'jpeg', 'webp'] }); if (p) { photo = p; pBtn.lastChild.textContent = baseName(p); } } });
        body.append(sel2, place, notes, pBtn);
        const ok = await Tri.dialog({ title: 'Log a sighting', body, host: win.body, buttons: [{ label: 'Save', primary: true, value: 'ok' }, { label: 'Cancel', value: null }] });
        if (ok !== 'ok') return;
        log.unshift({ cloud: sel2.value, place: place.value, notes: notes.value, photo, t: Date.now() }); await save(); tab = 'log'; draw(); window.TriEco && TriEco.log({ app: 'atlas', kind: 'atlas', title: 'Spotted ' + sel2.value + (place.value ? ' over ' + place.value : ''), cloud: sel2.value });
        if (sel2.value === 'Cumulonimbus') Notify.push({ app: 'Cloud Atlas', icon: I.A.atlas(), title: 'Cumulonimbus logged ⚡', body: 'Stay safe — head indoors if you hear thunder.' });
      }
      API.readJSON(logFile(), []).then(d => { log = d; draw(); });
    }
  });

  // =====================================================================================
  // Hail Sweep — original puzzle: clear the sky without hitting a hailstone
  // =====================================================================================
  Apps.register('hail', {
    name: 'Hail Sweep', keywords: 'game puzzle hail sweep mines', icon: () => I.A.hail(), width: 640, height: 640, single: true,
    launch(win) {
      const LEVELS = { Easy: [9, 9, 10], Medium: [14, 12, 28], Hard: [20, 14, 55] };
      let lvl = 'Easy', W, H, M, grid, over, first, flags, t0, iv, left;
      const info = h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', padding: '10px 14px', borderBottom: '1px solid var(--border)' } });
      const board = h('div', { style: { display: 'grid', gap: '3px', margin: 'auto', padding: '14px', userSelect: 'none' } });
      win.body.append(info, h('div', { style: { flex: 1, display: 'flex', overflow: 'auto', background: 'linear-gradient(180deg,#1b2a55,#0e1426)' } }, board));
      const best = () => Settings.get('hailBest') || {};
      const colors = ['', '#7cc4ff', '#5cf2a8', '#ffd27a', '#ff8a3d', '#ff5f6d', '#e05cc7', '#fff', '#fff'];
      function reset() {
        [W, H, M] = LEVELS[lvl]; over = false; first = true; flags = 0; left = W * H - M; clearInterval(iv); t0 = 0;
        grid = Array.from({ length: W * H }, () => ({ hail: false, open: false, flag: false, n: 0 }));
        const sz = Math.min(42, Math.floor(560 / Math.max(W, H)));
        board.style.gridTemplateColumns = `repeat(${W}, ${sz}px)`; board.style.gridAutoRows = sz + 'px'; board.innerHTML = '';
        grid.forEach((c, i) => { c.el = h('div', { style: { borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: (sz * .45) + 'px', cursor: 'pointer' } });
          c.el.onmousedown = e => { e.preventDefault(); e.button === 2 ? flag(i) : (c.open ? chord(i) : reveal(i)); }; c.el.oncontextmenu = e => e.preventDefault(); paint(c); board.append(c.el); });
        drawInfo();
      }
      const nb = i => { const x = i % W, y = i / W | 0, r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < W && ny < H) r.push(ny * W + nx); } return r; };
      function plant(safe) { const ban = new Set([safe, ...nb(safe)]); let k = 0; while (k < M) { const i = Math.random() * W * H | 0; if (!grid[i].hail && !ban.has(i)) { grid[i].hail = true; k++; } } grid.forEach((c, i) => c.n = nb(i).filter(j => grid[j].hail).length); }
      function paint(c) {
        const e = c.el;
        if (!c.open) { e.style.background = 'linear-gradient(160deg,#e8eef9,#a9b8d6)'; e.style.boxShadow = 'inset 0 -3px 0 rgba(0,0,0,.18)'; e.innerHTML = c.flag ? `<svg viewBox="0 0 24 24" style="width:60%"><path d="M6 21V4h11l-2 4 2 4H6" fill="#ff4f7b" stroke="#a3193f" stroke-width="1.4"/></svg>` : ''; }
        else if (c.hail) { e.style.background = over && c.boom ? '#ff5f6d' : '#2a3a63'; e.style.boxShadow = 'none'; e.innerHTML = `<svg viewBox="0 0 24 24" style="width:62%"><circle cx="12" cy="12" r="8" fill="#dff1ff" stroke="#7cc4ff" stroke-width="2"/><circle cx="9.5" cy="9.5" r="2.4" fill="#fff"/></svg>`; }
        else { e.style.background = 'rgba(124,196,255,.12)'; e.style.boxShadow = 'none'; e.textContent = c.n || ''; e.style.color = colors[c.n]; }
      }
      function drawInfo() {
        const s = t0 ? ((Date.now() - t0) / 1000 | 0) : 0; const b = best()[lvl];
        info.innerHTML = '';
        info.append(h('select', { class: 'select', onchange: e => { lvl = e.target.value; reset(); } }, Object.keys(LEVELS).map(k => h('option', { text: k, selected: k === lvl }))),
          h('span', { html: `<b>${M - flags}</b> hailstones left` }), h('span', { html: `⏱ <b>${s}s</b>` }), h('span', { class: 'muted small', text: b ? `Best: ${b}s` : '' }), h('span', { style: { flex: 1 } }),
          h('button', { class: 'btn', text: 'New game', onclick: reset }), h('span', { class: 'muted small', text: 'Right-click = flag' }));
      }
      function reveal(i) {
        const c = grid[i]; if (over || c.open || c.flag) return;
        if (first) { first = false; plant(i); t0 = Date.now(); iv = setInterval(drawInfo, 1000); }
        if (c.hail) { c.boom = true; return lose(); }
        const st = [i]; while (st.length) { const j = st.pop(), d = grid[j]; if (d.open || d.flag) continue; d.open = true; left--; paint(d); if (!d.n) nb(j).forEach(k => !grid[k].open && st.push(k)); }
        if (left === 0) win2();
      }
      function chord(i) { const c = grid[i]; if (!c.n || over) return; const ns = nb(i); if (ns.filter(j => grid[j].flag).length === c.n) ns.forEach(reveal); }
      function flag(i) { const c = grid[i]; if (over || c.open) return; c.flag = !c.flag; flags += c.flag ? 1 : -1; paint(c); drawInfo(); }
      function lose() { over = true; clearInterval(iv); grid.forEach(c => { if (c.hail) { c.open = true; paint(c); } }); Tri.sound('error'); Notify.push({ app: 'Hail Sweep', icon: I.A.hail(), title: 'Hit by hail!', body: 'Try again — the first click is always safe.', silent: true, timeout: 3000 }); }
      function win2() { over = true; clearInterval(iv); const s = (Date.now() - t0) / 1000 | 0; window.TriEco && TriEco.log({ app: 'hail', kind: 'game', title: `Cleared Hail Sweep (${lvl}) in ${s}s` }); const b = { ...best() }; const rec = !b[lvl] || s < b[lvl]; if (rec) { b[lvl] = s; Settings.set('hailBest', b); } drawInfo(); Tri.sound('startup'); Notify.push({ app: 'Hail Sweep', icon: I.A.hail(), title: 'Sky cleared! ☀', body: `${lvl} in ${s} seconds${rec ? ' — new best!' : ''}` }); }
      win.onclose = () => clearInterval(iv);
      reset();
    }
  });

  // =====================================================================================
  // Cloud Climb — original sliding game: merge clouds until you build a supercell
  // =====================================================================================
  const STAGES = [['Haze', '#5b6c8a'], ['Fog', '#6f7fa0'], ['Stratus', '#8395b8'], ['Cumulus', '#4a90e2'], ['Mediocris', '#3d7bd9'], ['Congestus', '#5d5fe0'], ['Calvus', '#7a5cff'], ['Capillatus', '#b05cff'], ['Anvil', '#e05cc7'], ['Hailstorm', '#ff5f6d'], ['Supercell', '#ff8a3d'], ['Tornado!', '#ffd23d']];
  Apps.register('climb', {
    name: 'Cloud Climb', keywords: 'game puzzle merge sliding clouds', icon: () => I.A.climb(), width: 520, height: 660, single: true,
    launch(win) {
      let g, score, done;
      const scoreEl = h('div'), board = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', padding: '10px', borderRadius: '14px', background: 'rgba(0,0,0,.25)', width: '420px', height: '420px', margin: '0 auto' } });
      win.body.append(h('div', { style: { flex: 1, padding: '18px', background: 'linear-gradient(180deg,#1b2a55,#3a1d6e)', color: '#fff', display: 'flex', flexDirection: 'column', gap: '14px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', width: '420px', margin: '0 auto' } }, h('div', { style: { flex: 1 } }, h('div', { style: { fontSize: '22px', fontWeight: 700 }, text: 'Cloud Climb' }), h('div', { style: { opacity: .75, fontSize: '12px' }, text: 'Slide with the arrow keys. Merge two matching clouds to grow them.' })), scoreEl,
          h('button', { class: 'btn', text: 'New', onclick: reset })), board,
        h('div', { style: { width: '420px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: '4px', fontSize: '11px', opacity: .85 } }, STAGES.map((s, i) => h('span', { style: { padding: '2px 6px', borderRadius: '6px', background: s[1] }, text: `${i + 1} ${s[0]}` })))));
      function reset() { g = Array(16).fill(0); score = 0; done = false; add(); add(); draw(); }
      function add() { const e = g.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (e.length) g[e[Math.random() * e.length | 0]] = Math.random() < .9 ? 1 : 2; }
      function draw() {
        const best = Math.max(score, Settings.get('climbBest') || 0);
        scoreEl.innerHTML = `<div style="text-align:center;background:rgba(0,0,0,.25);border-radius:8px;padding:4px 12px"><div style="font-size:10px;opacity:.7">SCORE</div><b>${score}</b></div><div style="text-align:center;background:rgba(0,0,0,.25);border-radius:8px;padding:4px 12px;margin-top:4px"><div style="font-size:10px;opacity:.7">BEST</div><b>${best}</b></div>`;
        board.innerHTML = '';
        g.forEach(v => { const s = STAGES[v - 1]; board.append(h('div', { style: { borderRadius: '10px', background: v ? s[1] : 'rgba(255,255,255,.07)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: v ? '0 4px 12px rgba(0,0,0,.3)' : 'none', transition: 'background .15s' } },
          v ? h('div', { style: { width: (30 + v * 3) + 'px', opacity: .95 }, html: `<svg viewBox="0 0 48 30"><path d="M10 28h28a8 8 0 0 0 0-16 11 11 0 0 0-21-2 8 8 0 0 0-7 18z" fill="#fff"/></svg>` }) : null,
          v ? h('div', { style: { fontSize: '12px', fontWeight: 700, marginTop: '2px' }, text: s[0] }) : null)); });
      }
      function slide(dir) {
        if (done) return; const before = g.join(); const idx = (r, c) => dir === 'left' ? r * 4 + c : dir === 'right' ? r * 4 + 3 - c : dir === 'up' ? c * 4 + r : (3 - c) * 4 + r;
        for (let r = 0; r < 4; r++) {
          const line = [0, 1, 2, 3].map(c => g[idx(r, c)]).filter(Boolean); const out = [];
          for (let i = 0; i < line.length; i++) { if (line[i] === line[i + 1] && line[i] < STAGES.length) { out.push(line[i] + 1); score += 2 ** (line[i] + 1); if (line[i] + 1 === 11) Notify.push({ app: 'Cloud Climb', icon: I.A.climb(), title: 'Supercell built! ⛈', body: 'You climbed all the way up.' }); i++; } else out.push(line[i]); }
          while (out.length < 4) out.push(0); out.forEach((v, c) => g[idx(r, c)] = v);
        }
        if (g.join() !== before) { add(); if (score > (Settings.get('climbBest') || 0)) Settings.set('climbBest', score); }
        const canMove = g.some(v => !v) || g.some((v, i) => (i % 4 < 3 && v === g[i + 1]) || (i < 12 && v === g[i + 4]));
        draw(); if (!canMove) { done = true; Notify.push({ app: 'Cloud Climb', icon: I.A.climb(), title: 'The sky is full', body: `Score ${score}. Press New to play again.`, silent: true }); }
      }
      win.el.tabIndex = -1;
      win.el.addEventListener('keydown', e => { const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (d && !e.metaKey) { e.preventDefault(); e.stopPropagation(); slide(d); } });
      let sx, sy; board.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
      board.addEventListener('pointerup', e => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); });
      reset(); setTimeout(() => win.el.focus(), 50);
    }
  });

  // put the new apps on Start once for every account
  const NEW = ['meet', 'code', 'atlas', 'recorder', 'camera', 'hail', 'climb'];
  setInterval(() => {
    if (!Settings.user || Settings.data.v12apps) return;
    const sp = Settings.get('startPinned'); Settings.data.v12apps = true;
    Settings.set('startPinned', [...sp, ...NEW.filter(x => !sp.includes(x))]);
  }, 1500);
})();
