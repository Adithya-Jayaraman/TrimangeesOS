/* TriOS SDK — lets any HTML app talk to TrimangeesOS Max.
   Add this line to your app:   <script src="/sdk/tri.js"></script>
   Then use the global TriOS object, for example:
     await TriOS.store.set('score', 10)          // saved on the pendrive, per app and per account
     const s = await TriOS.store.get('score', 0)
     TriOS.notify('Hello', 'From my app')        // a real TrimangeesOS notification
     const w = await TriOS.weather()             // the forecast the OS already has
     TriOS.open('mail', { compose: { to: ['Tarun'], subject: 'Look!' } })
     const out = await TriOS.run('ls Documents') // run a TriShell command
   Outside TrimangeesOS (for example opened in Chrome) it still works: data goes to localStorage. */
(function () {
  if (window.TriOS) return;
  const inOS = window.parent !== window;
  let seq = 0; const waiting = {}; const listeners = {};
  addEventListener('message', e => {
    const d = e.data; if (!d || !d.triOS) return;
    if (d.reply != null && waiting[d.reply]) { const w = waiting[d.reply]; delete waiting[d.reply]; d.error ? w.no(new Error(d.error)) : w.ok(d.value); }
    if (d.event) (listeners[d.event] || []).forEach(f => { try { f(d.value); } catch (x) { console.error(x); } });
  });
  function call(op, args, fallback) {
    if (!inOS) return Promise.resolve(fallback ? fallback() : null);
    return new Promise((ok, no) => {
      const id = ++seq; waiting[id] = { ok, no };
      parent.postMessage({ triOS: 1, id, op, args }, '*');
      setTimeout(() => { if (waiting[id]) { delete waiting[id]; fallback ? Promise.resolve(fallback()).then(ok, no) : no(new Error('TrimangeesOS did not answer')); } }, op === 'run' || op === 'pick' ? 120000 : 10000);
    });
  }
  const KEY = 'trios:' + (document.title || location.pathname) + ':';
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} return true; } };
  const TriOS = {
    inOS, version: '1.5',
    user: () => call('user', null, () => 'Guest'),
    theme: () => call('theme', null, () => ({ dark: true, accent: '#ff8a3d' })),
    store: { get: (k, d) => call('store.get', { k, d }, () => ls.get(k, d)), set: (k, v) => call('store.set', { k, v }, () => ls.set(k, v)), all: () => call('store.all', null, () => ({})) },
    fs: {
      read: p => call('fs.read', { p }), write: (p, data) => call('fs.write', { p, data }), list: p => call('fs.list', { p }),
      pick: (opts = {}) => call('pick', opts, () => null), save: (name, data) => call('fs.save', { name, data }, () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); return name; })
    },
    notify: (title, body, opts = {}) => call('notify', { title, body, ...opts }, () => { try { new Notification(title, { body }); } catch { console.log(title, body); } }),
    open: (app, args) => call('open', { app, args }, () => null),
    weather: () => call('weather', null, async () => { try { return await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.75&current=temperature_2m,weather_code,is_day,relative_humidity_2m,wind_speed_10m,pressure_msl,wind_direction_10m,cloud_cover,dew_point_2m&hourly=temperature_2m,cloud_cover_low,cloud_cover_mid,cloud_cover_high,cape,precipitation,weather_code&forecast_hours=24&timezone=auto')).json(); } catch { return null; } }),
    sky: () => call('sky', null, () => null),
    place: () => call('place', null, () => ({ name: 'Whitefield', lat: 12.97, lon: 77.75 })),
    mail: { send: m => call('mail.send', m, () => { location.href = 'mailto:?subject=' + encodeURIComponent(m.subject || '') + '&body=' + encodeURIComponent(m.body || ''); }) },
    clipboard: t => call('clipboard', { t }, () => navigator.clipboard.writeText(t)),
    speak: t => call('speak', { t }, () => speechSynthesis.speak(new SpeechSynthesisUtterance(t))),
    share: s => call('share', s, () => navigator.clipboard && navigator.clipboard.writeText((s.title ? s.title + '\n' : '') + (s.text || ''))),
    run: cmd => call('run', { cmd }, () => 'TriShell commands only run inside TrimangeesOS Max.'),
    install: app => call('install', app, () => null),
    title: t => call('title', { t }, () => { document.title = t; }),
    on(ev, f) { (listeners[ev] = listeners[ev] || []).push(f); if (inOS) parent.postMessage({ triOS: 1, id: 0, op: 'subscribe', args: { ev } }, '*'); }
  };
  window.TriOS = TriOS;
})();
