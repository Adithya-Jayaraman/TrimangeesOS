// TrimangeesOS Max 2.1 — real PC: Wi-Fi page, real screen brightness, battery in Quick Settings.
// Everything here only shows up when the hardware is there (a Wi-Fi card, a laptop backlight).
(() => {
  const { h, Notify } = Tri;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = p => fetch(p).then(r => r.json());
  const post = (p, b) => fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }).then(r => r.json());
  const HW = window.TriHW = { hasWifi: false, backlight: null };

  // brightness: a real laptop screen dims the backlight instead of drawing a dark layer
  HW.setBrightness = Tri.debounce(v => post('/api/hw/brightness', { level: v }).catch(() => {}), 80);
  async function probe() {
    try { const b = await get('/api/hw/brightness'); HW.backlight = b && b.level != null ? b.level : null; } catch {}
    try { const w = await get('/api/hw/wifi'); HW.hasWifi = !!(w && w.device); HW.wifi = w; } catch {}
    if (HW.backlight != null && Tri.Settings && Tri.Settings.data.brightness !== 100) { Tri.Settings.data.brightness = 100; Tri.Settings.save && Tri.Settings.save(); }
  }
  setTimeout(probe, 1500);

  const bars = s => { const n = s > 75 ? 4 : s > 50 ? 3 : s > 25 ? 2 : 1;
    return `<svg width="20" height="16" viewBox="0 0 20 16">${[0, 1, 2, 3].map(i => `<rect x="${i * 5}" y="${12 - i * 4}" width="3.4" height="${4 + i * 4}" rx="1" fill="currentColor" opacity="${i < n ? 1 : .25}"/>`).join('')}</svg>`; };

  async function connect(n, refresh, host) {
    let password = '';
    if (n.secure && !(HW.wifi && (HW.wifi.saved || []).includes(n.ssid))) {
      password = await Tri.dialog({ title: 'Connect to ' + n.ssid, body: 'Type the Wi-Fi password.', input: true, type: 'password', host, buttons: [{ label: 'Connect', primary: true, value: true }, { label: 'Cancel', value: null }] });
      if (password == null) return;
    }
    Notify.push({ title: 'Wi-Fi', body: 'Connecting to ' + n.ssid + '…', timeout: 3000 });
    let r = await post('/api/hw/wifi/connect', { ssid: n.ssid, password }).catch(e => ({ ok: false, error: e.message }));
    if (!r.ok && r.needsPassword) {
      password = await Tri.dialog({ title: 'Connect to ' + n.ssid, body: r.error + ' Try again:', input: true, type: 'password', host, buttons: [{ label: 'Connect', primary: true, value: true }, { label: 'Cancel', value: null }] });
      if (password == null) return refresh();
      r = await post('/api/hw/wifi/connect', { ssid: n.ssid, password }).catch(e => ({ ok: false, error: e.message }));
    }
    Notify.push({ title: 'Wi-Fi', body: r.ok ? 'Connected to ' + n.ssid : 'Could not connect: ' + (r.error || 'unknown problem'), timeout: 5000 });
    refresh();
  }

  window.TriSettingsPages = window.TriSettingsPages || [];
  window.TriSettingsPages.push(['wifi', 'Wi-Fi', Icons.U.wifi, async ({ main, title, sub, refresh, win }) => {
    title('Wi-Fi');
    const w = await get('/api/hw/wifi?rescan=1').catch(() => null);
    HW.wifi = w;
    if (!w || !w.device) { main.append(h('div', { class: 'card', style: { padding: '20px' }, html: 'No Wi-Fi card was found in this computer. A network cable works without any setup.' })); return; }
    const host = win && win.el ? win.el : undefined;
    main.append(h('div', { class: 'card', style: { display: 'flex', alignItems: 'center', gap: '14px', padding: '16px 20px', marginBottom: '14px' } },
      h('b', { style: { flex: 1 }, text: w.radio ? 'Wi-Fi is on' : 'Wi-Fi is off' }),
      h('button', { class: 'btn', text: 'Scan again', onclick: refresh }),
      h('button', { class: 'btn' + (w.radio ? '' : ' primary'), text: w.radio ? 'Turn off' : 'Turn on', onclick: async () => { await post('/api/hw/wifi/radio', { on: !w.radio }); setTimeout(refresh, 1500); } })));
    if (!w.radio) return;
    sub('Networks nearby');
    if (!w.networks.length) main.append(h('div', { class: 'muted', style: { padding: '8px 4px' }, text: 'No networks found yet. Press Scan again in a few seconds.' }));
    for (const n of w.networks) {
      const saved = (w.saved || []).includes(n.ssid);
      main.append(h('div', { class: 'card', style: { display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 18px', marginBottom: '8px' } },
        h('span', { style: { color: n.connected ? 'var(--accent)' : 'inherit' }, html: bars(n.signal) }),
        h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }, text: n.ssid }),
          h('div', { class: 'small muted', text: (n.connected ? 'Connected · ' : saved ? 'Saved · ' : '') + (n.secure ? 'Secured' : 'Open') + ' · ' + n.signal + '%' })),
        n.connected ? h('button', { class: 'btn', text: 'Disconnect', onclick: async () => { await post('/api/hw/wifi/disconnect'); setTimeout(refresh, 800); } })
          : h('button', { class: 'btn primary', text: 'Connect', onclick: () => connect(n, refresh, host) }),
        saved ? h('button', { class: 'btn', text: 'Forget', onclick: async () => { await post('/api/hw/wifi/forget', { ssid: n.ssid }); refresh(); } }) : null));
    }
    sub('Hidden network');
    main.append(h('button', { class: 'btn', text: 'Connect to a hidden network…', onclick: async () => {
      const ssid = await Tri.dialog({ title: 'Hidden network', body: 'Network name (SSID):', input: true, host }); if (!ssid) return;
      const password = await Tri.dialog({ title: ssid, body: 'Password (leave empty if open):', input: true, type: 'password', host }); if (password == null) return;
      const r = await post('/api/hw/wifi/connect', { ssid, password, hidden: true });
      Notify.push({ title: 'Wi-Fi', body: r.ok ? 'Connected to ' + ssid : 'Could not connect: ' + (r.error || ''), timeout: 5000 }); refresh();
    } }));
  }]);

  // screens and mouse pointer (2.1.1)
  window.TriSettingsPages.push(['display', 'Display & pointer', Icons.U.monitor || Icons.U.fullscreen || Icons.U.sparkle, async ({ main, title, sub, refresh }) => {
    title('Display & pointer');
    const d = await get('/api/display').catch(() => null);
    if (!d || !d.ok) { main.append(h('div', { class: 'card', style: { padding: '20px' }, text: 'These settings work when TrimangeesOS runs as its own system (from the USB stick or in VirtualBox).' })); return; }
    const card = (kids, st) => h('div', { class: 'card', style: { padding: '14px 18px', marginBottom: '10px', ...(st || {}) } }, ...kids);
    sub('Screens');
    for (const o of d.outputs) main.append(card([h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' } },
      h('b', { style: { flex: 1 }, text: (o.internal ? 'Laptop screen' : 'External monitor') + ' (' + o.name + ')' }),
      h('span', { class: 'small muted', text: o.on ? o.width + ' × ' + o.height : 'off' }))]));
    if (d.outputs.filter(o => !o.internal).length === 0) main.append(h('div', { class: 'small muted', style: { margin: '2px 4px 10px' }, text: 'No external monitor found. Plug in the HDMI cable; it is picked up within a few seconds.' }));
    const modes = [['mirror', 'Duplicate', 'The same picture on both screens'], ['external', 'External monitor only', 'The laptop screen turns off'], ['laptop', 'Laptop screen only', 'The monitor stays dark']];
    sub('When a monitor is plugged in');
    for (const [id, label, desc] of modes) main.append(card([h('label', { style: { display: 'flex', gap: '12px', alignItems: 'center', cursor: 'pointer' } },
      h('input', { type: 'radio', name: 'dmode', checked: d.mode === id, onchange: async () => { const r = await post('/api/display', { mode: id }); if (!r.ok) Notify.push({ title: 'Display', body: r.error || 'Could not change the screens', timeout: 5000 }); setTimeout(refresh, 1500); } }),
      h('div', {}, h('div', { style: { fontWeight: 600 }, text: label }), h('div', { class: 'small muted', text: desc })))]));
    sub('Mouse pointer size');
    const sizes = [[24, 'Normal'], [32, 'Large'], [48, 'Larger'], [64, 'Huge'], [96, 'Giant']];
    main.append(card([h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, ...sizes.map(([px, label]) =>
      h('button', { class: 'btn' + (d.cursor === px ? ' primary' : ''), text: label, onclick: async () => {
        if (!await Tri.confirmBox('Change the pointer size?', 'The desktop reloads to use the new size. Open windows will close, so save your work first.', undefined, 'Change it')) return;
        Notify.push({ title: 'Mouse pointer', body: 'Changing the pointer size. The desktop reloads in a moment.', timeout: 4000 });
        setTimeout(() => post('/api/display', { cursor: px }), 400);
      } }))),
      h('div', { class: 'small muted', style: { marginTop: '10px' }, text: 'Save your work first: the desktop reloads once to use the new size, and open windows close.' })]));
    if (d.chips && d.chips.length) main.append(h('div', { class: 'small muted', style: { marginTop: '14px' }, text: 'Graphics chips: ' + d.chips.join(' + ') }));
  }]);

  // the first time on a real PC with Wi-Fi and no internet: offer to connect
  setTimeout(async () => {
    try {
      if (navigator.onLine && HW.wifi && HW.wifi.networks && HW.wifi.networks.some(n => n.connected)) return;
      const n = await (API.net ? API.net() : Promise.resolve({})).catch(() => ({}));
      if (n.connected || !HW.hasWifi || sessionStorage.getItem('triWifiAsked')) return;
      sessionStorage.setItem('triWifiAsked', '1');
      Notify.push({ title: 'Connect to Wi-Fi', body: 'You are not connected to the internet. Pick your Wi-Fi network to get updates, Chrome and Windows apps.', timeout: 0,
        actions: [{ label: 'Choose Wi-Fi', primary: true, run: () => Tri.Apps.open('settings', { page: 'wifi' }) }, { label: 'Later', run: () => {} }] });
    } catch {}
  }, 9000);
})();
