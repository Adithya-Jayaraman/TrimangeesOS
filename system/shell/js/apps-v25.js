// TrimangeesOS Max 2.5 — battery and power modes, emoji picker (Win+.), clipboard history from every program (Win+V),
// taskbar thumbnails, Alt+Tab with previews (also Chrome and Windows apps), "Send in ChatTrimangees", Recycle Bin auto-empty.
(() => {
  const { h, Apps, WM, Notify, Settings, Bus } = Tri;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = p => fetch(p, { cache: 'no-store' }).then(r => r.json());
  const post = (p, b) => fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }).then(r => r.json());
  const me = () => Settings.user;
  const css = document.createElement('style');
  css.textContent = `
  #tray-bat{display:flex;align-items:center;gap:3px;font-size:12px;cursor:pointer}#tray-bat svg{width:18px;height:18px}
  .pw-fly{position:fixed;bottom:56px;width:300px;background:var(--flyout,#1f242c);border:1px solid var(--border,#333a45);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.45);padding:14px;z-index:9000;color:var(--text,#eee)}
  .pw-fly .big{font-size:26px;font-weight:700}.pw-fly .modes{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:12px 0 6px}
  .pw-fly .modes button{padding:9px 4px;border-radius:9px;border:1px solid var(--border,#333a45);background:transparent;color:inherit;cursor:pointer;font:inherit;font-size:12px}
  .pw-fly .modes button.on{background:var(--accent);border-color:var(--accent);color:#1b1f27;font-weight:600}
  .emo-panel{position:fixed;width:380px;height:420px;background:var(--flyout,#1f242c);border:1px solid var(--border,#333a45);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.5);z-index:9500;display:flex;flex-direction:column;overflow:hidden;color:var(--text,#eee)}
  .emo-panel input{margin:10px;padding:8px 10px;border-radius:9px;border:1px solid var(--border,#333a45);background:rgba(0,0,0,.2);color:inherit;font:inherit;outline:none}
  .emo-tabs{display:flex;gap:2px;padding:0 8px}.emo-tabs button{flex:1;background:none;border:0;font-size:17px;padding:5px 0;border-radius:7px;cursor:pointer;opacity:.6}.emo-tabs button.on,.emo-tabs button:hover{opacity:1;background:rgba(255,255,255,.08)}
  .emo-grid{flex:1;overflow:auto;padding:6px 10px;display:grid;grid-template-columns:repeat(8,1fr);align-content:start;gap:2px}
  .emo-grid button{font-size:24px;background:none;border:0;border-radius:8px;padding:4px 0;cursor:pointer}.emo-grid button:hover{background:rgba(255,255,255,.1)}
  .emo-grid .h{grid-column:1/-1;font-size:11.5px;color:var(--text2,#9aa3af);padding:6px 2px 2px;font-weight:600}
  .tb-thumbs{position:fixed;bottom:54px;display:flex;gap:8px;padding:8px;background:var(--flyout,#1f242c);border:1px solid var(--border,#333a45);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.45);z-index:8900}
  .tb-thumb{width:220px;cursor:pointer;border-radius:8px;padding:6px;position:relative}.tb-thumb:hover{background:rgba(255,255,255,.07)}
  .tb-thumb .tt{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:5px;display:flex;gap:6px;align-items:center}.tb-thumb .tt svg{width:14px;height:14px;flex:none}
  .tb-thumb .x{position:absolute;right:6px;top:4px;opacity:0;background:#c42b1c;border:0;color:#fff;border-radius:5px;width:20px;height:20px;cursor:pointer}.tb-thumb:hover .x{opacity:1}
  .thumb-box{width:208px;height:130px;overflow:hidden;border-radius:6px;background:rgba(0,0,0,.25);position:relative;pointer-events:none}
  .thumb-box>.window{position:absolute!important;left:0!important;top:0!important;transform-origin:0 0;box-shadow:none!important;animation:none!important;transition:none!important}
  #alttab.v25{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;max-width:92vw}
  #alttab.v25 .at{width:232px;padding:8px;border-radius:10px;cursor:pointer}#alttab.v25 .at.sel{background:rgba(255,255,255,.14);outline:2px solid var(--accent)}
  #alttab.v25 .at .tt{display:flex;gap:7px;align-items:center;font-size:12.5px;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#alttab.v25 .at .tt svg{width:16px;height:16px;flex:none}
  #alttab.v25 .nat{width:208px;height:130px;border-radius:6px;background:rgba(0,0,0,.3);display:grid;place-items:center}#alttab.v25 .nat img,#alttab.v25 .nat svg{width:54px;height:54px}
  `;
  document.head.append(css);

  // ================= 1. window previews (used by the taskbar and Alt+Tab) =================
  preview.n = 0;
  window.TriPreview = (w, W, H) => preview(w, W, H);
  function preview(win, W = 208, H = 130) {
    const box = h('div', { class: 'thumb-box' });
    try {
      const c = win.el.cloneNode(true);
      c.removeAttribute('id');
      // give the copy's internal names (icon gradients…) their own suffix, so the copy never clashes with the real window
      const k = '_p' + (++preview.n); const map = {};
      c.querySelectorAll('[id]').forEach(e => { map[e.id] = e.id + k; e.id = e.id + k; });
      if (Object.keys(map).length) c.querySelectorAll('[fill^="url(#"],[stroke^="url(#"],[filter^="url(#"],[clip-path^="url(#"],[mask^="url(#"],use').forEach(e => {
        for (const a of ['fill', 'stroke', 'filter', 'clip-path', 'mask', 'href', 'xlink:href']) { const v = e.getAttribute(a); if (!v) continue; const m = /#([^)"']+)/.exec(v); if (m && map[m[1]]) e.setAttribute(a, v.replace('#' + m[1], '#' + map[m[1]])); } });
      c.querySelectorAll('iframe,webview,video,canvas').forEach(e => { const r = h('div', { style: { width: e.offsetWidth + 'px', height: e.offsetHeight + 'px', background: 'rgba(0,0,0,.35)' } }); e.replaceWith(r); });
      const ww = win.el.offsetWidth || 800, wh = win.el.offsetHeight || 500, sc = Math.min(W / ww, H / wh);
      c.style.cssText += `;width:${ww}px;height:${wh}px;transform:scale(${sc});display:flex;visibility:visible;opacity:1`;
      c.classList.remove('min', 'hidden');
      box.append(c);
    } catch {}
    return box;
  }

  // ================= 2. taskbar thumbnails =================
  let thumbs = null, thumbT = 0, leaveT = 0;
  const closeThumbs = () => { clearTimeout(thumbT); thumbs && thumbs.remove(); thumbs = null; };
  document.addEventListener('mouseover', e => {
    const b = e.target.closest && e.target.closest('#tb-center .tbtn[data-app]');
    if (thumbs && ((e.target.closest && e.target.closest('.tb-thumbs')) || b)) clearTimeout(leaveT);
    if (!b) { if (thumbs && !(e.target.closest && e.target.closest('.tb-thumbs'))) { clearTimeout(leaveT); leaveT = setTimeout(closeThumbs, 300); } clearTimeout(thumbT); return; }
    if (b.dataset.app === (thumbs && thumbs.dataset.app)) return;
    clearTimeout(thumbT);
    thumbT = setTimeout(() => {
      const wins = WM.wins.filter(w => w.app === b.dataset.app && w.desk === WM.desk);
      if (!wins.length || Settings.get('tbThumbs') === false) return;
      closeThumbs();
      thumbs = h('div', { class: 'tb-thumbs', 'data-app': b.dataset.app });
      for (const w of wins) thumbs.append(h('div', { class: 'tb-thumb', onclick: () => { closeThumbs(); WM.focus(w); } },
        h('div', { class: 'tt', html: (w.icon || '') + `<span>${esc(w.title || '')}</span>` }), preview(w),
        h('button', { class: 'x', title: 'Close', text: '✕', onclick: ev => { ev.stopPropagation(); WM.close(w); closeThumbs(); } })));
      document.body.append(thumbs);
      const r = b.getBoundingClientRect(); thumbs.style.left = Math.max(8, Math.min(innerWidth - thumbs.offsetWidth - 8, r.left + r.width / 2 - thumbs.offsetWidth / 2)) + 'px';
    }, 450);
  });
  document.addEventListener('mousedown', e => { if (thumbs && !(e.target.closest && e.target.closest('.tb-thumbs'))) closeThumbs(); });

  // ================= 3. Alt+Tab with previews, including Chrome and Windows apps =================
  let at = null;
  function nativeWins() { try { return (window.TriNative && TriNative.windows) || []; } catch { return []; } }
  function altTab(dir) {
    if (!at) {
      const mine = WM.wins.filter(w => w.desk === WM.desk).sort((a, b) => (b.el.style.zIndex | 0) - (a.el.style.zIndex | 0)).map(w => ({ kind: 'tri', w }));
      const nat = nativeWins().map(n => ({ kind: 'native', n }));
      const list = [...mine, ...nat]; if (!list.length) return;
      at = { list, i: 0, el: h('div', { id: 'alttab', class: 'v25' }) }; document.body.append(at.el);
    }
    at.i = (at.i + dir + at.list.length) % at.list.length;
    at.el.innerHTML = '';
    at.list.forEach((it, i) => at.el.append(h('div', { class: 'at' + (i === at.i ? ' sel' : ''), onclick: () => { at.i = i; endAltTab(); } },
      h('div', { class: 'tt', html: it.kind === 'tri' ? (it.w.icon || '') + `<span>${esc(it.w.title || '')}</span>` : `<span>${esc(it.n.title || it.n.cls || 'Window')}</span>` }),
      it.kind === 'tri' ? preview(it.w) : h('div', { class: 'nat', html: /chrome/i.test(it.n.cls || '') ? (Apps.icon('chrome') || '🌐') : (Apps.icon('winapps') || '🪟') }))));
  }
  function endAltTab() {
    if (!at) return; const it = at.list[at.i]; at.el.remove(); at = null;
    if (!it) return;
    if (it.kind === 'tri') WM.focus(it.w);
    else post('/api/native/window', { id: it.n.id, action: 'activate' }).catch(() => {});
  }
  document.addEventListener('keydown', e => {
    if (e.altKey && e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); altTab(e.shiftKey ? -1 : 1); }
    else if (at && e.key === 'Escape') { at.el.remove(); at = null; }
  }, true);
  document.addEventListener('keyup', e => { if (at && (e.key === 'Alt' || !e.altKey)) endAltTab(); }, true);
  // a real PC: openbox hands Alt+Tab to TrimangeesOS through the server
  (async function listen() {
    if (!window.TriNative || !TriNative.iso) { setTimeout(listen, 5000); return; }
    try { const r = await get('/api/shell/wait'); const ev = r && r.ev;
      if (ev) Bus.emit('shellev', ev);   // 2.9: every event from the PC (keys, gestures, sleep…) for the other modules
      if (ev && ev.type === 'key' && ev.k.startsWith('alttab')) { altTab(ev.k === 'alttab-back' ? -1 : 1); clearTimeout(listen.t); listen.t = setTimeout(() => { if (at) endAltTab(); }, 2500); }
    } catch { await new Promise(r => setTimeout(r, 3000)); }
    listen();
  })();

  // ================= 4. battery and power modes =================
  const B = window.TriBattery = { info: null, mode: 'balanced', warned: 0 };
  const batIcon = (lv, ch) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M21.5 10.5v3"/><rect x="4.2" y="8.7" width="${Math.max(1, 13.6 * lv / 100)}" height="6.6" rx=".8" fill="${lv <= 15 && !ch ? '#ff5b55' : 'currentColor'}" stroke="none"/>${ch ? '<path d="M11.5 7.5l-2.5 5h3l-1.5 4" stroke="#ffd34d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
  const timeText = b => b.minutes == null ? '' : (b.charging ? 'full in ' : '') + (b.minutes >= 60 ? Math.floor(b.minutes / 60) + ' h ' : '') + (b.minutes % 60) + ' min' + (b.charging ? '' : ' left');
  async function readBattery() {
    let b = null, mode = B.mode;
    try { const r = await get('/api/hw/battery'); b = r.battery; mode = r.mode || mode; } catch {}
    if (!b && navigator.getBattery) { try { const nb = await navigator.getBattery(); if (nb && !(nb.level === 1 && nb.charging && nb.dischargingTime === Infinity && !nb.chargingTime)) b = { level: Math.round(nb.level * 100), charging: nb.charging, minutes: nb.charging ? (isFinite(nb.chargingTime) ? Math.round(nb.chargingTime / 60) : null) : (isFinite(nb.dischargingTime) ? Math.round(nb.dischargingTime / 60) : null) }; } catch {} }
    B.info = b; B.mode = mode;
    const el = document.getElementById('tray-bat'); if (!el) return;
    if (!b) { el.innerHTML = ''; return; }
    { const v = batIcon(b.level, b.charging) + (Settings.get('batPct') === false ? '' : `<span>${b.level}%</span>`); if (el.__v !== v) { el.__v = v; el.innerHTML = v; } }
    el.title = `Battery ${b.level}%${b.charging ? ' — charging' : ''}${timeText(b) ? ' — ' + timeText(b) : ''}`;
    if (!el.dataset.v25) { el.dataset.v25 = 1; el.addEventListener('click', e => { e.stopPropagation(); powerFly(el); }); }
    // warnings and automatic battery saver
    if (!b.charging) {
      if (b.level <= 10 && B.warned !== 10) { B.warned = 10; Notify.push({ app: 'Battery', title: 'Battery very low: ' + b.level + '%', body: 'Plug in the charger soon. Save your work.', timeout: 0 }); }
      else if (b.level <= 20 && B.warned < 20 && B.warned !== 10) { B.warned = 20; Notify.push({ app: 'Battery', title: 'Battery low: ' + b.level + '%', body: Settings.get('autoSaver') !== false && B.mode !== 'saver' ? 'Battery saver is now on.' : 'Plug in the charger.', timeout: 10000 }); if (Settings.get('autoSaver') !== false && B.mode !== 'saver') setMode('saver', true); }
    } else { if (B.warned && B.autoSaverOn) { setMode('balanced', true); B.autoSaverOn = false; } B.warned = 0; }
  }
  async function setMode(m, auto) {
    await post('/api/hw/power-mode', { mode: m }).catch(() => {});
    B.mode = m; if (auto) B.autoSaverOn = m === 'saver';
    if (m === 'saver') { if (!Settings.get('efficiency')) { Settings.set('efficiency', true); B.effBySaver = true; } }
    else if (B.effBySaver) { Settings.set('efficiency', false); B.effBySaver = false; }
    Bus.emit('power:mode', m);
  }
  function powerFly(anchor) {
    document.querySelectorAll('.pw-fly').forEach(x => x.remove());
    const b = B.info; if (!b) return;
    const f = h('div', { class: 'pw-fly' });
    const draw = () => { f.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><div style="width:44px">${batIcon(b.level, b.charging)}</div><div><div class="big">${b.level}%</div><div class="small muted">${b.charging ? 'Charging' : 'On battery'}${timeText(b) ? ' · ' + timeText(b) : ''}</div></div></div>
      <div class="modes">${[['saver', '🍃 Battery saver'], ['balanced', '⚖️ Balanced'], ['performance', '🚀 Best performance']].map(([k, l]) => `<button data-m="${k}" class="${B.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="small muted">Battery saver also turns on efficiency mode (no glass or animations).</div>`;
      f.querySelectorAll('[data-m]').forEach(x => x.onclick = async () => { await setMode(x.dataset.m); draw(); }); };
    draw(); document.body.append(f);
    const r = anchor.getBoundingClientRect(); f.style.left = Math.min(innerWidth - 312, Math.max(8, r.left - 140)) + 'px';
    setTimeout(() => document.addEventListener('mousedown', function c(e) { if (!f.contains(e.target)) { f.remove(); document.removeEventListener('mousedown', c); } }), 0);
  }
  setTimeout(readBattery, 2500); setInterval(readBattery, 30000);

  // ================= 5. emoji picker: Win+. or Ctrl+Alt+. =================
  const EMO = {
    '😀': ['Smileys', '😀 grin 😃 smile 😄 happy 😁 beam 😆 laugh 😅 sweat 🤣 rofl 😂 joy 🙂 slight 🙃 upside 😉 wink 😊 blush 😇 angel 🥰 love 😍 heart-eyes 🤩 star 😘 kiss 😋 yum 😛 tongue 😜 crazy 🤪 zany 🤓 nerd 😎 cool 🤔 think 🤨 raised 😐 neutral 😑 blank 😶 silent 🙄 eyeroll 😏 smirk 😬 grimace 😌 relieved 😔 pensive 😪 sleepy 😴 sleep 😷 mask 🤒 sick 🤕 hurt 🤢 nausea 🥵 hot 🥶 cold 😵 dizzy 🤯 mindblown 🥳 party 🥺 pleading 😢 cry 😭 sob 😤 huff 😠 angry 😡 rage 🤬 swear 😱 scream 😨 fear 😰 anxious 😳 flushed 🤗 hug 🤫 shush 🤭 oops 🫡 salute 💀 skull 👻 ghost 👽 alien 🤖 robot 💩 poop 😺 cat'],
    '👍': ['People', '👍 thumbsup 👎 thumbsdown 👏 clap 🙌 raise 🙏 pray 🤝 handshake 👋 wave ✌️ peace 🤞 fingers-crossed 👌 ok 🤘 rock ✊ fist 👊 punch 💪 strong 👀 eyes 🧠 brain 🫶 heart-hands ✋ hand 🤙 call 👉 right 👈 left 👆 up 👇 down ☝️ point 🧑‍💻 coder 🧑‍🔬 scientist 🧑‍🏫 teacher 🧑‍🚀 astronaut 🧑‍🔧 mechanic 🏃 run 🚴 bike 🧘 yoga 👨‍👩‍👦 family'],
    '🐶': ['Animals', '🐶 dog 🐱 cat 🐦 bird 🦜 parrot 🐧 penguin 🦅 eagle 🦉 owl 🐢 turtle 🐍 snake 🦎 lizard 🐠 fish 🐬 dolphin 🐳 whale 🦈 shark 🐙 octopus 🦋 butterfly 🐝 bee 🐞 ladybug 🦖 t-rex 🦕 dino 🐘 elephant 🦁 lion 🐯 tiger 🐒 monkey 🦒 giraffe 🐴 horse 🐮 cow 🐷 pig 🐸 frog 🐰 rabbit 🦊 fox 🐻 bear 🐼 panda 🐨 koala 🌲 tree 🌳 oak 🌴 palm 🌵 cactus 🌸 blossom 🌻 sunflower 🍀 clover 🍁 leaf'],
    '🍕': ['Food', '🍕 pizza 🍔 burger 🍟 fries 🌭 hotdog 🌮 taco 🍜 noodles 🍛 curry 🍚 rice 🍙 onigiri 🍣 sushi 🥟 dumpling 🍪 cookie 🍩 donut 🎂 cake 🍰 shortcake 🧁 cupcake 🍫 chocolate 🍬 candy 🍭 lollipop 🍦 icecream 🍎 apple 🍌 banana 🍇 grapes 🍉 watermelon 🍓 strawberry 🥭 mango 🍍 pineapple 🥥 coconut 🥕 carrot 🌽 corn 🥚 egg 🧀 cheese 🥪 sandwich ☕ coffee 🍵 tea 🥤 soda 🧃 juice 🥛 milk'],
    '⛈️': ['Weather', '☀️ sun 🌤️ sun-cloud ⛅ partly-cloudy 🌥️ cloudy-sun ☁️ cloud 🌦️ sun-rain 🌧️ rain ⛈️ thunderstorm 🌩️ lightning ⚡ zap 🌨️ snow ❄️ snowflake ☃️ snowman 🌬️ wind 🌪️ tornado 🌫️ fog 🌈 rainbow ☔ umbrella 💧 drop 🌊 wave 🔥 fire 🌙 moon 🌕 full-moon 🌑 new-moon ⭐ star 🌟 glow ✨ sparkles ☄️ comet 🪐 saturn 🌍 earth 🌎 americas 🌏 asia 🛰️ satellite 🔭 telescope 🌡️ thermometer 🌅 sunrise 🌄 mountain-sunrise 🌇 sunset 🌌 milkyway'],
    '⚽': ['Activities', '⚽ football 🏀 basketball 🏏 cricket 🏸 badminton 🎾 tennis 🏓 pingpong ♟️ chess 🎮 game 🕹️ joystick 🎲 dice 🧩 puzzle 🎯 target 🏆 trophy 🥇 gold 🥈 silver 🥉 bronze 🏅 medal 🎉 tada 🎊 confetti 🎈 balloon 🎁 gift 🎨 art 🎭 theatre 🎬 movie 🎤 mic 🎧 headphones 🎸 guitar 🎹 piano 🥁 drum 🎵 music 🎶 notes 📸 camera ✈️ plane 🚀 rocket 🚗 car 🚲 bicycle 🚆 train 🛸 ufo'],
    '💡': ['Objects', '💡 idea 🔋 battery 🔌 plug 💻 laptop 🖥️ desktop ⌨️ keyboard 🖱️ mouse 📱 phone ☎️ telephone 📷 camera 🎥 video 📺 tv 🔧 wrench 🔨 hammer 🪛 screwdriver ⚙️ gear 🧲 magnet 🔬 microscope 🧪 testtube ⚗️ alembic 🧬 dna 📡 antenna 🔦 torch 🕯️ candle 📚 books 📖 book 📝 memo ✏️ pencil 📎 clip 📌 pin 📁 folder 🗂️ files 📅 calendar ⏰ alarm ⌛ hourglass 🔒 lock 🔑 key 🛠️ tools 🤖 robot 🦾 arm 🛩️ drone'],
    '❤️': ['Symbols', '❤️ heart 🧡 orange-heart 💛 yellow-heart 💚 green-heart 💙 blue-heart 💜 purple-heart 🖤 black-heart 🤍 white-heart 💔 broken 💯 100 ✅ check ❌ cross ⚠️ warning ❓ question ❗ exclaim 💤 zzz 🔴 red 🟠 orange 🟡 yellow 🟢 green 🔵 blue 🟣 purple ⚫ black ⚪ white ➡️ right ⬅️ left ⬆️ up ⬇️ down 🔄 repeat ♻️ recycle 🆗 ok 🆕 new 🔝 top ➕ plus ➖ minus ✖️ times ➗ divide ♾️ infinity ™️ tm ©️ copyright'],
  };
  let emoPanel = null, emoTarget = null, emoRange = null;
  const recentEmo = () => Settings.get('emoRecent') || [];
  function insertEmoji(em) {
    Settings.set('emoRecent', [em, ...recentEmo().filter(x => x !== em)].slice(0, 24));
    const t = emoTarget;
    if (t && t.isConnected && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && /^(text|search|url|email|)$/.test(t.type)))) {
      t.focus(); const s = t.selectionStart ?? t.value.length, e = t.selectionEnd ?? s; t.setRangeText(em, s, e, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (t && t.isConnected && t.isContentEditable) { t.focus(); if (emoRange) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(emoRange); } document.execCommand('insertText', false, em); return; }
    navigator.clipboard.writeText(em).then(() => Notify.push({ app: 'Emoji', title: em + ' copied', body: 'Paste it with Ctrl+V.', timeout: 2500, silent: true })).catch(() => {});
  }
  function emojiPanel() {
    if (emoPanel) { emoPanel.remove(); emoPanel = null; return; }
    emoTarget = document.activeElement; const sel = getSelection(); emoRange = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    const p = emoPanel = h('div', { class: 'emo-panel' });
    const q = h('input', { placeholder: 'Search emoji (e.g. storm, robot, happy)' });
    const tabs = h('div', { class: 'emo-tabs' }), grid = h('div', { class: 'emo-grid' });
    const all = Object.values(EMO).flatMap(([cat, s]) => { const t = s.split(' '); const out = []; for (let i = 0; i < t.length; i += 2) out.push({ e: t[i], n: t[i + 1] || '', cat }); return out; });
    const draw = (filter, cat) => {
      grid.innerHTML = '';
      const add = (title, list) => { if (!list.length) return; grid.append(h('div', { class: 'h', text: title })); list.forEach(x => grid.append(h('button', { title: x.n, text: x.e, onclick: () => { insertEmoji(x.e); if (!Settings.get('emoStay')) { p.remove(); emoPanel = null; } } }))); };
      if (filter) return add('Results', all.filter(x => x.n.includes(filter) || x.cat.toLowerCase().includes(filter)));
      if (!cat && recentEmo().length) add('Recently used', recentEmo().map(e => ({ e, n: '' })));
      for (const [, [c]] of Object.entries(EMO)) if (!cat || cat === c) add(c, all.filter(x => x.cat === c));
    };
    Object.entries(EMO).forEach(([icon, [c]]) => tabs.append(h('button', { title: c, text: icon, onclick: ev => { tabs.querySelectorAll('button').forEach(b => b.classList.remove('on')); ev.currentTarget.classList.add('on'); q.value = ''; draw('', c); } })));
    q.oninput = () => draw(q.value.trim().toLowerCase());
    q.onkeydown = e => { if (e.key === 'Escape') { p.remove(); emoPanel = null; emoTarget && emoTarget.focus && emoTarget.focus(); } if (e.key === 'Enter') { const b = grid.querySelector('button'); b && b.click(); } };
    p.append(q, tabs, grid); document.body.append(p);
    const r = emoTarget && emoTarget.getBoundingClientRect && emoTarget !== document.body ? emoTarget.getBoundingClientRect() : { left: innerWidth / 2 - 190, bottom: innerHeight / 2 - 210 };
    p.style.left = Math.max(8, Math.min(innerWidth - 390, r.left)) + 'px'; p.style.top = Math.max(8, Math.min(innerHeight - 480, r.bottom + 6)) + 'px';
    draw(''); setTimeout(() => q.focus(), 20);
    setTimeout(() => document.addEventListener('mousedown', function c(e) { if (emoPanel && !emoPanel.contains(e.target)) { emoPanel.remove(); emoPanel = null; document.removeEventListener('mousedown', c); } }), 0);
  }
  window.TriEmoji = { open: emojiPanel };

  // ================= 6. clipboard history from every program (Win+V) =================
  let lastClip = null;
  async function captureClipboard() {
    if (!me() || !document.hasFocus() || !window.TriAccess || Settings.get('clipHistory') === false) return;
    try { const t = await navigator.clipboard.readText(); if (t && t !== lastClip) { if (lastClip !== null) TriAccess.addClip(t); lastClip = t; } } catch {}
  }
  addEventListener('focus', () => setTimeout(captureClipboard, 150)); setInterval(captureClipboard, 2500);

  // shortcuts
  document.addEventListener('keydown', e => {
    if (!me() || document.getElementById('lock')) return;
    if ((e.metaKey && e.key === '.') || (e.ctrlKey && e.altKey && e.key === '.')) { e.preventDefault(); e.stopImmediatePropagation(); emojiPanel(); }
    else if (e.metaKey && (e.key === 'v' || e.key === 'V')) { e.preventDefault(); e.stopImmediatePropagation(); window.TriAccess && TriAccess.clipPanel && TriAccess.clipPanel(); }
  }, true);

  // ================= 7. share → ChatTrimangees =================
  window.TriShareTargets = window.TriShareTargets || [];
  window.TriShareTargets.push(['💬', 'ChatTrimangees', 'Send it in a chat room', async item => { Settings.set('ctDraft', [item.title, item.text, item.url].filter(Boolean).join('\n').slice(0, 2000)); Apps.open('chattrimangees'); Bus.emit('chat:draft'); return 'ChatTrimangees'; }]);

  // ================= 8. settings pages =================
  window.TriSettingsPages = window.TriSettingsPages || [];
  window.TriSettingsPages.push(['power', 'Power & battery', Icons.U.battery, async ({ main, title, sub, row, toggle }) => {
    title('Power & battery');
    await readBattery(); const b = B.info;
    main.append(h('div', { class: 'card', style: { padding: '16px 20px', marginBottom: '12px' }, html: b ? `<b style="font-size:20px">${b.level}%</b> — ${b.charging ? 'charging' : 'on battery'}${timeText(b) ? ', ' + timeText(b) : ''}` : 'This computer has no battery (or it is not reported).' }));
    sub('Power mode');
    const m = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' } });
    const drawM = () => { m.innerHTML = ''; [['saver', '🍃 Battery saver'], ['balanced', '⚖️ Balanced'], ['performance', '🚀 Best performance']].forEach(([k, l]) => m.append(h('button', { class: 'btn' + (B.mode === k ? ' primary' : ''), text: l, onclick: async () => { await setMode(k); drawM(); } }))); };
    drawM(); main.append(m);
    sub('Options');
    const tg = k => toggle(Settings.get(k) !== false, v => { Settings.set(k, v); if (k === 'batPct') readBattery(); });
    main.append(row(Icons.U.battery, 'Turn on battery saver at 20%', 'Also turns on efficiency mode. It turns off again when you plug in.', tg('autoSaver')));
    main.append(row(Icons.U.battery, 'Show battery percentage on the taskbar', '', tg('batPct')));
    main.append(row(Icons.U.apps || '', 'Window previews on the taskbar', 'Hover over a taskbar button to see its windows.', tg('tbThumbs')));
  }]);
  window.TriSettingsPages.push(['recycle', 'Recycle Bin', Icons.U.trash || Icons.U.x, async ({ main, title, sub }) => {
    title('Recycle Bin');
    const cur = await get('/api/recycle/settings').catch(() => ({ days: 30 }));
    sub('Empty it by itself');
    const sel = h('select', { class: 'input', style: { maxWidth: '280px' } }, ...[[1, 'After 1 day'], [14, 'After 14 days'], [30, 'After 30 days (like Windows)'], [60, 'After 60 days'], [0, 'Never']].map(([v, l]) => h('option', { value: v, text: l, selected: +cur.days === v })));
    sel.onchange = async () => { const r = await post('/api/recycle/settings', { days: +sel.value }); Notify.push({ app: 'Recycle Bin', title: 'Saved', body: r.emptied ? `Removed ${r.emptied} old item${r.emptied === 1 ? '' : 's'} now.` : 'Old items are removed by themselves.', timeout: 4000 }); };
    main.append(h('div', { class: 'card', style: { padding: '16px 20px' } }, h('div', { style: { marginBottom: '8px' }, text: 'Deleted files stay in the Recycle Bin so you can bring them back. Remove them for good:' }), sel));
  }]);
})();
