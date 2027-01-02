// TrimangeesOS Max 2.8.5 — TriMusic, TriCut (video editor), TriPix (image editor with layers) and robotics:
// RoboHolics dashboard, parts inventory, circuit sketcher, STL viewer, LiteWing flight logs, PiCar-X remote, colour-tracking playground.
(function () {
  const { $, $$, h, esc, fmtSize, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, confirmBox, dialog, promptBox, filePicker } = Tri;
  const I = Icons; const me = () => Settings.user; const ti = window.TriTileIcon; const api = window.TriAPI29;
  const DB = window.TRI_CHAT_DB_BASE || 'https://mysterysolver-trimangees-default-rtdb.firebaseio.com';
  const fb = (p, method, body) => fetch(`${DB}/${p}.json`, method ? { method, body: body === undefined ? undefined : JSON.stringify(body) } : undefined).then(r => { if (!r.ok) throw new Error('Firebase ' + r.status); return r.json(); });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const css = h('style', { text: `
  .mus { flex: 1; display: flex; min-height: 0; } .mus .nav { width: 170px; border-right: 1px solid var(--border); padding: 8px; flex: none; display: flex; flex-direction: column; gap: 2px; } .mus .nav .navi { padding: 7px 10px; border-radius: 6px; cursor: default; font-size: 13px; } .mus .nav .navi.on { background: var(--accent-soft); color: var(--accent); }
  .mus .view { flex: 1; overflow: auto; padding: 10px 14px; } .mus table { width: 100%; border-collapse: collapse; font-size: 12.5px; } .mus td { padding: 6px 8px; border-bottom: 1px solid var(--border); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 260px; } .mus tr:hover td { background: var(--panel-2); } .mus tr.on td { color: var(--accent); font-weight: 600; }
  .albums { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; } .album { cursor: default; } .album .cv { aspect-ratio: 1; border-radius: 8px; background: var(--panel-3) center/cover; display: grid; place-items: center; font-size: 40px; box-shadow: 0 4px 14px rgba(0,0,0,.25); } .album b { display: block; font-size: 12.5px; margin-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .album small { color: var(--text-2); }
  .mbar { display: flex; align-items: center; gap: 14px; padding: 10px 14px; border-top: 1px solid var(--border); } .mbar .cv { width: 52px; height: 52px; border-radius: 6px; background: var(--panel-3) center/cover; flex: none; display: grid; place-items: center; font-size: 24px; } .mbar .meta { width: 200px; min-width: 0; } .mbar .meta b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .mbar .ctl { display: flex; gap: 4px; align-items: center; } .mbar .ctl button { width: 34px; height: 34px; border: 0; border-radius: 50%; background: none; color: var(--text); font-size: 16px; } .mbar .ctl button.big { width: 42px; height: 42px; background: var(--accent); color: #fff; } .mbar .ctl button.on { color: var(--accent); } .mbar .seek { flex: 1; display: flex; align-items: center; gap: 8px; font-size: 11.5px; } .mbar input[type=range] { flex: 1; }
  .eq { display: flex; gap: 14px; padding: 8px 4px; } .eq label { display: flex; flex-direction: column; align-items: center; font-size: 11px; gap: 4px; } .eq input { writing-mode: vertical-lr; direction: rtl; height: 110px; }
  .vcut { flex: 1; display: flex; flex-direction: column; min-height: 0; } .vcut .top { flex: 1; display: flex; min-height: 0; } .vcut .bin { width: 240px; border-right: 1px solid var(--border); overflow: auto; padding: 8px; flex: none; } .vcut .bin .m { display: flex; gap: 8px; align-items: center; padding: 6px; border-radius: 6px; font-size: 12px; cursor: default; } .vcut .bin .m:hover { background: var(--panel-2); }
  .vcut .pv { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #000; min-width: 0; } .vcut .pv canvas { max-width: 100%; max-height: calc(100% - 44px); background: #000; } .vcut .pv .pc { display: flex; gap: 8px; align-items: center; color: #ddd; padding: 6px; font-size: 12px; }
  .vcut .props { width: 250px; border-left: 1px solid var(--border); overflow: auto; padding: 10px; flex: none; font-size: 12.5px; display: flex; flex-direction: column; gap: 8px; }
  .vcut .tl { height: 150px; border-top: 1px solid var(--border); overflow-x: auto; overflow-y: hidden; padding: 10px; display: flex; flex-direction: column; gap: 6px; flex: none; position: relative; } .vcut .track { display: flex; gap: 3px; height: 62px; } .vcut .clip { height: 100%; border-radius: 6px; background: #2b4d8f; color: #fff; font-size: 11px; padding: 4px 6px; overflow: hidden; flex: none; position: relative; cursor: default; border: 2px solid transparent; background-size: cover; background-position: center; } .vcut .clip.on { border-color: var(--accent); } .vcut .clip.img { background-color: #6d3f8f; } .vcut .clip.title { background: #8f5b2b; } .vcut .clip span { background: rgba(0,0,0,.55); border-radius: 3px; padding: 1px 4px; }
  .vcut .music { height: 26px; border-radius: 6px; background: #1f6b4a; color: #fff; font-size: 11px; padding: 4px 8px; }
  .vcut .head { position: absolute; top: 0; bottom: 0; width: 2px; background: #ff3b3b; pointer-events: none; }
  .pix { flex: 1; display: flex; min-height: 0; } .pix .tools { width: 52px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 2px; padding: 6px; flex: none; } .pix .tools button { height: 38px; border: 0; border-radius: 8px; background: none; color: var(--text); font-size: 17px; } .pix .tools button.on { background: var(--accent-soft); color: var(--accent); }
  .pix .stage { flex: 1; overflow: auto; display: grid; place-items: center; background: repeating-conic-gradient(rgba(127,127,127,.14) 0 25%, transparent 0 50%) 0 0 / 20px 20px; } .pix .stage canvas { box-shadow: 0 6px 24px rgba(0,0,0,.35); image-rendering: auto; }
  .pix .side { width: 240px; border-left: 1px solid var(--border); display: flex; flex-direction: column; flex: none; } .pix .opts { padding: 10px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; font-size: 12px; } .pix .layers { flex: 1; overflow: auto; padding: 6px; } .pix .ly { display: flex; align-items: center; gap: 8px; padding: 5px; border-radius: 6px; font-size: 12px; cursor: default; } .pix .ly.on { background: var(--accent-soft); } .pix .ly canvas { width: 40px; height: 30px; background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 8px 8px; border-radius: 3px; flex: none; } .pix .ly .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .pix .ly button { border: 0; background: none; color: var(--text); cursor: default; }
  .rh { flex: 1; overflow: auto; padding: 16px 20px; } .rh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; } .rh-card { border: 1px solid var(--border); border-radius: 12px; padding: 14px; background: var(--panel-2); } .rh-card h4 { margin: 0 0 6px; } .rh-big { font-size: 34px; font-weight: 700; }
  .kan { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; } .kan .col { background: var(--panel-2); border-radius: 10px; padding: 8px; min-height: 200px; } .kan .col h4 { margin: 4px 6px 8px; } .kan .tk { background: var(--panel-solid); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; margin-bottom: 6px; font-size: 12.5px; cursor: grab; } .kan .tk small { color: var(--text-2); display: block; }
  .parts table { width: 100%; border-collapse: collapse; font-size: 12.5px; } .parts td, .parts th { padding: 7px 8px; border-bottom: 1px solid var(--border); text-align: left; } .parts tr.low td { color: #ff9b6b; } .parts input.qty { width: 60px; }
  .cir { flex: 1; display: flex; min-height: 0; } .cir .pal { width: 170px; border-right: 1px solid var(--border); overflow: auto; padding: 8px; flex: none; } .cir .pal div { padding: 7px 8px; border-radius: 6px; font-size: 12.5px; cursor: grab; } .cir .pal div:hover { background: var(--panel-2); } .cir svg { flex: 1; background: #0f1a14; }
  .stlw { flex: 1; position: relative; } .stlw canvas { position: absolute; inset: 0; width: 100%; height: 100%; } .stl-info { position: absolute; left: 10px; bottom: 10px; background: rgba(0,0,0,.55); color: #fff; font-size: 12px; padding: 8px 10px; border-radius: 8px; z-index: 2; } .stl-btns { position: absolute; right: 10px; top: 10px; display: flex; gap: 6px; z-index: 2; }
  .fl { flex: 1; display: flex; flex-direction: column; min-height: 0; padding: 10px; gap: 10px; overflow: auto; } .fl canvas { width: 100%; height: 230px; background: var(--panel-2); border-radius: 10px; } .fl .stats { display: flex; gap: 10px; flex-wrap: wrap; } .fl .stats div { background: var(--panel-2); border-radius: 8px; padding: 8px 12px; font-size: 12px; } .fl .stats b { display: block; font-size: 18px; }
  .pcx { flex: 1; display: flex; gap: 14px; padding: 14px; min-height: 0; } .pcx .cam { flex: 1; background: #000; border-radius: 10px; display: grid; place-items: center; overflow: hidden; color: #888; min-width: 0; } .pcx .cam img { width: 100%; height: 100%; object-fit: contain; } .pcx .pad { width: 290px; display: flex; flex-direction: column; gap: 10px; }
  .dpad { display: grid; grid-template-columns: repeat(3, 70px); grid-template-rows: repeat(3, 60px); gap: 6px; justify-content: center; } .dpad button { border: 1px solid var(--border-2); background: var(--panel-2); color: var(--text); border-radius: 10px; font-size: 22px; } .dpad button:active, .dpad button.on { background: var(--accent); color: #fff; }
  .cllab { flex: 1; display: flex; gap: 12px; padding: 12px; min-height: 0; } .cllab .vids { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-content: start; min-width: 0; } .cllab canvas { width: 100%; border-radius: 8px; background: #000; } .cllab .ctl { width: 280px; display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; overflow: auto; } .cllab .sl { display: grid; grid-template-columns: 60px 1fr 36px; align-items: center; gap: 6px; } .cllab pre { font: 11px Consolas, monospace; background: var(--panel-2); border-radius: 8px; padding: 8px; white-space: pre-wrap; }
  ` }); document.head.append(css);
  const fmtT = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };

  // ============================================================ TriMusic (43)
  async function id3(path) {
    const out = { title: null, artist: null, album: null, track: null, cover: null };
    try {
      const r = await fetch(API.url(path)); const rd = r.body.getReader(); let buf = new Uint8Array(0);
      while (buf.length < 400000) { const { done, value } = await rd.read(); if (done) break; const n = new Uint8Array(buf.length + value.length); n.set(buf); n.set(value, buf.length); buf = n; if (buf.length >= 10 && buf[0] === 73 && buf[1] === 68 && buf[2] === 51) { const sz = ((buf[6] & 127) << 21) | ((buf[7] & 127) << 14) | ((buf[8] & 127) << 7) | (buf[9] & 127); if (buf.length >= sz + 10) break; } else if (buf.length > 10) break; }
      rd.cancel().catch(() => {});
      if (!(buf[0] === 73 && buf[1] === 68 && buf[2] === 51)) return out;
      const ver = buf[3], size = ((buf[6] & 127) << 21) | ((buf[7] & 127) << 14) | ((buf[8] & 127) << 7) | (buf[9] & 127); let p = 10; const end = Math.min(buf.length, size + 10);
      const txt = (a) => { const e = a[0]; const b = a.subarray(1); if (e === 1 || e === 2) { let s = b; let le = true; if (s[0] === 0xff && s[1] === 0xfe) s = s.subarray(2); else if (s[0] === 0xfe && s[1] === 0xff) { s = s.subarray(2); le = false; } return new TextDecoder(le ? 'utf-16le' : 'utf-16be').decode(s).replace(/\0+$/, ''); } return new TextDecoder(e === 3 ? 'utf-8' : 'latin1').decode(b).replace(/\0+$/, ''); };
      while (p + (ver === 2 ? 6 : 10) < end) {
        const id = ver === 2 ? String.fromCharCode(buf[p], buf[p + 1], buf[p + 2]) : String.fromCharCode(buf[p], buf[p + 1], buf[p + 2], buf[p + 3]); if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
        let fs2; if (ver === 2) fs2 = (buf[p + 3] << 16) | (buf[p + 4] << 8) | buf[p + 5]; else if (ver === 4) fs2 = ((buf[p + 4] & 127) << 21) | ((buf[p + 5] & 127) << 14) | ((buf[p + 6] & 127) << 7) | (buf[p + 7] & 127); else fs2 = (buf[p + 4] << 24) | (buf[p + 5] << 16) | (buf[p + 6] << 8) | buf[p + 7];
        const hd = ver === 2 ? 6 : 10; const data = buf.subarray(p + hd, p + hd + fs2); p += hd + fs2; if (fs2 <= 0) break;
        if (id === 'TIT2' || id === 'TT2') out.title = txt(data); else if (id === 'TPE1' || id === 'TP1') out.artist = txt(data); else if (id === 'TALB' || id === 'TAL') out.album = txt(data); else if (id === 'TRCK' || id === 'TRK') out.track = parseInt(txt(data)) || null;
        else if ((id === 'APIC' || id === 'PIC') && !out.cover && data.length < 350000) { let i = 1; let mime = 'image/jpeg'; if (id === 'APIC') { let j = i; while (data[j]) j++; mime = new TextDecoder().decode(data.subarray(i, j)) || mime; i = j + 1; } else i = 4; i++; const enc = data[0]; if (enc === 1 || enc === 2) { while (i < data.length - 1 && !(data[i] === 0 && data[i + 1] === 0)) i += 2; i += 2; } else { while (i < data.length && data[i]) i++; i++; } const img = data.subarray(i); let s = ''; for (let k = 0; k < img.length; k += 0x8000) s += String.fromCharCode.apply(null, img.subarray(k, k + 0x8000)); out.cover = `data:${mime.includes('/') ? mime : 'image/jpeg'};base64,${btoa(s)}`; }
      }
    } catch {}
    return out;
  }
  const AUDIO = /\.(mp3|m4a|flac|ogg|opus|wav|aac)$/i;
  Apps.register('music', { name: 'TriMusic', keywords: 'music player songs albums playlist mp3 audio equalizer', icon: () => ti('#e11d48', '#4c0519', '🎵'), width: 1050, height: 700, single: true,
    launch(win, args) {
      const app = Apps.get('music'); let lib = [], view = 'songs', q = '', queue = [], qi = -1, shuffle = false, repeat = 'off', sel = null;
      const audio = new Audio(); audio.crossOrigin = 'anonymous'; let ac = null, bands = [];
      const nav = h('div', { class: 'nav' }), main = h('div', { class: 'view' }); const cover = h('div', { class: 'cv', text: '🎵' }), tt = h('b', { text: 'Nothing playing' }), ta = h('small', { class: 'muted' });
      const seek = h('input', { type: 'range', min: 0, max: 1000, value: 0 }), tcur = h('span', { text: '0:00' }), tdur = h('span', { text: '0:00' }); const vol = h('input', { type: 'range', min: 0, max: 100, value: Settings.get('musicVol') ?? 80, style: { width: '90px', flex: 'none' } });
      const bPlay = h('button', { class: 'big', text: '▶', onclick: () => toggle() }), bShuf = h('button', { text: '🔀', title: 'Shuffle', onclick: () => { shuffle = !shuffle; bShuf.classList.toggle('on', shuffle); } }), bRep = h('button', { text: '🔁', title: 'Repeat', onclick: () => { repeat = { off: 'all', all: 'one', one: 'off' }[repeat]; bRep.textContent = repeat === 'one' ? '🔂' : '🔁'; bRep.classList.toggle('on', repeat !== 'off'); } });
      const bar = h('div', { class: 'mbar' }, cover, h('div', { class: 'meta' }, tt, ta), h('div', { class: 'ctl' }, bShuf, h('button', { text: '⏮', onclick: () => prev() }), bPlay, h('button', { text: '⏭', onclick: () => next(true) }), bRep), h('div', { class: 'seek' }, tcur, seek, tdur), h('span', { text: '🔊' }), vol, h('button', { class: 'tbb', text: 'EQ', onclick: eqDlg }), h('button', { class: 'tbb', text: '⏲', title: 'Sleep timer', onclick: sleepDlg }));
      win.body.append(h('div', { class: 'mus' }, nav, main), bar);
      audio.volume = vol.value / 100; vol.oninput = () => { audio.volume = vol.value / 100; Settings.set('musicVol', +vol.value); };
      audio.ontimeupdate = () => { if (!audio.duration) return; seek.value = audio.currentTime / audio.duration * 1000; tcur.textContent = fmtT(audio.currentTime); tdur.textContent = fmtT(audio.duration); };
      seek.oninput = () => { if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration; };
      audio.onplay = () => { bPlay.textContent = '⏸'; app._playing = true; }; audio.onpause = () => { bPlay.textContent = '▶'; app._playing = false; };
      audio.onended = () => { if (repeat === 'one') { audio.currentTime = 0; audio.play(); } else next(false); };
      function setupEq() { if (ac) return; ac = new AudioContext(); const src = ac.createMediaElementSource(audio); let node = src; bands = [60, 250, 1000, 4000, 12000].map((f, i) => { const b = ac.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking'; b.frequency.value = f; b.gain.value = (Settings.get('musicEq') || [])[i] || 0; node.connect(b); node = b; return b; }); node.connect(ac.destination); }
      function eqDlg() { setupEq(); const presets = { Flat: [0, 0, 0, 0, 0], Bass: [7, 4, 0, 0, 1], Vocal: [-2, 0, 4, 3, 0], Treble: [0, 0, 0, 4, 7], Party: [6, 3, 0, 3, 5] }; const sl = bands.map((b, i) => { const r = h('input', { type: 'range', min: -12, max: 12, step: 1, value: b.gain.value }); r.oninput = () => { b.gain.value = +r.value; Settings.set('musicEq', bands.map(x => x.gain.value)); }; return h('label', {}, r, ['60', '250', '1k', '4k', '12k'][i]); });
        dialog({ title: 'Equaliser', host: win.body, body: h('div', {}, h('div', { class: 'eq' }, sl), h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, Object.entries(presets).map(([n, v]) => h('button', { class: 'btn', text: n, onclick: () => v.forEach((g, i) => { bands[i].gain.value = g; sl[i].firstChild.value = g; Settings.set('musicEq', v); }) })))), buttons: [{ label: 'Done', primary: true, value: true }] }); }
      let sleepT = 0; async function sleepDlg() { const s = h('select', { class: 'select' }, [[0, 'Off'], [15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour']].map(([v, l]) => h('option', { value: v, text: l }))); if (await dialog({ title: 'Stop playing after', body: s, host: win.body })) { clearTimeout(sleepT); if (+s.value) { sleepT = setTimeout(() => audio.pause(), +s.value * 60000); Notify.push({ app: 'TriMusic', title: 'Music stops in ' + s.value + ' minutes', silent: true }); } } }
      async function playAt(i) { qi = i; const s = queue[i]; if (!s) return; audio.src = API.url(s.path); try { await audio.play(); } catch (e) { Notify.push({ title: 'Could not play', body: baseName(s.path) }); } tt.textContent = s.title || baseName(s.path); ta.textContent = [s.artist, s.album].filter(Boolean).join(' · '); cover.style.backgroundImage = s.cover ? `url(${s.cover})` : ''; cover.textContent = s.cover ? '' : '🎵'; draw(); Settings.addRecent(s.path); }
      const toggle = () => { if (qi < 0 && lib.length) { queue = filtered(); return playAt(0); } audio.paused ? audio.play() : audio.pause(); };
      const next = user => { if (!queue.length) return; let i = shuffle ? Math.floor(Math.random() * queue.length) : qi + 1; if (i >= queue.length) { if (repeat === 'all' || user) i = 0; else return; } playAt(i); };
      const prev = () => { if (audio.currentTime > 3) return audio.currentTime = 0; playAt(Math.max(0, qi - 1)); };
      const filtered = () => lib.filter(s => !q || [s.title, s.artist, s.album, baseName(s.path)].join(' ').toLowerCase().includes(q));
      function draw() {
        nav.innerHTML = ''; const search = h('input', { class: 'input', placeholder: 'Search', value: q }); search.oninput = Tri.debounce(() => { q = search.value.toLowerCase(); draw(); search.focus(); }, 250); nav.append(search);
        for (const [k, l] of [['songs', '🎵 Songs'], ['albums', '💿 Albums'], ['artists', '🎤 Artists'], ['playlists', '📃 Playlists'], ['queue', '⏭ Up next']]) nav.append(h('div', { class: 'navi' + (view === k ? ' on' : ''), text: l, onclick: () => { view = k; sel = null; draw(); } }));
        nav.append(h('div', { style: { flex: 1 } }), h('button', { class: 'btn', text: '↻ Rescan Music', onclick: () => scan(true) }), h('div', { class: 'muted small', text: lib.length + ' songs' }));
        main.innerHTML = '';
        const cur = queue[qi];
        const table = list => { const t = h('table'); list.forEach((s, i) => { const tr = h('tr', { class: cur && cur.path === s.path ? 'on' : '', ondblclick: () => { queue = list; playAt(i); } }, h('td', { text: s.title || baseName(s.path) }), h('td', { class: 'muted', text: s.artist || '' }), h('td', { class: 'muted', text: s.album || '' }));
          tr.oncontextmenu = e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Play', run: () => { queue = list; playAt(i); } }, { label: 'Play next', run: () => { queue.splice(qi + 1, 0, s); } }, { label: 'Add to playlist…', run: () => addTo(s) }, { label: 'Show in Files', run: () => Apps.open('explorer', { path: parentPath(s.path) }) }]); }; t.append(tr); }); return t; };
        if (!lib.length) { main.append(h('div', { class: 'empty', html: 'Put songs in your <b>Music</b> folder (mp3, m4a, flac, ogg, wav) and press <b>Rescan Music</b>.' })); return; }
        if (view === 'songs') main.append(table(filtered()));
        if (view === 'albums' || view === 'artists') {
          const key = view === 'albums' ? 'album' : 'artist'; const groups = {}; filtered().forEach(s => { const k = s[key] || 'Unknown'; (groups[k] = groups[k] || []).push(s); });
          if (sel) { main.append(h('button', { class: 'btn', text: '← Back', onclick: () => { sel = null; draw(); } }), h('h2', { text: sel }), table((groups[sel] || []).sort((a, b) => (a.track || 99) - (b.track || 99)))); return; }
          const g = h('div', { class: 'albums' }); Object.keys(groups).sort().forEach(k => { const c = groups[k].find(s => s.cover); g.append(h('div', { class: 'album', onclick: () => { sel = k; draw(); } }, h('div', { class: 'cv', style: c ? { backgroundImage: `url(${c.cover})` } : {}, text: c ? '' : view === 'albums' ? '💿' : '🎤' }), h('b', { text: k }), h('small', { text: groups[k].length + ' songs' + (view === 'albums' && groups[k][0].artist ? ' · ' + groups[k][0].artist : '') }))); }); main.append(g);
        }
        if (view === 'playlists') { const pls = Settings.get('playlists') || {}; if (sel) { main.append(h('button', { class: 'btn', text: '← Back', onclick: () => { sel = null; draw(); } }), h('h2', { text: sel }), table((pls[sel] || []).map(p => lib.find(s => s.path === p)).filter(Boolean))); return; }
          main.append(h('button', { class: 'btn primary', text: '＋ New playlist', onclick: async () => { const n = await promptBox('Playlist name', 'My playlist', win.body); if (n) { pls[n] = pls[n] || []; Settings.set('playlists', pls); draw(); } } })); const g = h('div', { class: 'albums', style: { marginTop: '12px' } }); Object.keys(pls).forEach(n => g.append(h('div', { class: 'album', onclick: () => { sel = n; draw(); }, oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Delete playlist', run: () => { delete pls[n]; Settings.set('playlists', pls); draw(); } }]); } }, h('div', { class: 'cv', text: '📃' }), h('b', { text: n }), h('small', { text: pls[n].length + ' songs' })))); main.append(g); }
        if (view === 'queue') main.append(queue.length ? table(queue.slice(qi >= 0 ? qi : 0)) : h('div', { class: 'empty', text: 'Nothing queued.' }));
      }
      async function addTo(s) { const pls = Settings.get('playlists') || {}; const names = Object.keys(pls); if (!names.length) { const n = await promptBox('New playlist name', 'My playlist', win.body); if (!n) return; pls[n] = []; names.push(n); } const sSel = h('select', { class: 'select' }, names.map(n => h('option', { value: n, text: n }))); if (!(await dialog({ title: 'Add to playlist', body: sSel, host: win.body }))) return; if (!pls[sSel.value].includes(s.path)) pls[sSel.value].push(s.path); Settings.set('playlists', pls); }
      async function scan(force) {
        const cacheF = `/Users/${me()}/.tri/music-library.json`; const cache = force ? {} : await API.readJSON(cacheF, {}); const found = [];
        const walk = async (d, depth) => { if (depth > 4) return; for (const it of await API.list(d).catch(() => [])) { if (it.name.startsWith('.')) continue; const p = joinPath(d, it.name); if (it.dir) await walk(p, depth + 1); else if (AUDIO.test(it.name)) found.push({ path: p, size: it.size }); } };
        main.innerHTML = '<div class="muted">Reading your music…</div>'; await walk(`/Users/${me()}/Music`, 0);
        lib = []; let n = 0; for (const f of found) { const c = cache[f.path]; if (c && c.size === f.size) lib.push(c); else { lib.push({ ...f, ...(await id3(f.path)) }); n++; } }
        lib.sort((a, b) => (a.artist || '~').localeCompare(b.artist || '~') || (a.album || '').localeCompare(b.album || '') || (a.track || 99) - (b.track || 99) || baseName(a.path).localeCompare(baseName(b.path)));
        if (n || force) { const out = {}; lib.forEach(s => out[s.path] = s); API.writeJSON(cacheF, out).catch(() => {}); }
        draw();
      }
      const off = Bus.on('shellev', ev => { if (ev.type !== 'media' || !win.el.isConnected) return; if (ev.k === 'play') toggle(); if (ev.k === 'next') next(true); if (ev.k === 'prev') prev(); if (ev.k === 'stop') audio.pause(); });
      win.onclose = () => { off(); audio.pause(); app._playing = false; };
      win.onargs = a => { if (a.path) { const s = lib.find(x => x.path === a.path) || { path: a.path }; queue = [s]; if (!s.title) id3(a.path).then(t => { Object.assign(s, t); playAt(0); }); else playAt(0); } };
      scan(false).then(() => args.path && win.onargs(args));
    } });
  Tri.fileApps.add('music', ['mp3', 'm4a', 'flac', 'ogg', 'opus', 'wav', 'aac'], { primary: true });

  // ============================================================ TriCut: video editor (44)
  Apps.register('videoedit', { name: 'TriCut', keywords: 'video editor cut trim join clips movie titles music export edit', icon: () => ti('#9333ea', '#3b0764', '🎬'), width: 1250, height: 780,
    launch(win) {
      const P = { w: 1280, h: 720 }; let clips = [], music = null, selI = -1, playing = false, t0 = 0, tNow = 0, raf = 0;
      const cv = h('canvas', { width: P.w, height: P.h }); const g = cv.getContext('2d');
      const bin = h('div', { class: 'bin' }), props = h('div', { class: 'props' }), track = h('div', { class: 'track' }), mtrack = h('div'), tl = h('div', { class: 'tl' }, track, mtrack);
      const timeL = h('span', { text: '0:00 / 0:00' }), playB = h('button', { class: 'btn', text: '▶ Play', onclick: () => playing ? stop() : play() });
      win.body.append(h('div', { class: 'toolbar', style: { gap: '6px' } }, h('button', { class: 'tbb', html: I.U.plus + 'Add video / picture', onclick: addMedia }), h('button', { class: 'tbb', text: '🅣 Add title card', onclick: () => { clips.push({ kind: 'title', text: 'My movie', sub: 'by ' + me(), dur: 3, bg: '#101424', fade: true }); selI = clips.length - 1; draw(); } }), h('button', { class: 'tbb', text: '🎵 Background music', onclick: addMusic }), h('div', { style: { flex: 1 } }),
        h('select', { class: 'select', onchange: e => { const [w2, h2] = e.target.value.split('x').map(Number); P.w = w2; P.h = h2; cv.width = w2; cv.height = h2; render(tNow); } }, h('option', { value: '1280x720', text: '720p' }), h('option', { value: '1920x1080', text: '1080p' }), h('option', { value: '1080x1920', text: 'Phone (upright)' })),
        h('button', { class: 'btn primary', text: '⬇ Export video', onclick: exportVideo })),
        h('div', { class: 'vcut' }, h('div', { class: 'top' }, bin, h('div', { class: 'pv' }, cv, h('div', { class: 'pc' }, playB, timeL)), props), tl));
      const els = new Map();
      const dur = c => c.kind === 'video' ? Math.max(.1, (c.out ?? c.len) - (c.in || 0)) : c.dur;
      const total = () => clips.reduce((a, c) => a + dur(c), 0);
      const at = t => { let a = 0; for (let i = 0; i < clips.length; i++) { const d = dur(clips[i]); if (t < a + d) return { i, local: t - a, c: clips[i] }; a += d; } return null; };
      async function media(c) { if (els.has(c)) return els.get(c); let el; if (c.kind === 'video') { el = h('video', { src: API.url(c.path), muted: true, playsinline: true, preload: 'auto' }); await new Promise(r => { el.onloadedmetadata = r; el.onerror = r; }); } else if (c.kind === 'img') { el = new Image(); el.src = API.url(c.path); await new Promise(r => { el.onload = r; el.onerror = r; }); } els.set(c, el); return el; }
      function fit(el, w, hh) { const s = Math.max(P.w / w, P.h / hh) * (el.__cover === false ? 0 : 1) || Math.min(P.w / w, P.h / hh); return s; }
      function drawFrame(c, el, local) {
        g.fillStyle = '#000'; g.fillRect(0, 0, P.w, P.h);
        if (c.kind === 'title') { g.fillStyle = c.bg || '#101424'; g.fillRect(0, 0, P.w, P.h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${Math.round(P.h / 9)}px Inter, Segoe UI, sans-serif`; g.fillText(c.text || '', P.w / 2, P.h / 2); g.font = `${Math.round(P.h / 22)}px Inter, Segoe UI, sans-serif`; g.globalAlpha = .8; g.fillText(c.sub || '', P.w / 2, P.h / 2 + P.h / 10); g.globalAlpha = 1; }
        else if (el) { const w = el.videoWidth || el.naturalWidth, hh = el.videoHeight || el.naturalHeight; if (w) { const s = c.fill === false ? Math.min(P.w / w, P.h / hh) : Math.max(P.w / w, P.h / hh); let z = 1; if (c.kind === 'img' && c.zoom !== false) z = 1 + .08 * (local / c.dur); g.drawImage(el, (P.w - w * s * z) / 2, (P.h - hh * s * z) / 2, w * s * z, hh * s * z); } }
        if (c.caption) { g.font = `600 ${Math.round(P.h / 20)}px Inter, Segoe UI, sans-serif`; g.textAlign = 'center'; const y = c.capPos === 'top' ? P.h * .12 : P.h * .9; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(c.caption, P.w / 2, y); g.fillStyle = '#fff'; g.fillText(c.caption, P.w / 2, y); }
        const d = dur(c); if (c.fade) { const f = Math.min(local, d - local); if (f < .5) { g.fillStyle = `rgba(0,0,0,${1 - f / .5})`; g.fillRect(0, 0, P.w, P.h); } }
      }
      async function render(t) { const a = at(t); timeL.textContent = fmtT(t) + ' / ' + fmtT(total()); if (!a) { g.fillStyle = '#000'; g.fillRect(0, 0, P.w, P.h); return; } const el = await media(a.c); if (a.c.kind === 'video' && el && !playing) { el.currentTime = (a.c.in || 0) + a.local; await new Promise(r => { el.onseeked = r; setTimeout(r, 400); }); } drawFrame(a.c, el, a.local); head(t); }
      function head(t) { let hd = tl.querySelector('.head'); if (!hd) { hd = h('div', { class: 'head' }); tl.append(hd); } hd.style.left = 10 + t * pxs() + 'px'; }
      const pxs = () => 40;
      let curVid = null, audioCtx = null, musicEl = null;
      async function play(fromExport) {
        if (!clips.length) return; playing = true; playB.textContent = '⏸ Pause'; t0 = performance.now() - tNow * 1000; let lastI = -1;
        if (music) { musicEl = musicEl || h('audio', { src: API.url(music.path) }); musicEl.volume = music.vol ?? .7; musicEl.currentTime = tNow % (musicEl.duration || 1e9); musicEl.play().catch(() => {}); }
        const loop = async () => {
          if (!playing) return; tNow = (performance.now() - t0) / 1000; if (tNow >= total()) { stop(); tNow = 0; if (fromExport) fromExport(); return; }
          const a = at(tNow); const el = await media(a.c);
          if (a.i !== lastI) { if (curVid && curVid !== el) curVid.pause(); lastI = a.i; if (a.c.kind === 'video') { el.muted = !!a.c.mute || !!fromExport && false; el.muted = !!a.c.mute; el.volume = 1; el.currentTime = (a.c.in || 0) + a.local; el.play().catch(() => {}); curVid = el; } else curVid = null; }
          drawFrame(a.c, el, a.local); head(tNow); timeL.textContent = fmtT(tNow) + ' / ' + fmtT(total()); raf = requestAnimationFrame(loop);
        };
        loop();
      }
      function stop() { playing = false; playB.textContent = '▶ Play'; cancelAnimationFrame(raf); if (curVid) curVid.pause(); if (musicEl) musicEl.pause(); }
      async function exportVideo() {
        if (!clips.length) return Notify.push({ title: 'Add some clips first' });
        stop(); tNow = 0;
        // mix all sound (clips + music) into the recording
        audioCtx = audioCtx || new AudioContext(); const dest = audioCtx.createMediaStreamDestination();
        { const o = audioCtx.createConstantSource(), gz = audioCtx.createGain(); gz.gain.value = 0; o.connect(gz).connect(dest); o.start(); setTimeout(() => o.stop(), (total() + 3) * 1000); }   // a silent track, so the recording never waits for sound
        for (const c of clips) if (c.kind === 'video') { const el = await media(c); if (!el.__src) { el.__src = audioCtx.createMediaElementSource(el); el.__src.connect(audioCtx.destination); } el.__src.connect(dest); }
        if (music) { musicEl = musicEl || h('audio', { src: API.url(music.path) }); if (!musicEl.__src) { musicEl.__src = audioCtx.createMediaElementSource(musicEl); musicEl.__src.connect(audioCtx.destination); } musicEl.__src.connect(dest); }
        const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
        const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm', videoBitsPerSecond: P.w > 1300 ? 8e6 : 5e6 }); const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        const n = Notify.push({ app: 'TriCut', icon: Apps.icon('videoedit'), title: 'Exporting the video…', body: 'It plays through once — about ' + fmtT(total()) + '. Keep TriCut open.', silent: true, timeout: 0 });
        rec.onstop = async () => { const blob = new Blob(chunks, { type: 'video/webm' }); const dir = `/Users/${me()}/Videos`; await API.mkdir(dir).catch(() => {}); const p = `${dir}/TriCut ${TriDateName()}.webm`; await API.write(p, blob); Bus.emit('fs:changed', dir); Notify.remove && Notify.remove(n && n.id); Notify.push({ app: 'TriCut', icon: Apps.icon('videoedit'), title: 'Video saved', body: `${baseName(p)} · ${fmtSize(blob.size)}`, timeout: 0, actions: [{ label: 'Play', primary: true, run: () => openFile(p) }, { label: 'Open folder', run: () => Apps.open('explorer', { path: dir }) }] }); };
        rec.start(500); play(() => setTimeout(() => rec.stop(), 300));
      }
      async function addMedia() { const p = await filePicker({ mode: 'open', host: win.body, start: `/Users/${me()}/Videos` }); if (!p) return; const e = ext(p);
        if (/^(mp4|webm|mov|mkv)$/.test(e)) { const c = { kind: 'video', path: p, in: 0 }; const el = await media(c); c.len = el.duration || 5; c.out = c.len; clips.push(c); }
        else if (/^(png|jpe?g|webp|gif)$/.test(e)) clips.push({ kind: 'img', path: p, dur: 4, fade: true }); else return Notify.push({ title: 'Videos and pictures only' });
        selI = clips.length - 1; draw(); render(tNow); }
      async function addMusic() { const p = await filePicker({ mode: 'open', host: win.body, start: `/Users/${me()}/Music` }); if (p) { music = { path: p, vol: .6 }; musicEl = null; draw(); } }
      function draw() {
        bin.innerHTML = ''; bin.append(h('div', { class: 'small muted', style: { padding: '4px' }, text: 'Clips (drag in the timeline to reorder)' }));
        clips.forEach((c, i) => bin.append(h('div', { class: 'm', onclick: () => { selI = i; draw(); } }, h('span', { text: c.kind === 'video' ? '🎞' : c.kind === 'img' ? '🖼' : '🅣' }), h('span', { text: c.kind === 'title' ? c.text : baseName(c.path) }))));
        track.innerHTML = ''; clips.forEach((c, i) => { const el = h('div', { class: 'clip ' + c.kind + (i === selI ? ' on' : ''), draggable: true, style: { width: Math.max(30, dur(c) * pxs()) + 'px' }, onclick: () => { selI = i; draw(); let a = 0; for (let k = 0; k < i; k++) a += dur(clips[k]); tNow = a; render(a); } }, h('span', { text: (c.kind === 'title' ? c.text : baseName(c.path)) + ' · ' + dur(c).toFixed(1) + 's' }));
          if (c.kind === 'img') el.style.backgroundImage = `url("${API.url(c.path)}")`;
          el.ondragstart = e => e.dataTransfer.setData('text/clip', i); el.ondragover = e => e.preventDefault(); el.ondrop = e => { const f = +e.dataTransfer.getData('text/clip'); const [m] = clips.splice(f, 1); clips.splice(i, 0, m); selI = i; draw(); }; track.append(el); });
        mtrack.innerHTML = ''; if (music) mtrack.append(h('div', { class: 'music', style: { width: Math.max(120, total() * pxs()) + 'px' }, text: '🎵 ' + baseName(music.path) }));
        props.innerHTML = ''; const c = clips[selI];
        if (!c) { props.append(h('div', { class: 'muted', html: '1. Add videos and pictures<br>2. Click a clip to trim it, add a caption or a fade<br>3. Add background music<br>4. Export — the video goes to Videos' })); if (music) { const v = h('input', { type: 'range', min: 0, max: 1, step: .05, value: music.vol }); v.oninput = () => { music.vol = +v.value; if (musicEl) musicEl.volume = music.vol; }; props.append(h('b', { text: 'Music volume' }), v, h('button', { class: 'btn', text: 'Remove music', onclick: () => { music = null; draw(); } })); } return; }
        const num = (label, val, on, step = .1) => { const i = h('input', { class: 'input', type: 'number', step, value: +(+val).toFixed(2), style: { width: '90px' } }); i.onchange = () => { on(+i.value); draw(); render(tNow); }; return h('label', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, label, i); };
        props.append(h('b', { text: c.kind === 'title' ? 'Title card' : baseName(c.path) }));
        if (c.kind === 'video') { props.append(num('Start at (s)', c.in || 0, v => c.in = Math.max(0, Math.min(v, (c.out ?? c.len) - .1))), num('End at (s)', c.out ?? c.len, v => c.out = Math.min(c.len, Math.max(v, (c.in || 0) + .1))), h('div', { class: 'muted small', text: 'Full clip: ' + fmtT(c.len) }), h('label', { style: { display: 'flex', gap: '6px' } }, h('input', { type: 'checkbox', checked: !!c.mute, onchange: e => c.mute = e.target.checked }), 'Mute this clip\'s sound'),
          h('button', { class: 'btn', text: '✂ Split at the playhead', onclick: () => { const a = at(tNow); if (!a || a.c !== c) return Notify.push({ title: 'Move the playhead onto this clip first' }); const cut = (c.in || 0) + a.local; const c2 = { ...c, in: cut }; c.out = cut; clips.splice(selI + 1, 0, c2); draw(); } })); }
        else if (c.kind === 'img') props.append(num('Show for (s)', c.dur, v => c.dur = Math.max(.5, v)), h('label', { style: { display: 'flex', gap: '6px' } }, h('input', { type: 'checkbox', checked: c.zoom !== false, onchange: e => { c.zoom = e.target.checked; render(tNow); } }), 'Slow zoom'));
        else { const t1 = h('input', { class: 'input', value: c.text }), t2 = h('input', { class: 'input', value: c.sub }), bg = h('input', { type: 'color', value: c.bg }); t1.oninput = () => { c.text = t1.value; render(tNow); }; t2.oninput = () => { c.sub = t2.value; render(tNow); }; bg.oninput = () => { c.bg = bg.value; render(tNow); }; props.append('Title', t1, 'Smaller line', t2, 'Background', bg, num('Show for (s)', c.dur, v => c.dur = Math.max(.5, v))); }
        if (c.kind !== 'title') { const cap = h('input', { class: 'input', value: c.caption || '', placeholder: 'Caption on this clip' }); cap.oninput = () => { c.caption = cap.value; render(tNow); }; const pos = h('select', { class: 'select', onchange: e => { c.capPos = e.target.value; render(tNow); } }, h('option', { value: 'bottom', text: 'Bottom' }), h('option', { value: 'top', text: 'Top', selected: c.capPos === 'top' })); props.append('Caption', cap, pos); }
        props.append(h('label', { style: { display: 'flex', gap: '6px' } }, h('input', { type: 'checkbox', checked: !!c.fade, onchange: e => { c.fade = e.target.checked; } }), 'Fade in and out'), h('button', { class: 'btn', text: '🗑 Remove clip', onclick: () => { clips.splice(selI, 1); selI = -1; draw(); render(0); } }));
      }
      tl.addEventListener('click', e => { if (e.target !== tl && e.target !== track && e.target !== mtrack) return; const r = tl.getBoundingClientRect(); tNow = Math.max(0, Math.min(total(), (e.clientX - r.left + tl.scrollLeft - 10) / pxs())); render(tNow); });
      win.el.addEventListener('keydown', e => { if (e.key === ' ' && e.target.tagName !== 'INPUT') { e.preventDefault(); playing ? stop() : play(); } }); win.el.tabIndex = -1;
      win.onclose = () => stop(); draw(); render(0);
    } });

  // ============================================================ TriPix: image editor with layers (45)
  Apps.register('imgedit', { name: 'TriPix', keywords: 'image photo editor layers crop resize filters brightness draw text picture edit photoshop', icon: () => ti('#0284c7', '#082f49', '🖼️'), width: 1200, height: 780,
    launch(win, args) {
      let W = 1200, H = 800, layers = [], act = 0, tool = 'move', color = '#ff8a3d', size = 12, zoom = 1, path = args.path || null; const undo = [], redo = [];
      const view = h('canvas'); const vg = view.getContext('2d');
      const toolsEl = h('div', { class: 'tools' }), opts = h('div', { class: 'opts' }), lyEl = h('div', { class: 'layers' });
      const mk = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; return c; };
      const L = (name, c, extra = {}) => ({ name, c, x: 0, y: 0, op: 1, vis: true, blend: 'source-over', ...extra });
      const snap = () => { undo.push(JSON.stringify({ W, H, act, layers: layers.map(l => ({ ...l, c: l.c.toDataURL() })) })); if (undo.length > 20) undo.shift(); redo.length = 0; };
      const restore = async s => { const j = JSON.parse(s); W = j.W; H = j.H; act = j.act; layers = await Promise.all(j.layers.map(l => new Promise(r => { const im = new Image(); im.onload = () => { const c = mk(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); r({ ...l, c }); }; im.src = l.c; }))); draw(); };
      const state = () => JSON.stringify({ W, H, act, layers: layers.map(l => ({ ...l, c: l.c.toDataURL() })) });
      const menuBar = h('div', { class: 'toolbar', style: { gap: '6px' } },
        h('button', { class: 'tbb', text: 'File ▾', onclick: e => menu(e.clientX, e.clientY + 8, [{ label: 'New…', run: newDoc }, { label: 'Open picture…', run: async () => { const p = await filePicker({ mode: 'open', host: win.body, start: `/Users/${me()}/Pictures` }); if (p) openImg(p); } }, { label: 'Add picture as a layer…', run: async () => { const p = await filePicker({ mode: 'open', host: win.body, start: `/Users/${me()}/Pictures` }); if (p) addImgLayer(p); } }, '-', { label: 'Save (PNG / JPG)', run: () => exportImg(false) }, { label: 'Save as…', run: () => exportImg(true) }, { label: 'Save project with layers (.tripix)', run: saveProj }]) }),
        h('button', { class: 'tbb', text: 'Image ▾', onclick: e => menu(e.clientX, e.clientY + 8, [{ label: 'Resize…', run: resize }, { label: 'Rotate right', run: () => rot(90) }, { label: 'Rotate left', run: () => rot(-90) }, { label: 'Flip across', run: () => flip(true) }, { label: 'Flip up/down', run: () => flip(false) }, { label: 'Crop to the selection (Crop tool)', disabled: true }]) }),
        h('button', { class: 'tbb', text: 'Adjust ▾', onclick: e => menu(e.clientX, e.clientY + 8, [['Brightness & contrast…', 'bc'], ['Colour (saturation, hue)…', 'hs'], ['Blur…', 'blur']].map(([l, k]) => ({ label: l, run: () => adjust(k) })).concat(['-', ...[['Black & white', 'grayscale(1)'], ['Sepia', 'sepia(1)'], ['Invert', 'invert(1)'], ['Warm', 'sepia(.35) saturate(1.3)'], ['Cool', 'hue-rotate(190deg) saturate(.8) hue-rotate(-190deg) brightness(1.05)'], ['Vivid', 'saturate(1.6) contrast(1.1)']].map(([l, f]) => ({ label: l, run: () => applyFilter(f) }))])) }),
        h('button', { class: 'tbb', html: I.U.undo, onclick: () => { if (undo.length) { redo.push(state()); restore(undo.pop()); } } }), h('button', { class: 'tbb', html: I.U.redo, onclick: () => { if (redo.length) { undo.push(state()); restore(redo.pop()); } } }),
        h('button', { class: 'tbb', html: I.U.zoomout, onclick: () => setZoom(zoom / 1.25) }), h('button', { class: 'tbb', html: I.U.zoomin, onclick: () => setZoom(zoom * 1.25) }), h('button', { class: 'tbb', text: 'Fit', onclick: () => fitZoom() }), h('div', { style: { flex: 1 } }), h('button', { class: 'btn primary', html: I.U.save + 'Save', onclick: () => exportImg(false) }));
      const stage = h('div', { class: 'stage' }, view);
      win.body.append(menuBar, h('div', { class: 'pix' }, toolsEl, stage, h('div', { class: 'side' }, opts, h('div', { style: { display: 'flex', gap: '4px', padding: '6px', borderBottom: '1px solid var(--border)' } }, h('b', { style: { flex: 1, fontSize: '12px' }, text: 'Layers' }), h('button', { class: 'tbb', text: '＋', title: 'New layer', onclick: () => { snap(); layers.splice(act + 1, 0, L('Layer ' + (layers.length + 1), mk(W, H))); act++; draw(); } }), h('button', { class: 'tbb', text: '⧉', title: 'Duplicate', onclick: () => { const l = layers[act]; if (!l) return; snap(); const c = mk(l.c.width, l.c.height); c.getContext('2d').drawImage(l.c, 0, 0); layers.splice(act + 1, 0, { ...l, c, name: l.name + ' copy' }); act++; draw(); } }), h('button', { class: 'tbb', text: '⤓', title: 'Merge down', onclick: () => { if (act < 1) return; snap(); const a = layers[act], b = layers[act - 1]; const g2 = b.c.getContext('2d'); g2.globalAlpha = a.op; g2.globalCompositeOperation = a.blend; g2.drawImage(a.c, a.x - b.x, a.y - b.y); g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over'; layers.splice(act, 1); act--; draw(); } }), h('button', { class: 'tbb', html: I.U.trash, onclick: () => { if (layers.length < 2) return; snap(); layers.splice(act, 1); act = Math.max(0, act - 1); draw(); } })), lyEl)));
      const TOOLS = [['move', '✥', 'Move layer'], ['brush', '🖌', 'Brush'], ['eraser', '🧽', 'Eraser'], ['text', 'T', 'Text'], ['crop', '✂', 'Crop'], ['pick', '💧', 'Pick a colour']];
      function drawTools() { toolsEl.innerHTML = ''; TOOLS.forEach(([k, ic, t]) => toolsEl.append(h('button', { class: tool === k ? 'on' : '', title: t, text: ic, onclick: () => { tool = k; drawTools(); drawOpts(); view.style.cursor = k === 'move' ? 'move' : 'crosshair'; } }))); }
      function drawOpts() { opts.innerHTML = ''; const l = layers[act];
        opts.append(h('b', { text: TOOLS.find(t => t[0] === tool)[2] }));
        if (['brush', 'text'].includes(tool)) { const c = h('input', { type: 'color', value: color }); c.oninput = () => color = c.value; opts.append(h('label', { style: { display: 'flex', justifyContent: 'space-between' } }, 'Colour', c)); }
        if (['brush', 'eraser', 'text'].includes(tool)) { const s = h('input', { type: 'range', min: 1, max: tool === 'text' ? 200 : 120, value: tool === 'text' ? size * 3 : size }); s.oninput = () => size = tool === 'text' ? Math.round(s.value / 3) : +s.value; opts.append(h('label', {}, (tool === 'text' ? 'Text size' : 'Brush size'), s)); }
        if (l) { const o = h('input', { type: 'range', min: 0, max: 100, value: l.op * 100 }); o.oninput = () => { l.op = o.value / 100; paint(); }; o.onchange = () => drawLayers();
          const b = h('select', { class: 'select' }, [['source-over', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['darken', 'Darken'], ['lighten', 'Lighten'], ['difference', 'Difference'], ['color', 'Colour'], ['luminosity', 'Brightness']].map(([v, t]) => h('option', { value: v, text: t, selected: l.blend === v }))); b.onchange = () => { l.blend = b.value; paint(); };
          opts.append(h('label', {}, 'Layer opacity', o), h('label', { style: { display: 'flex', justifyContent: 'space-between', gap: '6px' } }, 'Blend', b)); }
        opts.append(h('div', { class: 'muted small', text: W + ' × ' + H + ' px' })); }
      function drawLayers() { lyEl.innerHTML = ''; for (let i = layers.length - 1; i >= 0; i--) { const l = layers[i]; const th = mk(40, 30); th.getContext('2d').drawImage(l.c, 0, 0, 40, 30);
        lyEl.append(h('div', { class: 'ly' + (i === act ? ' on' : ''), onclick: () => { act = i; draw(); } }, h('button', { text: l.vis ? '👁' : '—', onclick: e => { e.stopPropagation(); l.vis = !l.vis; draw(); } }), th, h('span', { class: 'grow', text: l.name, ondblclick: async () => { const n = await promptBox('Layer name', l.name, win.body); if (n) { l.name = n; draw(); } } }), h('button', { text: '↑', onclick: e => { e.stopPropagation(); if (i < layers.length - 1) { [layers[i], layers[i + 1]] = [layers[i + 1], layers[i]]; act = i + 1; draw(); } } }), h('button', { text: '↓', onclick: e => { e.stopPropagation(); if (i > 0) { [layers[i], layers[i - 1]] = [layers[i - 1], layers[i]]; act = i - 1; draw(); } } }))); } }
      let cropR = null;
      function paint() { view.width = W; view.height = H; vg.clearRect(0, 0, W, H); for (const l of layers) { if (!l.vis) continue; vg.globalAlpha = l.op; vg.globalCompositeOperation = l.blend; vg.drawImage(l.c, l.x, l.y); } vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over'; if (cropR) { vg.fillStyle = 'rgba(0,0,0,.5)'; vg.fillRect(0, 0, W, H); vg.clearRect(cropR.x, cropR.y, cropR.w, cropR.h); for (const l of layers) if (l.vis) { vg.save(); vg.beginPath(); vg.rect(cropR.x, cropR.y, cropR.w, cropR.h); vg.clip(); vg.globalAlpha = l.op; vg.drawImage(l.c, l.x, l.y); vg.restore(); } vg.strokeStyle = '#fff'; vg.setLineDash([6, 4]); vg.strokeRect(cropR.x, cropR.y, cropR.w, cropR.h); vg.setLineDash([]); } view.style.width = W * zoom + 'px'; view.style.height = H * zoom + 'px'; }
      function draw() { paint(); drawLayers(); drawOpts(); WM.setTitle(win, (path ? baseName(path) : 'Untitled') + ' — TriPix'); }
      const setZoom = z => { zoom = Math.max(.05, Math.min(8, z)); paint(); };
      const fitZoom = () => setZoom(Math.min(1, (stage.clientWidth - 40) / W, (stage.clientHeight - 40) / H));
      const pos = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
      view.addEventListener('mousedown', async e => {
        const l = layers[act]; if (!l) return; const [x, y] = pos(e);
        if (tool === 'pick') { const d = vg.getImageData(Math.floor(x), Math.floor(y), 1, 1).data; color = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); tool = 'brush'; drawTools(); drawOpts(); return; }
        if (tool === 'text') { const t = await promptBox('Text', '', win.body); if (!t) return; snap(); const c = mk(W, H); const g2 = c.getContext('2d'); g2.font = `700 ${size * 3}px Inter, Segoe UI, sans-serif`; g2.fillStyle = color; g2.textBaseline = 'top'; t.split('\n').forEach((line, i) => g2.fillText(line, x, y + i * size * 3.4)); layers.splice(act + 1, 0, L('Text: ' + t.slice(0, 16), c)); act++; draw(); return; }
        snap(); let lx = x, ly = y; const sx = x, sy = y, ox = l.x, oy = l.y; const g2 = l.c.getContext('2d');
        const mm = ev => { const [a, b] = pos(ev);
          if (tool === 'move') { l.x = Math.round(ox + a - sx); l.y = Math.round(oy + b - sy); }
          else if (tool === 'brush' || tool === 'eraser') { g2.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'; g2.strokeStyle = color; g2.lineWidth = size; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(lx - l.x, ly - l.y); g2.lineTo(a - l.x, b - l.y); g2.stroke(); g2.globalCompositeOperation = 'source-over'; lx = a; ly = b; }
          else if (tool === 'crop') { cropR = { x: Math.round(Math.min(sx, a)), y: Math.round(Math.min(sy, b)), w: Math.round(Math.abs(a - sx)), h: Math.round(Math.abs(b - sy)) }; }
          paint(); };
        const mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); if (tool === 'crop' && cropR && cropR.w > 4 && cropR.h > 4) { const r2 = cropR; cropR = null; for (const k of layers) { k.x -= r2.x; k.y -= r2.y; } W = r2.w; H = r2.h; } else cropR = null; draw(); };
        if (tool === 'brush' || tool === 'eraser') mm(e); addEventListener('mousemove', mm); addEventListener('mouseup', mu);
      });
      stage.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
      function applyFilter(f, l = layers[act]) { if (!l) return; snap(); const c = mk(l.c.width, l.c.height); const g2 = c.getContext('2d'); g2.filter = f; g2.drawImage(l.c, 0, 0); l.c = c; draw(); }
      async function adjust(kind) { const l = layers[act]; if (!l) return; const orig = l.c; const defs = { bc: [['Brightness', 100, 0, 200], ['Contrast', 100, 0, 200]], hs: [['Saturation', 100, 0, 300], ['Hue', 0, -180, 180]], blur: [['Blur (px)', 0, 0, 30]] }[kind]; const vals = defs.map(d => d[1]);
        const fstr = () => kind === 'bc' ? `brightness(${vals[0]}%) contrast(${vals[1]}%)` : kind === 'hs' ? `saturate(${vals[0]}%) hue-rotate(${vals[1]}deg)` : `blur(${vals[0]}px)`;
        const prev = () => { const c = mk(orig.width, orig.height); const g2 = c.getContext('2d'); g2.filter = fstr(); g2.drawImage(orig, 0, 0); l.c = c; paint(); };
        const body = h('div', { style: { width: '320px' } }, defs.map((d, i) => { const r = h('input', { type: 'range', min: d[2], max: d[3], value: d[1], style: { width: '100%' } }); r.oninput = () => { vals[i] = +r.value; prev(); }; return h('label', { style: { display: 'block', margin: '6px 0' } }, d[0], r); }));
        const ok = await dialog({ title: 'Adjust', body, host: win.body, buttons: [{ label: 'Apply', primary: true, value: true }, { label: 'Cancel', value: false }] });
        if (ok) { const keep = l.c; l.c = orig; snap(); l.c = keep; } else l.c = orig; draw(); }
      function rot(deg) { snap(); for (const l of layers) { const c = mk(l.c.height, l.c.width); const g2 = c.getContext('2d'); g2.translate(c.width / 2, c.height / 2); g2.rotate(deg * Math.PI / 180); g2.drawImage(l.c, -l.c.width / 2, -l.c.height / 2); const nx = deg > 0 ? H - l.y - l.c.height : l.y, ny = deg > 0 ? l.x : W - l.x - l.c.width; l.c = c; l.x = nx; l.y = ny; } [W, H] = [H, W]; draw(); fitZoom(); }
      function flip(horiz) { snap(); for (const l of layers) { const c = mk(l.c.width, l.c.height); const g2 = c.getContext('2d'); if (horiz) { g2.translate(c.width, 0); g2.scale(-1, 1); l.x = W - l.x - l.c.width; } else { g2.translate(0, c.height); g2.scale(1, -1); l.y = H - l.y - l.c.height; } g2.drawImage(l.c, 0, 0); l.c = c; } draw(); }
      async function resize() { const w = h('input', { class: 'input', type: 'number', value: W, style: { width: '100px' } }), hh = h('input', { class: 'input', type: 'number', value: H, style: { width: '100px' } }), lock = h('input', { type: 'checkbox', checked: true }); w.oninput = () => { if (lock.checked) hh.value = Math.round(w.value * H / W); }; hh.oninput = () => { if (lock.checked) w.value = Math.round(hh.value * W / H); };
        if (!(await dialog({ title: 'Resize picture', host: win.body, body: h('div', { class: 'br-grid' }, 'Width', w, 'Height', hh, h('span'), h('label', { class: 'small', style: { display: 'flex', gap: '6px' } }, lock, 'Keep the shape')) }))) return;
        const nw = Math.max(1, +w.value | 0), nh = Math.max(1, +hh.value | 0), sx = nw / W, sy = nh / H; snap(); for (const l of layers) { const c = mk(Math.max(1, Math.round(l.c.width * sx)), Math.max(1, Math.round(l.c.height * sy))); const g2 = c.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(l.c, 0, 0, c.width, c.height); l.c = c; l.x = Math.round(l.x * sx); l.y = Math.round(l.y * sy); } W = nw; H = nh; draw(); fitZoom(); }
      function flatten() { const c = mk(W, H); const g2 = c.getContext('2d'); for (const l of layers) { if (!l.vis) continue; g2.globalAlpha = l.op; g2.globalCompositeOperation = l.blend; g2.drawImage(l.c, l.x, l.y); } return c; }
      async function exportImg(as) { let p = path && !/\.tripix$/.test(path) ? path : null; if (as || !p) { p = await filePicker({ mode: 'save', host: win.body, name: (path ? baseName(path).replace(/\.\w+$/, '') : 'Picture') + '.png', start: `/Users/${me()}/Pictures` }); if (!p) return; if (!/\.(png|jpe?g|webp)$/i.test(p)) p += '.png'; } const jpg = /\.jpe?g$/i.test(p); const c = flatten(); if (jpg) { const c2 = mk(W, H); const g2 = c2.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, W, H); g2.drawImage(c, 0, 0); await API.write(p, await new Promise(r => c2.toBlob(r, 'image/jpeg', .92))); } else await API.write(p, await new Promise(r => c.toBlob(r, /webp$/i.test(p) ? 'image/webp' : 'image/png'))); path = p; draw(); Bus.emit('fs:changed', parentPath(p)); Notify.push({ app: 'TriPix', title: 'Saved', body: baseName(p), silent: true, timeout: 2500 }); }
      async function saveProj() { let p = await filePicker({ mode: 'save', host: win.body, name: 'Picture.tripix', start: `/Users/${me()}/Pictures` }); if (!p) return; if (!/\.tripix$/.test(p)) p += '.tripix'; await API.write(p, state()); path = p; draw(); }
      async function newDoc() { const w = h('input', { class: 'input', type: 'number', value: 1280 }), hh = h('input', { class: 'input', type: 'number', value: 720 }); if (!(await dialog({ title: 'New picture', host: win.body, body: h('div', { class: 'br-grid' }, 'Width', w, 'Height', hh) }))) return; W = +w.value || 1280; H = +hh.value || 720; const bg = mk(W, H); const g2 = bg.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, W, H); layers = [L('Background', bg)]; act = 0; path = null; undo.length = 0; draw(); fitZoom(); }
      const loadImg = src => new Promise((r, j) => { const im = new Image(); im.onload = () => r(im); im.onerror = j; im.src = src; });
      async function openImg(p) { if (/\.tripix$/.test(p)) { await restore(await API.readText(p)); path = p; draw(); fitZoom(); return; } const im = await loadImg(API.url(p)); W = im.naturalWidth; H = im.naturalHeight; const c = mk(W, H); c.getContext('2d').drawImage(im, 0, 0); layers = [L('Background', c)]; act = 0; path = p; undo.length = 0; draw(); fitZoom(); Settings.addRecent(p); }
      async function addImgLayer(p) { const im = await loadImg(API.url(p)); snap(); const c = mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); layers.splice(act + 1, 0, L(baseName(p), c, { x: Math.round((W - c.width) / 2), y: Math.round((H - c.height) / 2) })); act++; draw(); }
      win.el.addEventListener('paste', async e => { const f = [...(e.clipboardData || {}).items || []].find(i => i.type.startsWith('image/')); if (!f) return; const url = URL.createObjectURL(f.getAsFile()); const im = await loadImg(url); snap(); const c = mk(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); if (!layers.length) { W = im.width; H = im.height; } layers.splice(act + 1, 0, L('Pasted', c)); act = layers.length > 1 ? act + 1 : 0; draw(); fitZoom(); });
      win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'z') { e.preventDefault(); if (undo.length) { redo.push(state()); restore(undo.pop()); } } if (e.ctrlKey && e.key === 'y') { e.preventDefault(); if (redo.length) { undo.push(state()); restore(redo.pop()); } } if (e.ctrlKey && e.key === 's') { e.preventDefault(); exportImg(false); } }); win.el.tabIndex = -1;
      drawTools(); if (path) openImg(path); else { const bg = mk(W, H); const g2 = bg.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, W, H); layers = [L('Background', bg)]; draw(); setTimeout(fitZoom, 30); }
    } });
  Tri.fileApps.add('imgedit', ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'tripix'], { label: 'TriPix (edit with layers)' }); Tri.fileApps.add('imgedit', ['tripix'], { key: 'imgedit-proj', primary: true });

  // ============================================================ RoboHolics dashboard (71) and parts inventory (72) — shared through Firebase
  const RH = 'roboholics';
  const myName = () => Settings.get('roboName') || me();
  Apps.register('roboholics', { name: 'RoboHolics', keywords: 'robotics team dashboard projects tasks members meetings competition roboholics gis', icon: () => ti('#16a34a', '#052e16', '🤖'), width: 1100, height: 760, single: true,
    launch(win) {
      let tab = 'home', D = null; const body = h('div', { class: 'rh' }); const bar = h('div', { class: 'toolbar', style: { gap: '6px' } }); win.body.append(bar, body);
      const put = async (p, v) => { await fb(`${RH}/${p}`, 'PUT', v); await load(); };
      async function load() { try { D = (await fb(RH)) || {}; if (!D.projects) { D = { projects: { mybuddy: { name: 'MyBuddy', desc: 'Companion wearable', progress: 60, status: 'Building' }, savior: { name: 'SAVIOR', desc: 'Safety device', progress: 40, status: 'Testing' } }, tasks: {}, events: {}, notes: {}, members: {} }; await fb(RH, 'PATCH', D); } draw(); } catch (e) { body.innerHTML = ''; body.append(h('div', { class: 'empty', text: 'Could not reach the team database: ' + e.message })); } }
      function draw() {
        bar.innerHTML = ''; [['home', '🏠 Overview'], ['projects', '🛠 Projects'], ['tasks', '✅ Tasks'], ['meet', '📝 Meetings'], ['team', '👥 Team']].forEach(([k, l]) => bar.append(h('button', { class: 'btn' + (tab === k ? ' primary' : ''), text: l, onclick: () => { tab = k; draw(); } })));
        bar.append(h('div', { style: { flex: 1 } }), h('span', { class: 'small muted', text: 'You are ' + myName() }), h('button', { class: 'tbb', html: I.U.refresh, onclick: load }));
        body.innerHTML = ''; if (!D) return body.append(h('div', { class: 'muted', text: 'Loading…' }));
        const L2 = o => Object.entries(o || {}).map(([id, v]) => ({ id, ...v }));
        if (tab === 'home') {
          const ev = L2(D.events).filter(e => new Date(e.date) >= new Date(new Date().toDateString())).sort((a, b) => a.date.localeCompare(b.date))[0];
          const days = ev ? Math.ceil((new Date(ev.date) - new Date(new Date().toDateString())) / 864e5) : null;
          const mine = L2(D.tasks).filter(t => t.who === myName() && t.state !== 'done');
          body.append(h('div', { class: 'rh-grid' },
            h('div', { class: 'rh-card' }, h('h4', { text: '⏳ Next event' }), ev ? [h('div', { class: 'rh-big', text: days === 0 ? 'Today!' : days + ' days' }), h('div', { text: ev.title + ' · ' + new Date(ev.date).toDateString() })] : h('div', { class: 'muted', text: 'No events yet' }), h('button', { class: 'btn', style: { marginTop: '8px' }, text: '＋ Add event', onclick: async () => { const t = await promptBox('Event (e.g. WRO regional round)', '', win.body); if (!t) return; const d = await promptBox('Date (YYYY-MM-DD)', new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), win.body); if (d) put('events/' + uid(), { title: t, date: d }); } })),
            h('div', { class: 'rh-card' }, h('h4', { text: '✅ My tasks' }), mine.length ? mine.slice(0, 6).map(t => h('div', { class: 'small', text: '• ' + t.text + (t.due ? ' (by ' + t.due + ')' : '') })) : h('div', { class: 'muted small', text: 'Nothing assigned to you 🎉' })),
            ...L2(D.projects).map(p => h('div', { class: 'rh-card' }, h('h4', { text: '🛠 ' + p.name }), h('div', { class: 'small muted', text: (p.status || '') + ' · ' + (p.desc || '') }), h('div', { class: 'bar', style: { margin: '10px 0 4px' } }, h('i', { style: { width: (p.progress || 0) + '%' } })), h('div', { class: 'small', text: (p.progress || 0) + '% · ' + L2(D.tasks).filter(t => t.project === p.id && t.state !== 'done').length + ' open tasks' })))));
        }
        if (tab === 'projects') {
          body.append(h('button', { class: 'btn primary', text: '＋ New project', onclick: async () => { const n = await promptBox('Project name', '', win.body); if (n) put('projects/' + uid(), { name: n, desc: '', progress: 0, status: 'Idea' }); } }));
          const g = h('div', { class: 'rh-grid', style: { marginTop: '12px' } });
          for (const p of L2(D.projects)) { const pr = h('input', { type: 'range', min: 0, max: 100, value: p.progress || 0, style: { width: '100%' } }); pr.onchange = () => put(`projects/${p.id}/progress`, +pr.value);
            const st = h('select', { class: 'select' }, ['Idea', 'Designing', 'Building', 'Testing', 'Done', 'Patent filed'].map(s => h('option', { text: s, selected: p.status === s }))); st.onchange = () => put(`projects/${p.id}/status`, st.value);
            g.append(h('div', { class: 'rh-card' }, h('h4', { text: p.name }), h('div', { class: 'small muted', text: p.desc || 'No description', ondblclick: async () => { const d = await promptBox('Description', p.desc || '', win.body); if (d != null) put(`projects/${p.id}/desc`, d); } }), h('div', { style: { margin: '8px 0' } }, pr), st, h('button', { class: 'tbb', style: { marginLeft: '6px' }, html: I.U.trash, onclick: async () => { if (await confirmBox('Delete ' + p.name + '?', '', win.body, 'Delete')) put('projects/' + p.id, null); } }))); }
          body.append(g);
        }
        if (tab === 'tasks') {
          body.append(h('button', { class: 'btn primary', style: { marginBottom: '10px' }, text: '＋ New task', onclick: async () => { const t = await promptBox('Task', '', win.body); if (!t) return; const projs = L2(D.projects); const ps = h('select', { class: 'select' }, projs.map(p => h('option', { value: p.id, text: p.name }))); const who = h('input', { class: 'input', value: myName() }); const due = h('input', { class: 'input', type: 'date' }); if (await dialog({ title: 'Task details', host: win.body, body: h('div', { class: 'br-grid' }, 'Project', ps, 'Who', who, 'Due', due) })) put('tasks/' + uid(), { text: t, project: ps.value, who: who.value, due: due.value, state: 'todo', by: myName() }); } }));
          const k = h('div', { class: 'kan' });
          for (const [s, l] of [['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']]) { const col = h('div', { class: 'col' }, h('h4', { text: l })); col.ondragover = e => e.preventDefault(); col.ondrop = e => { const id = e.dataTransfer.getData('text/task'); if (id) put(`tasks/${id}/state`, s); };
            for (const t of L2(D.tasks).filter(x => (x.state || 'todo') === s)) { const el = h('div', { class: 'tk', draggable: true, oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Delete task', run: () => put('tasks/' + t.id, null) }]); } }, t.text, h('small', { text: [(D.projects[t.project] || {}).name, t.who, t.due].filter(Boolean).join(' · ') })); el.ondragstart = e => e.dataTransfer.setData('text/task', t.id); col.append(el); }
            k.append(col); }
          body.append(k);
        }
        if (tab === 'meet') {
          body.append(h('button', { class: 'btn primary', text: '＋ New meeting notes', onclick: async () => { const t = await promptBox('Meeting title', 'Team meeting ' + new Date().toLocaleDateString(), win.body); if (!t) return; const ta = h('textarea', { class: 'input', rows: 10, style: { width: '480px' }, placeholder: 'What did we decide? Who does what?' }); if (await dialog({ title: t, body: ta, host: win.body, buttons: [{ label: 'Save', primary: true, value: true }, { label: 'Cancel', value: false }] })) put('notes/' + uid(), { title: t, body: ta.value, t: Date.now(), by: myName() }); } }));
          for (const n of L2(D.notes).sort((a, b) => b.t - a.t)) body.append(h('div', { class: 'rh-card', style: { marginTop: '10px' } }, h('h4', { text: n.title }), h('div', { class: 'small muted', text: new Date(n.t).toLocaleString() + ' · ' + n.by }), h('div', { style: { whiteSpace: 'pre-wrap', marginTop: '6px' }, text: n.body })));
        }
        if (tab === 'team') {
          body.append(h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, h('button', { class: 'btn primary', text: 'Add me to the team', onclick: async () => { const n = await promptBox('Your name on the team', myName(), win.body); if (!n) return; const r = await promptBox('Your role (e.g. Coding, Electronics, Design)', '', win.body); Settings.set('roboName', n); put('members/' + n.replace(/[.#$\[\]/]/g, '_'), { name: n, role: r || '' }); } })));
          const g = h('div', { class: 'rh-grid', style: { marginTop: '12px' } }); for (const m of L2(D.members)) g.append(h('div', { class: 'rh-card' }, h('h4', { text: '👤 ' + m.name }), h('div', { class: 'muted small', text: m.role }), h('div', { class: 'small', text: L2(D.tasks).filter(t => t.who === m.name && t.state !== 'done').length + ' open tasks' }))); body.append(g);
        }
      }
      load(); const iv = setInterval(() => { if (!win.el.isConnected) return clearInterval(iv); if (document.activeElement && win.el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; load(); }, 20000);
    } });
  Apps.register('parts', { name: 'Parts Inventory', keywords: 'parts inventory components stock robotics electronics sensors motors servo esp32 borrow', icon: () => ti('#ca8a04', '#422006', '📦'), width: 1000, height: 700, single: true,
    launch(win) {
      let items = {}, q = '', cat = 'All'; const body = h('div', { class: 'rh parts' }); const bar = h('div', { class: 'toolbar', style: { gap: '6px' } }); win.body.append(bar, body);
      const CATS = ['All', 'Boards', 'Sensors', 'Motors', 'Power', 'Display', 'Wires & connectors', 'Tools', 'Other'];
      const load = async () => { try { items = (await fb(RH + '/parts')) || {}; if (!Object.keys(items).length) { items = { [uid()]: { name: 'ESP32 DevKit', cat: 'Boards', qty: 3, min: 1, where: 'Box A' }, [uid()]: { name: 'SG90 servo', cat: 'Motors', qty: 6, min: 4, where: 'Box B' }, [uid()]: { name: 'HC-SR04 ultrasonic', cat: 'Sensors', qty: 2, min: 2, where: 'Box A' } }; await fb(RH + '/parts', 'PUT', items); } draw(); } catch (e) { body.innerHTML = ''; body.append(h('div', { class: 'empty', text: 'Could not reach the team database: ' + e.message })); } };
      const save = async (id, v) => { await fb(`${RH}/parts/${id}`, v === null ? 'DELETE' : 'PUT', v === null ? undefined : v); await load(); };
      async function edit(id) { const p = id ? { ...items[id] } : { name: '', cat: 'Sensors', qty: 1, min: 0, where: '' }; const f = { name: h('input', { class: 'input', value: p.name }), cat: h('select', { class: 'select' }, CATS.slice(1).map(c => h('option', { text: c, selected: p.cat === c }))), qty: h('input', { class: 'input', type: 'number', value: p.qty }), min: h('input', { class: 'input', type: 'number', value: p.min || 0 }), where: h('input', { class: 'input', value: p.where || '', placeholder: 'Box, shelf…' }), link: h('input', { class: 'input', value: p.link || '', placeholder: 'Where to buy (optional)' }) };
        if (!(await dialog({ title: id ? 'Edit part' : 'New part', host: win.body, body: h('div', { class: 'br-grid', style: { width: '420px' } }, 'Name', f.name, 'Kind', f.cat, 'How many', f.qty, 'Warn below', f.min, 'Kept in', f.where, 'Link', f.link) }))) return; if (!f.name.value.trim()) return;
        save(id || uid(), { ...p, name: f.name.value.trim(), cat: f.cat.value, qty: +f.qty.value || 0, min: +f.min.value || 0, where: f.where.value, link: f.link.value }); }
      function draw() {
        bar.innerHTML = ''; const s = h('input', { class: 'input', placeholder: 'Search parts', value: q, style: { width: '200px' } }); s.oninput = Tri.debounce(() => { q = s.value.toLowerCase(); draw(); bar.querySelector('input').focus(); }, 250);
        const c = h('select', { class: 'select' }, CATS.map(x => h('option', { text: x, selected: x === cat }))); c.onchange = () => { cat = c.value; draw(); };
        const low = Object.values(items).filter(p => p.qty <= (p.min || 0)).length;
        bar.append(s, c, h('button', { class: 'btn primary', html: I.U.plus + 'Add part', onclick: () => edit(null) }), h('div', { style: { flex: 1 } }), low ? h('span', { style: { color: '#ff9b6b' }, text: `⚠ ${low} running low` }) : null,
          h('button', { class: 'tbb', text: '⬇ CSV', onclick: async () => { const p = `/Users/${me()}/Documents/Parts ${TriDateName()}.csv`; await API.write(p, 'name,kind,qty,min,where,borrowed by\n' + Object.values(items).map(x => [x.name, x.cat, x.qty, x.min, x.where, x.out || ''].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')); Notify.push({ title: 'Saved', body: baseName(p), actions: [{ label: 'Open', run: () => openFile(p) }] }); } }), h('button', { class: 'tbb', html: I.U.refresh, onclick: load }));
        body.innerHTML = ''; const t = h('table', {}, h('tr', {}, ['Part', 'Kind', 'How many', 'Kept in', 'Borrowed by', ''].map(x => h('th', { text: x }))));
        for (const [id, p] of Object.entries(items).filter(([, p]) => (cat === 'All' || p.cat === cat) && (!q || (p.name + ' ' + p.where).toLowerCase().includes(q))).sort((a, b) => a[1].name.localeCompare(b[1].name))) {
          const qty = h('input', { class: 'input qty', type: 'number', value: p.qty }); qty.onchange = () => save(id, { ...p, qty: +qty.value || 0 });
          t.append(h('tr', { class: p.qty <= (p.min || 0) ? 'low' : '' }, h('td', { text: p.name }), h('td', { class: 'muted', text: p.cat }), h('td', {}, qty), h('td', { text: p.where || '' }), h('td', { text: p.out || '—' }),
            h('td', {}, h('button', { class: 'tbb', text: p.out ? 'Return' : 'Borrow', onclick: () => save(id, { ...p, out: p.out ? null : myName() }) }), h('button', { class: 'tbb', html: I.U.edit, onclick: () => edit(id) }), h('button', { class: 'tbb', html: I.U.trash, onclick: async () => { if (await confirmBox('Remove ' + p.name + '?', '', win.body, 'Remove')) save(id, null); } }))));
        }
        body.append(t);
      }
      window.TriParts = { async addMany(list) { items = (await fb(RH + '/parts')) || {}; for (const n of list) { const f = Object.entries(items).find(([, p]) => p.name.toLowerCase() === n.toLowerCase()); if (!f) await fb(`${RH}/parts/${uid()}`, 'PUT', { name: n, cat: 'Other', qty: 0, min: 1, where: '' }); } } };
      load();
    } });

  // ============================================================ circuit sketcher (73)
  const PARTS = {
    esp32: { name: 'ESP32 DevKit', w: 120, h: 200, c: '#1f2937', pins: ['3V3', 'GND', 'D2', 'D4', 'D5', 'D12', 'D13', 'D14', 'D15', 'D18', 'D19', 'D21', 'D22', 'D23', 'D25', 'D26', 'D27', 'D32', 'D33', 'VIN'] },
    xiao: { name: 'XIAO ESP32-S3', w: 90, h: 110, c: '#111827', pins: ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', '3V3', 'GND', '5V'] },
    uno: { name: 'Arduino Uno', w: 170, h: 130, c: '#0f5f8a', pins: ['5V', '3V3', 'GND', 'A0', 'A1', 'A2', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'] },
    led: { name: 'LED', w: 40, h: 50, c: '#b91c1c', pins: ['+', '−'] }, res: { name: 'Resistor 220Ω', w: 70, h: 26, c: '#a16207', pins: ['1', '2'] }, btn: { name: 'Push button', w: 46, h: 46, c: '#374151', pins: ['1', '2'] },
    servo: { name: 'Servo SG90', w: 70, h: 50, c: '#1d4ed8', pins: ['SIG', '5V', 'GND'] }, sonar: { name: 'HC-SR04', w: 100, h: 46, c: '#0e7490', pins: ['VCC', 'TRIG', 'ECHO', 'GND'] }, l298: { name: 'L298N driver', w: 100, h: 90, c: '#b91c1c', pins: ['IN1', 'IN2', 'IN3', 'IN4', 'ENA', 'ENB', '12V', 'GND', '5V', 'OUT1', 'OUT2', 'OUT3', 'OUT4'] },
    motor: { name: 'DC motor', w: 60, h: 46, c: '#6b7280', pins: ['M+', 'M−'] }, oled: { name: 'OLED I2C', w: 80, h: 60, c: '#111827', pins: ['GND', 'VCC', 'SCL', 'SDA'] }, ir: { name: 'IR sensor', w: 60, h: 40, c: '#065f46', pins: ['VCC', 'GND', 'OUT'] }, buzzer: { name: 'Buzzer', w: 44, h: 44, c: '#111', pins: ['+', '−'] }, pot: { name: 'Potentiometer', w: 56, h: 50, c: '#1e40af', pins: ['1', 'W', '3'] }, bat: { name: 'Battery', w: 80, h: 40, c: '#15803d', pins: ['+', '−'] } };
  Apps.register('circuit', { name: 'Circuit Sketcher', keywords: 'circuit schematic wiring breadboard esp32 arduino diagram electronics robot wires', icon: () => ti('#059669', '#022c22', '🔧'), width: 1150, height: 760,
    launch(win, args) {
      let doc = { parts: [], wires: [] }, path = args.path || null, wiring = null, wcolor = '#ff8a3d';
      const NS = 'http://www.w3.org/2000/svg'; const S = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
      const svg = S('svg'); const pal = h('div', { class: 'pal' });
      const bar = h('div', { class: 'toolbar', style: { gap: '6px' } }, h('button', { class: 'tbb', html: I.U.open + 'Open', onclick: async () => { const p = await filePicker({ mode: 'open', host: win.body, filter: ['tricircuit'] }); if (p) { doc = await API.readJSON(p, doc); path = p; draw(); } } }), h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: save }),
        h('span', { class: 'small muted', text: 'Wire colour' }), ...['#ff8a3d', '#e5484d', '#111111', '#0090ff', '#46a758', '#ffd43b'].map(c => h('span', { class: 'ann-sw', style: { background: c, display: 'inline-block' }, onclick: () => wcolor = c })),
        h('div', { style: { flex: 1 } }), h('span', { class: 'small muted', text: 'Drag parts in · click a pin, then another pin, to wire · right-click to delete' }), h('button', { class: 'tbb', text: '📋 Parts list', onclick: bom }), h('button', { class: 'tbb', text: '🖼 Save picture', onclick: png }));
      win.body.append(bar, h('div', { class: 'cir' }, pal, svg));
      Object.entries(PARTS).forEach(([k, p]) => { const d = h('div', { draggable: true, text: p.name }); d.ondragstart = e => e.dataTransfer.setData('text/part', k); pal.append(d); });
      svg.addEventListener('dragover', e => e.preventDefault());
      svg.addEventListener('drop', e => { const k = e.dataTransfer.getData('text/part'); if (!k) return; const r = svg.getBoundingClientRect(); doc.parts.push({ id: uid(), k, x: Math.round((e.clientX - r.left) / 10) * 10, y: Math.round((e.clientY - r.top) / 10) * 10 }); draw(); });
      const pinPos = (p, i) => { const P2 = PARTS[p.k]; const n = P2.pins.length; const perSide = Math.ceil(n / 2); const left = i < perSide; const j = left ? i : i - perSide; const step = (P2.h - 16) / Math.max(1, perSide - 1 || 1); return [p.x + (left ? 0 : P2.w), p.y + 8 + j * (perSide > 1 ? step : 0) + (perSide === 1 ? P2.h / 2 - 8 : 0)]; };
      function draw() {
        svg.innerHTML = ''; const defs = S('defs'); const pat = S('pattern', { id: 'cg', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }); pat.append(S('circle', { cx: 1, cy: 1, r: 1, fill: 'rgba(255,255,255,.12)' })); defs.append(pat); svg.append(defs, S('rect', { width: '100%', height: '100%', fill: 'url(#cg)' }));
        for (const w of doc.wires) { const a = doc.parts.find(p => p.id === w.a), b = doc.parts.find(p => p.id === w.b); if (!a || !b) continue; const [x1, y1] = pinPos(a, w.ai), [x2, y2] = pinPos(b, w.bi); const mx = (x1 + x2) / 2; const path2 = S('path', { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, stroke: w.c, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }); path2.addEventListener('contextmenu', e => { e.preventDefault(); doc.wires.splice(doc.wires.indexOf(w), 1); draw(); }); svg.append(path2); }
        for (const p of doc.parts) {
          const P2 = PARTS[p.k]; const g = S('g', { transform: `translate(${p.x},${p.y})`, style: 'cursor:move' });
          g.append(S('rect', { width: P2.w, height: P2.h, rx: 8, fill: P2.c, stroke: 'rgba(255,255,255,.3)' }));
          const t = S('text', { x: P2.w / 2, y: P2.h / 2 + 4, 'text-anchor': 'middle', fill: '#fff', 'font-size': 11, 'font-family': 'Inter, sans-serif', 'font-weight': 600 }); t.textContent = P2.name; g.append(t);
          g.addEventListener('mousedown', e => { if (e.button) return; const sx = e.clientX, sy = e.clientY, ox = p.x, oy = p.y; const mm = ev => { p.x = Math.round((ox + ev.clientX - sx) / 10) * 10; p.y = Math.round((oy + ev.clientY - sy) / 10) * 10; draw(); }; const mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); }; addEventListener('mousemove', mm); addEventListener('mouseup', mu); });
          g.addEventListener('contextmenu', e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Delete ' + P2.name, run: () => { doc.parts = doc.parts.filter(x => x !== p); doc.wires = doc.wires.filter(w => w.a !== p.id && w.b !== p.id); draw(); } }]); });
          svg.append(g);
          P2.pins.forEach((pn, i) => { const [x, y] = pinPos(p, i); const c = S('circle', { cx: x, cy: y, r: 6, fill: wiring && wiring.p === p && wiring.i === i ? '#ffd43b' : '#d4d4d8', stroke: '#111', 'stroke-width': 1.5, style: 'cursor:crosshair' }); const lab = S('text', { x: x + (x === p.x ? 9 : -9), y: y + 4, 'text-anchor': x === p.x ? 'start' : 'end', fill: '#e5e7eb', 'font-size': 9.5, 'font-family': 'Consolas, monospace' }); lab.textContent = pn;
            c.addEventListener('mousedown', e => { e.stopPropagation(); if (!wiring) { wiring = { p, i }; draw(); } else { if (!(wiring.p === p && wiring.i === i)) doc.wires.push({ a: wiring.p.id, ai: wiring.i, b: p.id, bi: i, c: wcolor }); wiring = null; draw(); } });
            svg.append(c, lab); });
        }
        WM.setTitle(win, (path ? baseName(path) : 'New circuit') + ' — Circuit Sketcher');
      }
      async function save() { if (!path) { const p = await filePicker({ mode: 'save', host: win.body, name: 'Robot wiring.tricircuit', start: `/Users/${me()}/Documents` }); if (!p) return; path = /\.tricircuit$/.test(p) ? p : p + '.tricircuit'; } await API.writeJSON(path, doc); draw(); Bus.emit('fs:changed', parentPath(path)); }
      function bom() { const count = {}; doc.parts.forEach(p => count[PARTS[p.k].name] = (count[PARTS[p.k].name] || 0) + 1); const lines = Object.entries(count).map(([n, c]) => `${c} × ${n}`); const wl = doc.wires.map(w => { const a = doc.parts.find(p => p.id === w.a), b = doc.parts.find(p => p.id === w.b); return a && b ? `${PARTS[a.k].name} ${PARTS[a.k].pins[w.ai]} → ${PARTS[b.k].name} ${PARTS[b.k].pins[w.bi]}` : ''; }).filter(Boolean);
        dialog({ title: 'Parts list and wiring', body: h('pre', { style: { maxHeight: '50vh', overflow: 'auto', fontSize: '12px' }, text: lines.join('\n') + '\n\nWires:\n' + wl.join('\n') }), buttons: [{ label: 'Copy', value: 'c' }, Apps.get('parts') ? { label: 'Add missing parts to the inventory', value: 'inv' } : null, { label: 'Close', primary: true, value: null }].filter(Boolean) }).then(async v => { if (v === 'c') navigator.clipboard.writeText(lines.join('\n') + '\n\n' + wl.join('\n')); if (v === 'inv') { if (!window.TriParts) { Apps.open('parts'); await new Promise(r => setTimeout(r, 1500)); } await TriParts.addMany(Object.keys(count)); Notify.push({ title: 'Inventory updated', silent: true }); } }); }
      async function png() { const xml = new XMLSerializer().serializeToString(svg); const r = svg.getBoundingClientRect(); const im = new Image(); im.onload = async () => { const c = document.createElement('canvas'); c.width = r.width; c.height = r.height; const g = c.getContext('2d'); g.fillStyle = '#0f1a14'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0); const p = `/Users/${me()}/Pictures/Circuit ${TriDateName()}.png`; await API.write(p, await new Promise(res => c.toBlob(res))); Notify.push({ title: 'Saved', body: baseName(p), actions: [{ label: 'Open', run: () => openFile(p) }] }); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${r.width}" height="${r.height}"`)); }
      win.el.addEventListener('keydown', e => { if (e.key === 'Escape') { wiring = null; draw(); } if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } }); win.el.tabIndex = -1;
      (async () => { if (path) doc = await API.readJSON(path, doc); draw(); })();
    } });
  Tri.fileApps.add('circuit', ['tricircuit'], { primary: true });

  // ============================================================ STL viewer (74)
  async function stlScene(host, p, small) {
    const { THREE, STLLoader, OrbitControls } = await TriLib.three();
    const W = host.clientWidth || 300, H = host.clientHeight || 220; const rnd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); rnd.setPixelRatio(devicePixelRatio); rnd.setSize(W, H); host.append(rnd.domElement);
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, W / H, .1, 100000); scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.1)); const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(1, 2, 3); scene.add(dl);
    const geo = new STLLoader().parse(await (await fetch(API.url(p))).arrayBuffer()); geo.computeBoundingBox(); geo.center(); geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0xff8a3d, metalness: .1, roughness: .55 }); const mesh = new THREE.Mesh(geo, mat); mesh.rotation.x = -Math.PI / 2; scene.add(mesh);
    const bb = geo.boundingBox; const size = new THREE.Vector3(); bb.getSize(size); const r = size.length() / 2 || 10;
    const grid = new THREE.GridHelper(r * 4, 20, 0x888888, 0x444444); grid.position.y = -size.z / 2; if (!small) scene.add(grid);
    cam.position.set(r * 1.6, r * 1.2, r * 1.8); cam.lookAt(0, 0, 0);
    const ctl = new OrbitControls(cam, rnd.domElement); ctl.enableDamping = true; let alive = true;
    const loop = () => { if (!alive || !rnd.domElement.isConnected) return rnd.dispose(); ctl.update(); if (small) mesh.rotation.z += .01; rnd.render(scene, cam); requestAnimationFrame(loop); }; loop();
    // volume (signed tetrahedra)
    const pos = geo.attributes.position; let vol = 0; for (let i = 0; i < pos.count; i += 3) { const ax = pos.getX(i), ay = pos.getY(i), az = pos.getZ(i), bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1), cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2); vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6; }
    new ResizeObserver(() => { const w = host.clientWidth, hh = host.clientHeight; if (w && hh) { rnd.setSize(w, hh); cam.aspect = w / hh; cam.updateProjectionMatrix(); } }).observe(host);
    return { size, vol: Math.abs(vol), tris: pos.count / 3, mat, mesh, rnd, stop: () => alive = false };
  }
  // without WebGL (no graphics driver): a small software renderer, so the model still shows and turns
  function parseSTL(buf) {
    const dv = new DataView(buf); const n = dv.getUint32(80, true); const tris = [];
    if (84 + n * 50 === buf.byteLength) { for (let i = 0; i < n; i++) { const o = 84 + i * 50 + 12; tris.push([0, 1, 2].map(k => [dv.getFloat32(o + k * 12, true), dv.getFloat32(o + k * 12 + 4, true), dv.getFloat32(o + k * 12 + 8, true)])); } }
    else { const t = new TextDecoder().decode(buf); const v = [...t.matchAll(/vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g)].map(m => [+m[1], +m[2], +m[3]]); for (let i = 0; i + 2 < v.length; i += 3) tris.push([v[i], v[i + 1], v[i + 2]]); }
    return tris;
  }
  async function stlSoft(host, p, small) {
    const tris = parseSTL(await (await fetch(API.url(p))).arrayBuffer()); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const t of tris) for (const v of t) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k]); mx[k] = Math.max(mx[k], v[k]); }
    const c = mn.map((v, k) => (v + mx[k]) / 2), size = { x: mx[0] - mn[0], y: mx[1] - mn[1], z: mx[2] - mn[2] }; const R = Math.hypot(size.x, size.y, size.z) / 2 || 1;
    const cv = h('canvas'); host.append(cv); let ay = .7, ax = -.5, wire = false, col = [255, 138, 61], alive = true; const step = Math.max(1, Math.floor(tris.length / 40000));
    const draw = () => { const W = host.clientWidth || 300, H = host.clientHeight || 220; cv.width = W; cv.height = H; const g = cv.getContext('2d'); const s = Math.min(W, H) / (2.3 * R); const ca = Math.cos(ay), sa = Math.sin(ay), cb = Math.cos(ax), sb = Math.sin(ax);
      const tr = v => { let x = v[0] - c[0], y = v[2] - c[2], z = v[1] - c[1]; const x1 = x * ca - z * sa, z1 = x * sa + z * ca; const y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb; return [W / 2 + x1 * s, H / 2 - y1 * s, z2]; };
      const faces = []; for (let i = 0; i < tris.length; i += step) { const p3 = tris[i].map(tr); const ux = p3[1][0] - p3[0][0], uy = p3[1][1] - p3[0][1], vx = p3[2][0] - p3[0][0], vy = p3[2][1] - p3[0][1]; const nz = ux * vy - uy * vx; faces.push([p3, (p3[0][2] + p3[1][2] + p3[2][2]) / 3, nz]); }
      faces.sort((a, b) => b[1] - a[1]);
      for (const [p3, , nz] of faces) { const a0 = p3[0], a1 = p3[1], a2 = p3[2]; const ex = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]], ey = [a2[0] - a0[0], a2[1] - a0[1], a2[2] - a0[2]]; const n = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]]; const L = Math.hypot(...n) || 1; const lit = .35 + .65 * Math.abs((n[0] * .3 - n[1] * .6 + n[2] * .75) / L);
        g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]); g.closePath(); if (wire) { g.strokeStyle = `rgb(${col.join(',')})`; g.lineWidth = .6; g.stroke(); } else { g.fillStyle = `rgb(${col.map(x => Math.round(x * lit)).join(',')})`; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = .5; g.stroke(); } } };
    let drag = null; cv.onmousedown = e => drag = [e.clientX, e.clientY, ay, ax]; addEventListener('mouseup', () => drag = null); addEventListener('mousemove', e => { if (!drag || !cv.isConnected) return; ay = drag[2] + (e.clientX - drag[0]) / 150; ax = drag[3] + (e.clientY - drag[1]) / 150; draw(); });
    if (small) { const spin = () => { if (!cv.isConnected || !alive) return; ay += .02; draw(); setTimeout(() => requestAnimationFrame(spin), 60); }; spin(); } else draw();
    new ResizeObserver(() => draw()).observe(host);
    let vol = 0; for (const [a, b, d] of tris) vol += (a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6;
    return { size, vol: Math.abs(vol), tris: tris.length, mat: { set wireframe(v) { wire = v; draw(); }, get wireframe() { return wire; }, color: { set: hex => { col = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); draw(); } } }, rnd: { domElement: cv }, stop: () => alive = false };
  }
  const glOk = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  const stlAny = (host, p, small) => glOk ? stlScene(host, p, small).catch(() => stlSoft(host, p, small)) : stlSoft(host, p, small);
  window.TriSTL = { preview: async (p, box) => { box.style.height = '220px'; box.style.position = 'relative'; await stlAny(box, p, true); } };
  Apps.register('stl', { name: 'STL Viewer', keywords: '3d stl model viewer print 3d printing cad mesh', icon: () => ti('#ea580c', '#431407', '🧊'), width: 1000, height: 700,
    async launch(win, args) {
      const host = h('div', { class: 'stlw' }); win.body.append(host); let path = args.path;
      if (!path) { path = await filePicker({ mode: 'open', host: win.body, filter: ['stl'] }); if (!path) return WM.close(win); }
      WM.setTitle(win, baseName(path) + ' — STL Viewer');
      try { const s = await stlAny(host, path, false); const mm = v => v.toFixed(1) + ' mm';
        host.append(h('div', { class: 'stl-info', html: `<b>${esc(baseName(path))}</b><br>${mm(s.size.x)} × ${mm(s.size.y)} × ${mm(s.size.z)}<br>Volume ${(s.vol / 1000).toFixed(1)} cm³ · about ${(s.vol / 1000 * 1.24).toFixed(0)} g of PLA (solid)<br>${s.tris.toLocaleString()} triangles` }),
          h('div', { class: 'stl-btns' }, h('button', { class: 'btn', text: 'Wireframe', onclick: () => s.mat.wireframe = !s.mat.wireframe }), h('input', { type: 'color', value: '#ff8a3d', oninput: e => s.mat.color.set(e.target.value) }), h('button', { class: 'btn', text: '📷 Picture', onclick: async () => { const p = `/Users/${me()}/Pictures/${baseName(path).replace(/\.stl$/i, '')} ${TriDateName()}.png`; await API.write(p, await new Promise(r => s.rnd.domElement.toBlob(r))); Notify.push({ title: 'Saved', body: baseName(p), silent: true }); } })));
      } catch (e) { host.append(h('div', { class: 'empty', text: 'Could not open the model: ' + e.message })); }
    } });
  Tri.fileApps.add('stl', ['stl'], { primary: true });

  // ============================================================ LiteWing flight log viewer (75)
  Apps.register('flightlog', { name: 'Flight Logs', keywords: 'drone litewing flight log telemetry csv graph height battery roll pitch yaw crazyflie', icon: () => ti('#0ea5e9', '#0c4a6e', '🛸'), width: 1100, height: 780,
    launch(win, args) {
      const body = h('div', { class: 'fl' }); win.body.append(h('div', { class: 'toolbar', style: { gap: '6px' } }, h('button', { class: 'btn primary', html: I.U.open + 'Open a log (.csv / .txt)', onclick: async () => { const p = await filePicker({ mode: 'open', host: win.body, filter: ['csv', 'txt', 'log'] }); if (p) load(p); } }), h('span', { class: 'small muted', text: 'Columns are found by name: time, roll, pitch, yaw, height / z, x, y, battery / vbat, thrust' })), body);
      const COL = { t: /^(t|time|timestamp|ms|s|sec)/i, roll: /roll/i, pitch: /pitch/i, yaw: /yaw/i, z: /^(z|height|alt|altitude|range|stateEstimate\.z)/i, x: /^(x|stateEstimate\.x|pos_?x)/i, y: /^(y|stateEstimate\.y|pos_?y)/i, bat: /(bat|vbat|voltage|pm\.vbat)/i, thrust: /thrust|motor/i };
      function line(cv, series, labels, colors, yfmt) {
        const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * devicePixelRatio; cv.height = H * devicePixelRatio; const g = cv.getContext('2d'); g.scale(devicePixelRatio, devicePixelRatio);
        const all = series.flat().filter(isFinite); const mn = Math.min(...all), mx = Math.max(...all); const n = series[0].length; const X = i => 40 + i / Math.max(1, n - 1) * (W - 50), Y = v => H - 22 - (v - mn) / ((mx - mn) || 1) * (H - 40);
        g.fillStyle = getComputedStyle(cv).color; g.font = '11px Inter'; g.globalAlpha = .6; for (let k = 0; k <= 4; k++) { const v = mn + (mx - mn) * k / 4; g.fillText(yfmt(v), 2, Y(v) + 4); g.fillRect(38, Y(v), W - 48, .5); } g.globalAlpha = 1;
        series.forEach((s, j) => { g.strokeStyle = colors[j]; g.lineWidth = 1.8; g.beginPath(); s.forEach((v, i) => { if (!isFinite(v)) return; i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)); }); g.stroke(); g.fillStyle = colors[j]; g.fillText('● ' + labels[j], 46 + j * 90, 14); });
      }
      async function load(p) {
        const t = await API.readText(p); const rows = t.split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')); const sep = rows[0].includes(',') ? ',' : rows[0].includes(';') ? ';' : /\t/.test(rows[0]) ? '\t' : /\s+/;
        const head = rows[0].split(sep).map(s => s.trim()); const hasHead = head.some(x => isNaN(+x)); const data = rows.slice(hasHead ? 1 : 0).map(r => r.split(sep).map(Number));
        const idx = {}; for (const [k, re] of Object.entries(COL)) { const i = head.findIndex(h2 => re.test(h2)); if (i >= 0 && !Object.values(idx).includes(i)) idx[k] = i; }
        const col = k => idx[k] != null ? data.map(r => r[idx[k]]) : null;
        let time = col('t'); if (time && time[time.length - 1] > 10000) time = time.map(v => v / 1000); if (!time) time = data.map((_, i) => i / 10);
        const dur = time[time.length - 1] - time[0]; const z = col('z'), bat = col('bat');
        body.innerHTML = ''; WM.setTitle(win, baseName(p) + ' — Flight Logs');
        body.append(h('div', { class: 'stats' }, h('div', {}, h('b', { text: fmtT(dur) }), 'flight time'), z ? h('div', {}, h('b', { text: Math.max(...z.filter(isFinite)).toFixed(2) + (Math.max(...z) > 20 ? ' mm' : ' m') }), 'highest') : null, bat ? h('div', {}, h('b', { text: Math.min(...bat.filter(isFinite)).toFixed(2) + ' V' }), 'lowest battery') : null, h('div', {}, h('b', { text: data.length.toLocaleString() }), 'samples'), h('div', {}, h('b', { text: Object.keys(idx).filter(k => k !== 't').join(', ') || 'none' }), 'found')));
        const add = (title, keys, colors, fmt) => { const s = keys.map(col).filter(Boolean); if (!s.length) return; const cv = h('canvas'); body.append(h('b', { text: title }), cv); requestAnimationFrame(() => line(cv, s, keys.filter(k => col(k)), colors, fmt)); };
        add('Height', ['z'], ['#46d160'], v => v.toFixed(2)); add('Attitude (°)', ['roll', 'pitch', 'yaw'], ['#ff8a3d', '#4aa8ff', '#e5484d'], v => v.toFixed(0)); add('Battery (V)', ['bat'], ['#ffd43b'], v => v.toFixed(2)); add('Thrust', ['thrust'], ['#b77cff'], v => v.toFixed(0));
        const X2 = col('x'), Y2 = col('y'); if (X2 && Y2) { const cv = h('canvas', { style: { height: '320px' } }); body.append(h('b', { text: 'Path seen from above' }), cv); requestAnimationFrame(() => { const W = cv.clientWidth, H = cv.clientHeight; cv.width = W; cv.height = H; const g = cv.getContext('2d'); const mnx = Math.min(...X2), mxx = Math.max(...X2), mny = Math.min(...Y2), mxy = Math.max(...Y2); const s = Math.min((W - 40) / ((mxx - mnx) || 1), (H - 40) / ((mxy - mny) || 1)); g.strokeStyle = '#ff8a3d'; g.lineWidth = 2; g.beginPath(); X2.forEach((x, i) => { const px = 20 + (x - mnx) * s, py = H - 20 - (Y2[i] - mny) * s; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); g.fillStyle = '#46d160'; g.beginPath(); g.arc(20 + (X2[0] - mnx) * s, H - 20 - (Y2[0] - mny) * s, 6, 0, 7); g.fill(); g.fillStyle = '#e5484d'; g.beginPath(); g.arc(20 + (X2[X2.length - 1] - mnx) * s, H - 20 - (Y2[Y2.length - 1] - mny) * s, 6, 0, 7); g.fill(); }); }
      }
      if (args.path) load(args.path); else body.append(h('div', { class: 'empty', html: 'Open a log from your LiteWing drone (saved by your Python script as CSV).<br>Example header: <code>time,roll,pitch,yaw,z,vbat</code>' }));
    } });

  // ============================================================ PiCar-X remote (76)
  const PICAR_PY = `#!/usr/bin/env python3
# TrimangeesOS PiCar-X bridge — run on the Raspberry Pi:  sudo python3 picarx_bridge.py
# Then in TriPiCar on TrimangeesOS type the Pi's address (shown below when it starts).
import json, socket, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from picarx import Picarx
px = Picarx()
try:
    from vilib import Vilib
    Vilib.camera_start(vflip=False, hflip=False); Vilib.display(local=False, web=True)   # camera at http://<pi>:9000/mjpg
except Exception as e:
    print('camera off:', e)
class H(BaseHTTPRequestHandler):
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Access-Control-Allow-Headers', 'Content-Type'); self.send_header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    def do_OPTIONS(self):
        self.send_response(204); self.cors(); self.end_headers()
    def do_GET(self):
        d = {'distance': round(px.ultrasonic.read(), 1), 'line': px.get_grayscale_data()}
        self.send_response(200); self.cors(); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(json.dumps(d).encode())
    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))) or '{}')
        if 'angle' in b: px.set_dir_servo_angle(max(-35, min(35, b['angle'])))
        if 'speed' in b:
            s = max(-100, min(100, b['speed']))
            px.forward(s) if s > 0 else px.backward(-s) if s < 0 else px.stop()
        if 'pan' in b: px.set_cam_pan_angle(max(-90, min(90, b['pan'])))
        if 'tilt' in b: px.set_cam_tilt_angle(max(-35, min(65, b['tilt'])))
        self.send_response(200); self.cors(); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self, *a): pass
ip = socket.gethostbyname(socket.gethostname())
print('PiCar-X bridge ready — in TriPiCar type:', ip)
try:
    ThreadingHTTPServer(('0.0.0.0', 8765), H).serve_forever()
finally:
    px.stop()
`;
  Apps.register('picarx', { name: 'TriPiCar', keywords: 'picar-x robot car remote control raspberry pi drive camera sonar rover sunfounder', icon: () => ti('#2563eb', '#172554', '🏎️'), width: 1000, height: 640, single: true,
    launch(win) {
      let ip = Settings.get('picarIp') || '', speed = 40, angle = 0, pan = 0, tilt = 0, drive = 0, ok = false;
      const cam = h('div', { class: 'cam', text: 'Camera appears here after connecting' }); const dist = h('b', { text: '— cm' }); const st = h('div', { class: 'small muted', text: 'Not connected' });
      const ipIn = h('input', { class: 'input', value: ip, placeholder: 'Pi address, e.g. 192.168.1.42', style: { flex: 1 } });
      const send = async b => { if (!ip) return; try { await fetch(`http://${ip}:8765/`, { method: 'POST', body: JSON.stringify(b) }); } catch { st.textContent = 'Lost the car — is it on the same Wi-Fi?'; } };
      const sp = h('input', { type: 'range', min: 10, max: 100, value: speed }); sp.oninput = () => speed = +sp.value;
      const dirBtn = (t, d, a) => { const b = h('button', { text: t }); const go = () => { drive = d; angle = a; b.classList.add('on'); send({ speed: d * speed, angle: a }); }; const end = () => { b.classList.remove('on'); drive = 0; send({ speed: 0, angle: 0 }); }; b.onmousedown = go; b.onmouseup = end; b.onmouseleave = () => drive && end(); return b; };
      const panS = h('input', { type: 'range', min: -90, max: 90, value: 0 }), tiltS = h('input', { type: 'range', min: -35, max: 65, value: 0 }); panS.oninput = () => send({ pan: +panS.value }); tiltS.oninput = () => send({ tilt: +tiltS.value });
      win.body.append(h('div', { class: 'pcx' }, cam, h('div', { class: 'pad' },
        h('div', { style: { display: 'flex', gap: '6px' } }, ipIn, h('button', { class: 'btn primary', text: 'Connect', onclick: connect })), st,
        h('div', { class: 'dpad' }, dirBtn('↖', 1, -30), dirBtn('↑', 1, 0), dirBtn('↗', 1, 30), h('span'), h('button', { text: '■', onclick: () => send({ speed: 0, angle: 0 }) }), h('span'), dirBtn('↙', -1, -30), dirBtn('↓', -1, 0), dirBtn('↘', -1, 30)),
        h('label', { class: 'small' }, 'Speed', sp), h('label', { class: 'small' }, 'Camera left / right', panS), h('label', { class: 'small' }, 'Camera up / down', tiltS),
        h('div', { class: 'card', style: { padding: '10px' } }, '📏 Obstacle ', dist),
        h('div', { class: 'muted small', text: 'Keys: W A S D or the arrows. First time: save the bridge script to the Pi and run it there.' }),
        h('button', { class: 'btn', text: '💾 Save the Pi bridge script', onclick: async () => { const p = `/Users/${me()}/Documents/picarx_bridge.py`; await API.write(p, PICAR_PY); Notify.push({ app: 'TriPiCar', title: 'Saved picarx_bridge.py to Documents', body: 'Copy it to the Pi (e.g. with FileZilla/PuTTY) and run: sudo python3 picarx_bridge.py', timeout: 0, actions: [{ label: 'Open', run: () => Apps.open('studio', { path: p }) }] }); } }))));
      async function connect() { ip = ipIn.value.trim(); Settings.set('picarIp', ip); st.textContent = 'Connecting…'; try { const r = await fetch(`http://${ip}:8765/`, { signal: AbortSignal.timeout(4000) }); await r.json(); ok = true; st.textContent = '✅ Connected to the PiCar-X'; cam.innerHTML = ''; cam.append(h('img', { src: `http://${ip}:9000/mjpg`, onerror: () => { cam.textContent = 'No camera stream (is vilib installed on the Pi?)'; } })); poll(); } catch { ok = false; st.textContent = 'Could not reach it. Is the bridge script running, and is the Pi on the same Wi-Fi?'; } }
      async function poll() { if (!ok || !win.el.isConnected) return; try { const d = await (await fetch(`http://${ip}:8765/`)).json(); dist.textContent = d.distance + ' cm'; dist.style.color = d.distance > 0 && d.distance < 20 ? '#ff6b6b' : ''; } catch {} setTimeout(poll, 500); }
      const keys = new Set(); const kd = e => { if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return; const k = e.key.toLowerCase(); if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) || keys.has(k)) return; e.preventDefault(); keys.add(k); upd(); };
      const ku = e => { const k = e.key.toLowerCase(); if (keys.delete(k)) upd(); };
      const upd = () => { const f = keys.has('w') || keys.has('arrowup'), b = keys.has('s') || keys.has('arrowdown'), l = keys.has('a') || keys.has('arrowleft'), r = keys.has('d') || keys.has('arrowright'); send({ speed: (f ? 1 : b ? -1 : 0) * speed, angle: l ? -30 : r ? 30 : 0 }); };
      win.el.addEventListener('keydown', kd); win.el.addEventListener('keyup', ku); win.el.tabIndex = -1; win.onclose = () => send({ speed: 0, angle: 0 });
    } });

  // ============================================================ colour-tracking playground (77)
  Apps.register('colortrack', { name: 'Colour Lock Lab', keywords: 'colour color tracking hsv camera webcam robot vision cube threshold opencv esp32', icon: () => ti('#dc2626', '#1e3a8a', '🎯'), width: 1100, height: 700,
    async launch(win) {
      const s = Settings.get('ctHsv') || { h1: 0, h2: 12, s1: 120, s2: 255, v1: 70, v2: 255 };
      const video = h('video', { muted: true, playsinline: true, autoplay: true }); const cv1 = h('canvas', { width: 320, height: 240 }), cv2 = h('canvas', { width: 320, height: 240 }); const info = h('div', { class: 'small' }); const code = h('pre');
      const sliders = [['Hue from', 'h1', 0, 179], ['Hue to', 'h2', 0, 179], ['Sat from', 's1', 0, 255], ['Sat to', 's2', 255, 255], ['Bright from', 'v1', 0, 255], ['Bright to', 'v2', 0, 255]].map(([l, k, , mx]) => { const r = h('input', { type: 'range', min: 0, max: k[0] === 'h' ? 179 : 255, value: s[k] }); const v = h('span', { text: s[k] }); r.oninput = () => { s[k] = +r.value; v.textContent = r.value; Settings.set('ctHsv', s); writeCode(); }; return h('div', { class: 'sl' }, l, r, v); });
      const presets = { 'Red cube': { h1: 170, h2: 10, s1: 120, s2: 255, v1: 70, v2: 255 }, 'Green': { h1: 40, h2: 85, s1: 80, s2: 255, v1: 50, v2: 255 }, 'Blue': { h1: 95, h2: 130, s1: 100, s2: 255, v1: 50, v2: 255 }, 'Yellow': { h1: 20, h2: 35, s1: 100, s2: 255, v1: 100, v2: 255 } };
      win.body.append(h('div', { class: 'cllab' }, h('div', { class: 'vids' }, h('div', {}, h('b', { text: 'Camera (click a colour to lock onto it)' }), cv1), h('div', {}, h('b', { text: 'What the robot sees' }), cv2), info), h('div', { class: 'ctl' }, h('div', { style: { display: 'flex', gap: '4px', flexWrap: 'wrap' } }, Object.keys(presets).map(n => h('button', { class: 'btn', text: n, onclick: () => { Object.assign(s, presets[n]); Settings.set('ctHsv', s); sliders.forEach((el, i) => { const k = ['h1', 'h2', 's1', 's2', 'v1', 'v2'][i]; el.children[0].value = s[k]; el.children[1].textContent = s[k]; }); writeCode(); } }))), ...sliders, h('b', { text: 'Code for your ESP32 / Arduino' }), code, h('button', { class: 'btn', text: 'Copy code', onclick: () => navigator.clipboard.writeText(code.textContent) }))));
      function writeCode() { code.textContent = `// Colour Lock — HSV range (OpenCV scale: H 0-179, S/V 0-255)\nconst uint8_t H_MIN = ${s.h1}, H_MAX = ${s.h2};   // ${s.h1 > s.h2 ? 'wraps around red' : 'normal range'}\nconst uint8_t S_MIN = ${s.s1}, S_MAX = ${s.s2};\nconst uint8_t V_MIN = ${s.v1}, V_MAX = ${s.v2};\n\nbool matches(uint8_t h, uint8_t s, uint8_t v) {\n  bool hueOk = ${s.h1 > s.h2 ? '(h >= H_MIN || h <= H_MAX)' : '(h >= H_MIN && h <= H_MAX)'};\n  return hueOk && s >= S_MIN && s <= S_MAX && v >= V_MIN && v <= V_MAX;\n}\n`; }
      writeCode();
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } }); video.srcObject = stream; } catch (e) { info.textContent = 'No camera: ' + e.message; return; }
      const g1 = cv1.getContext('2d', { willReadFrequently: true }), g2 = cv2.getContext('2d');
      const hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hh = 0; if (d) { if (mx === r) hh = ((g - b) / d) % 6; else if (mx === g) hh = (b - r) / d + 2; else hh = (r - g) / d + 4; } hh = Math.round(hh * 30); if (hh < 0) hh += 180; return [hh, Math.round(mx ? d / mx * 255 : 0), Math.round(mx * 255)]; };
      cv1.onclick = e => { const r = cv1.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * 320), y = Math.floor((e.clientY - r.top) / r.height * 240); const d = g1.getImageData(Math.max(0, x - 3), Math.max(0, y - 3), 7, 7).data; let hs = [], ss = [], vs = []; for (let i = 0; i < d.length; i += 4) { const [hh, sa, va] = hsv(d[i], d[i + 1], d[i + 2]); hs.push(hh); ss.push(sa); vs.push(va); } const avg = a => a.reduce((x, y) => x + y, 0) / a.length; const hh = avg(hs); Object.assign(s, { h1: Math.round((hh - 10 + 180) % 180), h2: Math.round((hh + 10) % 180), s1: Math.max(0, Math.round(avg(ss) - 60)), s2: 255, v1: Math.max(0, Math.round(avg(vs) - 70)), v2: 255 }); Settings.set('ctHsv', s); sliders.forEach((el, i) => { const k = ['h1', 'h2', 's1', 's2', 'v1', 'v2'][i]; el.children[0].value = s[k]; el.children[1].textContent = s[k]; }); writeCode(); };
      const loop = () => { if (!win.el.isConnected) { stream.getTracks().forEach(t => t.stop()); return; } if (video.videoWidth) { g1.drawImage(video, 0, 0, 320, 240); const img = g1.getImageData(0, 0, 320, 240); const out = g2.createImageData(320, 240); let n = 0, sx = 0, sy = 0, x1 = 320, y1 = 240, x2 = 0, y2 = 0; const d = img.data;
          for (let i = 0, p = 0; i < d.length; i += 4, p++) { const [hh, sa, va] = hsv(d[i], d[i + 1], d[i + 2]); const hueOk = s.h1 <= s.h2 ? hh >= s.h1 && hh <= s.h2 : hh >= s.h1 || hh <= s.h2; const m = hueOk && sa >= s.s1 && sa <= s.s2 && va >= s.v1 && va <= s.v2; const v = m ? 255 : 0; out.data[i] = out.data[i + 1] = out.data[i + 2] = v; out.data[i + 3] = 255; if (m) { const x = p % 320, y = (p / 320) | 0; n++; sx += x; sy += y; if (x < x1) x1 = x; if (y < y1) y1 = y; if (x > x2) x2 = x; if (y > y2) y2 = y; } }
          g2.putImageData(out, 0, 0);
          if (n > 150) { const cx = sx / n, cy = sy / n; for (const g of [g1, g2]) { g.strokeStyle = '#ff3b3b'; g.lineWidth = 2; g.strokeRect(x1, y1, x2 - x1, y2 - y1); g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); } const off = Math.round((cx - 160) / 160 * 100); info.textContent = `Locked ✔  centre x=${cx.toFixed(0)} y=${cy.toFixed(0)} · size ${n} px · ${off < -15 ? 'turn LEFT' : off > 15 ? 'turn RIGHT' : 'straight ahead'} (${off}%)`; } else info.textContent = 'Nothing matches — click the object on the left, or move the sliders.'; }
        requestAnimationFrame(loop); };
      loop();
    } });
})();
