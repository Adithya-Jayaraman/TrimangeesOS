// TrimangeesOS Max 2.3 — ChatTrimangees: Element-style real-time chat for the Trimangees family and team.
// Rooms and direct messages, live sync through the Trimangees Firebase database (REST + live streaming, no keys),
// presence, typing, read receipts, reactions, replies, edits, @mentions, /commands and $sudo admin commands.
(() => {
  const { Apps, Notify, Settings, WM } = Tri;
  const DB = window.TRI_CHAT_DB || 'https://mysterysolver-trimangees-default-rtdb.firebaseio.com/chatTrimangees';
  const url = (p, q = '') => `${DB}/${p}.json${q}`;
  const fb = {
    get: p => fetch(url(p)).then(r => r.json()),
    put: (p, v) => fetch(url(p), { method: 'PUT', body: JSON.stringify(v) }),
    patch: (p, v) => fetch(url(p), { method: 'PATCH', body: JSON.stringify(v) }),
    del: p => fetch(url(p), { method: 'DELETE' }),
  };
  // live view of one place in the database: keeps a local copy in step using Firebase's put/patch events
  function live(path, query, onChange) {
    let tree = null, es = null, closed = false, retry = 0;
    const setAt = (obj, parts, val) => {
      if (!parts.length) return val;
      obj = obj && typeof obj === 'object' ? obj : {};
      const [k, ...rest] = parts; const nv = setAt(obj[k], rest, val);
      if (nv === null || nv === undefined) delete obj[k]; else obj[k] = nv;
      return Object.keys(obj).length ? obj : null;
    };
    const open = () => {
      if (closed) return;
      es = new EventSource(url(path, query));
      const handle = kind => e => {
        let d; try { d = JSON.parse(e.data); } catch { return; }
        if (!d) return;
        const parts = d.path.split('/').filter(Boolean);
        if (kind === 'put') tree = setAt(tree, parts, d.data);
        else for (const [k, v] of Object.entries(d.data || {})) tree = setAt(tree, [...parts, ...k.split('/').filter(Boolean)], v);
        retry = 0; onChange(tree || {});
      };
      es.addEventListener('put', handle('put'));
      es.addEventListener('patch', handle('patch'));
      es.onerror = () => { es.close(); if (!closed) setTimeout(open, Math.min(15000, 1000 * 2 ** retry++)); };
    };
    open();
    return () => { closed = true; es && es.close(); };
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const meName = () => Settings.user || 'Guest';
  const uidOf = n => String(n || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 32) || 'guest';
  const COLORS = ['#ff8a3d', '#3d9bff', '#36c98e', '#c06bff', '#ff5f8a', '#ffc53d', '#2bd4c9', '#8f9bff'];
  const colorOf = uid => ({ adithya: '#ff8a3d', tarun: '#3d9bff', arjun: '#36c98e' }[uid] || COLORS[[...uid].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]);
  const newId = () => Date.now().toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 7);
  const timeOf = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dayOf = ts => { const d = new Date(ts), t = new Date(); const y = new Date(t - 864e5);
    return d.toDateString() === t.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }); };
  const ago = ts => { const s = (Date.now() - ts) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' d ago'; };
  const SHORT = { smile: '😄', joy: '😂', heart: '❤️', thumbsup: '👍', fire: '🔥', tada: '🎉', eyes: '👀', rocket: '🚀', thinking: '🤔', cry: '😢', zap: '⚡', cloud: '☁️', storm: '⛈️', robot: '🤖', wave: '👋', ok: '👌', clap: '👏', star: '⭐', sun: '☀️', rain: '🌧️', 100: '💯', skull: '💀', sob: '😭', pray: '🙏' };
  const QUICK = ['👍', '❤️', '😂', '🎉', '😮', '🔥'];
  const fmt = s => {   // markdown-lite: ```code```, `code`, **bold**, *italic*, ~~strike~~, links, @mentions, :emoji:
    let t = esc(s);
    t = t.replace(/```([\s\S]*?)```/g, (_, c) => `<pre class="ct-pre">${c.replace(/^\n/, '')}</pre>`);
    t = t.replace(/`([^`\n]+)`/g, '<code class="ct-code">$1</code>');
    t = t.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/~~([^~\n]+)~~/g, '<s>$1</s>');
    t = t.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, '<a href="$1" class="ct-link" data-url="$1">$1</a>');
    t = t.replace(/(^|\s)@([A-Za-z0-9_-]+)/g, (m, a, n) => `${a}<span class="ct-mention${uidOf(n) === uidOf(meName()) ? ' me' : ''}">@${n}</span>`);
    t = t.replace(/:([a-z0-9_+]+):/g, (m, k) => SHORT[k] || m);
    return t.replace(/\n/g, '<br>');
  };
  const parseDur = s => { const m = /^(\d+)\s*(s|sec|secs|seconds?|m|min|mins|minutes?|h|hr|hours?)$/i.exec(String(s).trim()); if (!m) return 0; const n = +m[1], u = m[2][0].toLowerCase(); return n * (u === 's' ? 1e3 : u === 'm' ? 6e4 : 36e5); };

  const ICON = () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="ctg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0dbd8b"/><stop offset="1" stop-color="#2a7fff"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="11" fill="url(#ctg)"/><path d="M14 15h20a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H22l-7 5v-5h-1a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4z" fill="#fff"/><path d="M19 22h10M19 26.5h6" stroke="#0dbd8b" stroke-width="2.4" stroke-linecap="round"/></svg>`;

  const CHAT_CSS = `
  .ct-app{position:absolute;inset:0;display:flex;background:#15191e;color:#e6e9ee;font:14px/1.45 Inter,"Segoe UI",system-ui,sans-serif;overflow:hidden}
  .ct-app *{box-sizing:border-box}
  .ct-side{width:250px;flex:none;background:#1c2128;display:flex;flex-direction:column;border-right:1px solid #262c34}
  .ct-me{display:flex;align-items:center;gap:10px;padding:14px 14px 10px}
  .ct-me b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ct-av{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;font-size:14px;flex:none;position:relative}
  .ct-av.s{width:24px;height:24px;font-size:11px}
  .ct-av .dot{position:absolute;right:-2px;bottom:-2px;width:11px;height:11px;border-radius:50%;border:2px solid #1c2128;background:#5c6470}
  .ct-av .dot.on{background:#0dbd8b}.ct-av .dot.idle{background:#ffb13d}
  .ct-search{margin:0 12px 8px;padding:7px 10px;border-radius:8px;border:1px solid #2d343d;background:#15191e;color:inherit;outline:none}
  .ct-list{flex:1;overflow:auto;padding:4px 8px 12px}
  .ct-sec{display:flex;align-items:center;justify-content:space-between;color:#8d97a5;font-size:12px;font-weight:600;padding:12px 6px 4px;text-transform:uppercase;letter-spacing:.04em}
  .ct-sec button{background:none;border:0;color:#8d97a5;font-size:18px;cursor:pointer;line-height:1;padding:0 4px}
  .ct-sec button:hover{color:#fff}
  .ct-room{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:8px;cursor:pointer;color:#c3cad4}
  .ct-room:hover{background:#262c34}.ct-room.on{background:#2d343d;color:#fff}
  .ct-room .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ct-room.unread .nm{color:#fff;font-weight:700}
  .ct-badge{background:#0dbd8b;color:#fff;border-radius:10px;font-size:11px;font-weight:700;padding:1px 7px}
  .ct-badge.hl{background:#ff5b55}
  .ct-hash{width:24px;height:24px;border-radius:7px;background:#2d343d;display:grid;place-items:center;font-weight:700;color:#8d97a5;flex:none}
  .ct-main{flex:1;display:flex;flex-direction:column;min-width:0;position:relative}
  .ct-head{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid #262c34;min-height:58px}
  .ct-head .t{flex:1;min-width:0}.ct-head .t b{font-size:16px}
  .ct-head .t div{color:#8d97a5;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ct-ib{background:none;border:0;color:#8d97a5;cursor:pointer;padding:6px;border-radius:8px;font-size:16px}
  .ct-ib:hover{background:#262c34;color:#fff}
  .ct-tl{flex:1;overflow:auto;padding:10px 0 6px}
  .ct-day{display:flex;align-items:center;gap:10px;color:#8d97a5;font-size:12px;margin:14px 20px 6px}
  .ct-day:before,.ct-day:after{content:"";flex:1;height:1px;background:#262c34}
  .ct-msg{display:flex;gap:12px;padding:3px 20px 3px 16px;position:relative}
  .ct-img{max-width:min(420px,100%);max-height:320px;border-radius:8px;margin-top:4px;cursor:zoom-in;display:block;background:#22272e;min-width:80px;min-height:60px}
  .ct-file{display:inline-flex;gap:10px;align-items:center;background:#22272e;border:1px solid #30363d;border-radius:8px;padding:8px 12px;margin-top:4px;font-size:13px}.ct-file b{display:block}.ct-file small{color:#8d97a5}
  .ct-audio{margin-top:4px;height:36px;max-width:340px}
  .ct-poll{background:#22272e;border:1px solid #30363d;border-radius:10px;padding:10px 12px;margin-top:4px;max-width:420px}.ct-poll b{display:block;margin-bottom:6px}.ct-opt{position:relative;border:1px solid #30363d;border-radius:6px;padding:6px 10px;margin-top:5px;cursor:pointer;overflow:hidden;font-size:13px}.ct-opt i{position:absolute;left:0;top:0;bottom:0;background:#3d9bff33}.ct-opt span{position:relative}.ct-opt.mine{border-color:#3d9bff}.ct-opt em{position:relative;float:right;font-style:normal;color:#8d97a5}
  .ct-ann{background:linear-gradient(135deg,#3b2a12,#4a1f2a);border:1px solid #ff8a3d66;border-radius:10px;padding:10px 14px;margin-top:4px}.ct-ann b{color:#ffb36b}
  .ct-bot{background:#1a2333;border-left:3px solid #3d9bff;border-radius:6px;padding:6px 10px;margin-top:3px;white-space:pre-wrap}
  .ct-call{display:inline-flex;gap:10px;align-items:center;background:#15332a;border:1px solid #36c98e66;border-radius:10px;padding:8px 12px;margin-top:4px}
  .ct-thr{display:inline-block;margin-top:4px;color:#58a6ff;font-size:12.5px;cursor:pointer}.ct-thr:hover{text-decoration:underline}
  .ct-msg.pending{opacity:.55}.ct-msg.pending .tm::after{content:' · waiting for the internet 🕓'}
  .ct-pinbar{display:flex;gap:6px;align-items:center;padding:4px 16px;font-size:12px;color:#d7dae0;background:#1f2a36;border-bottom:1px solid #30363d;cursor:pointer}
  .ct-sbar{display:flex;gap:6px;padding:6px 12px;border-bottom:1px solid #30363d;background:#161b22}.ct-sbar input{flex:1;background:#0d1117;border:1px solid #30363d;border-radius:6px;color:#e6edf3;padding:5px 8px;font:inherit}
  .ct-sres{padding:6px 10px;border-bottom:1px solid #21262d;cursor:pointer;font-size:13px}.ct-sres:hover{background:#1c2128}.ct-sres small{color:#8d97a5;display:block}
  .ct-rec{color:#ff6b6b !important;animation:ctblink 1s infinite}@keyframes ctblink{50%{opacity:.4}}
  .ct-drop{position:absolute;inset:0;background:#3d9bff22;border:3px dashed #3d9bff;z-index:30;display:grid;place-items:center;font-size:18px;color:#fff;pointer-events:none}
  .ct-right .ct-thread{display:flex;flex-direction:column;height:100%}.ct-thread .list{flex:1;overflow:auto}.ct-thread textarea{width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px;color:#e6edf3;padding:8px;font:inherit;resize:none}
  .ct-viewer{position:absolute;inset:0;background:#000d;z-index:40;display:grid;place-items:center;cursor:zoom-out}.ct-viewer img{max-width:94%;max-height:94%}
  .ct-msg:hover{background:#1c2128}
  .ct-msg.cont{padding-top:0}.ct-msg.cont .ct-av{visibility:hidden;height:0}
  .ct-msg .bd{flex:1;min-width:0}
  .ct-msg .who{font-weight:700;margin-right:8px}.ct-msg .tm{color:#6e7885;font-size:11.5px}
  .ct-msg .tx{word-wrap:break-word;overflow-wrap:anywhere}
  .ct-msg .tx .ed{color:#6e7885;font-size:11px;margin-left:4px}
  .ct-msg.hl{background:rgba(255,177,61,.09);border-left:3px solid #ffb13d;padding-left:13px}
  .ct-msg.mentioned{background:rgba(13,189,139,.08)}
  .ct-msg.notice .tx{color:#8d97a5;font-style:italic}
  .ct-msg.emote .tx{font-style:italic}
  .ct-msg.boom .tx:after{content:" 💣";font-style:normal}
  .ct-sudo{background:#0c0f14;border:1px solid #262c34;border-radius:8px;padding:8px 12px;font:12.5px/1.5 "Cascadia Mono","DejaVu Sans Mono",monospace;color:#7fdc8f;margin:2px 0;white-space:pre-wrap}
  .ct-sudo .p{color:#6e7885}
  .ct-quote{border-left:3px solid #3d9bff;padding:2px 8px;margin:2px 0 4px;color:#a9b2be;font-size:12.5px;cursor:pointer;background:#1c2128;border-radius:0 6px 6px 0}
  .ct-pre{background:#0c0f14;border:1px solid #262c34;border-radius:8px;padding:8px 10px;overflow:auto;margin:4px 0;font:12.5px/1.45 "Cascadia Mono","DejaVu Sans Mono",monospace;white-space:pre}
  .ct-code{background:#0c0f14;border-radius:5px;padding:1px 5px;font:12.5px "Cascadia Mono","DejaVu Sans Mono",monospace;color:#ffb36b}
  .ct-link{color:#5fb3ff;cursor:pointer;text-decoration:none}.ct-link:hover{text-decoration:underline}
  .ct-mention{background:#264b7a;color:#cfe4ff;border-radius:10px;padding:0 6px}.ct-mention.me{background:#0dbd8b;color:#fff}
  .ct-reacts{display:flex;gap:5px;flex-wrap:wrap;margin-top:3px}
  .ct-react{background:#1c2128;border:1px solid #2d343d;border-radius:12px;padding:0 8px;font-size:13px;cursor:pointer;color:#c3cad4}
  .ct-react.mine{border-color:#0dbd8b;background:rgba(13,189,139,.15)}
  .ct-acts{position:absolute;right:16px;top:-14px;display:none;background:#262c34;border:1px solid #2d343d;border-radius:9px;padding:2px;z-index:2}
  .ct-msg:hover .ct-acts{display:flex}
  .ct-acts button{background:none;border:0;cursor:pointer;padding:3px 6px;border-radius:6px;font-size:14px;color:#c3cad4}
  .ct-acts button:hover{background:#2d343d}
  .ct-seen{display:flex;justify-content:flex-end;gap:2px;padding:0 20px;min-height:16px}
  .ct-seen .ct-av{width:16px;height:16px;font-size:8px}
  .ct-typing{height:20px;padding:0 20px;color:#8d97a5;font-size:12px}
  .ct-comp{padding:8px 16px 14px;position:relative}
  .ct-reply{display:flex;align-items:center;gap:8px;background:#1c2128;border-radius:8px 8px 0 0;padding:6px 10px;font-size:12.5px;color:#a9b2be;border:1px solid #2d343d;border-bottom:0}
  .ct-reply span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ct-box{display:flex;align-items:flex-end;gap:8px;background:#1c2128;border:1px solid #2d343d;border-radius:10px;padding:6px 8px}
  .ct-reply+.ct-box{border-radius:0 0 10px 10px}
  .ct-box textarea{flex:1;background:none;border:0;color:inherit;font:inherit;resize:none;outline:none;max-height:160px;padding:5px 4px}
  .ct-send{background:#0dbd8b;border:0;color:#fff;border-radius:8px;width:34px;height:32px;cursor:pointer;font-size:15px}
  .ct-send:disabled{background:#2d343d;color:#6e7885}
  .ct-ac{position:absolute;left:16px;right:16px;bottom:100%;background:#1c2128;border:1px solid #2d343d;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.4);max-height:260px;overflow:auto;padding:4px;z-index:5}
  .ct-ac .h{color:#8d97a5;font-size:11px;font-weight:700;text-transform:uppercase;padding:6px 8px 2px}
  .ct-ac .it{display:flex;gap:10px;align-items:center;padding:6px 8px;border-radius:7px;cursor:pointer}
  .ct-ac .it.sel,.ct-ac .it:hover{background:#2d343d}
  .ct-ac .it code{color:#7fdc8f;font-family:"Cascadia Mono","DejaVu Sans Mono",monospace;font-size:12.5px}
  .ct-ac .it span{color:#8d97a5;font-size:12.5px}
  .ct-right{width:270px;flex:none;border-left:1px solid #262c34;background:#1a1f25;overflow:auto;padding:16px;display:none}
  .ct-app.panel .ct-right{display:block}
  .ct-right h3{margin:0 0 4px;font-size:16px}.ct-right .sub{color:#8d97a5;font-size:12.5px;margin-bottom:14px}
  .ct-mem{display:flex;align-items:center;gap:10px;padding:6px 4px}
  .ct-mem .nm{flex:1}.ct-mem small{color:#8d97a5}
  .ct-tag{font-size:10.5px;border-radius:6px;padding:1px 6px;background:#2d343d;color:#c3cad4}
  .ct-tag.adm{background:#264b7a;color:#cfe4ff}
  .ct-btn{background:#2d343d;border:0;color:#e6e9ee;border-radius:8px;padding:7px 12px;cursor:pointer;font:inherit}
  .ct-btn:hover{background:#38414c}.ct-btn.pri{background:#0dbd8b;color:#fff}
  .ct-empty{flex:1;display:grid;place-items:center;color:#8d97a5;text-align:center;padding:30px}
  .ct-off{position:absolute;top:58px;left:0;right:0;background:#5b2a2a;color:#ffd6d6;font-size:12.5px;padding:5px 16px;text-align:center;z-index:3}
  .ct-matrix{position:absolute;inset:0;z-index:20;pointer-events:none}
  .ct-modal{position:absolute;inset:0;background:rgba(0,0,0,.5);display:grid;place-items:center;z-index:30}
  .ct-modal>div{background:#1c2128;border:1px solid #2d343d;border-radius:14px;padding:20px;width:380px;max-width:90%}
  .ct-modal h3{margin:0 0 12px}.ct-modal input{width:100%;margin:6px 0 12px;padding:8px 10px;border-radius:8px;border:1px solid #2d343d;background:#15191e;color:inherit;font:inherit;outline:none}
  .ct-modal .row{display:flex;gap:8px;justify-content:flex-end}
  .ct-pick{display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto;margin-bottom:12px}
  `;

  const SLASH = [
    ['me', '<action>', 'Say something about yourself: /me waves'], ['shrug', '[text]', 'Add ¯\\_(ツ)_/¯'], ['tableflip', '[text]', '(╯°□°)╯︵ ┻━┻'], ['unflip', '[text]', '┬─┬ノ( º _ ºノ)'],
    ['topic', '<text>', 'Set the room topic'], ['roll', '[NdM]', 'Roll dice, e.g. /roll 2d6'], ['flip', '', 'Flip a coin'], ['8ball', '<question>', 'Ask the magic 8-ball'],
    ['storm', '', 'A thunderstorm in the chat ⛈️'], ['clear', '', 'Clear this room on your screen only'], ['help', '', 'List all commands'],
  ];
  const SUDO = [
    ['delete last message', 'Remove the most recent message'], ['delete last 3 messages', 'Remove several recent messages'], ['delete message from <name>', "Remove someone's last message"],
    ['delete all messages', "Wipe this room's history"], ['ban <name>, <name>', 'Remove members from this room'], ['unban <name>', 'Let a banned member back in'],
    ['mute <name>', "Hide someone's messages (just for you)"], ['unmute <name>', 'Show them again'], ['highlight last message', 'Spotlight the last message'],
    ['highlight message from <name>', "Spotlight someone's last message"], ['unhighlight last message', 'Remove the spotlight'], ['rename room to <name>', 'Rename this room'],
    ['set topic to <text>', 'Change the topic'], ['promote <name>', 'Make someone an admin'], ['demote <name>', 'Make an admin a member'], ['lock room', 'Only admins can write'],
    ['unlock room', 'Everyone can write again'], ['status', 'A system readout for this room'], ['self-destruct <10s|5m|1h>', 'Your next message deletes itself'],
    ['cancel self-destruct', 'Disarm it'], ['poll "Question?" A, B, C', 'Start a poll anyone can vote in'], ['announce <text>', 'Announcement everyone is notified about'], ['slowmode <30s|off>', 'Members can send one message every …'], ['matrix', 'Wake up, Neo'], ['whoami', 'Who you are here'], ['help', 'List sudo commands'],
  ];

  function beep(kind) { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination);
    o.frequency.value = kind === 'mention' ? 880 : 620; g.gain.setValueAtTime(.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(.12, a.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + (kind === 'mention' ? .35 : .18));
    o.start(); o.stop(a.currentTime + .4); if (kind === 'mention') { const o2 = a.createOscillator(); o2.connect(g); o2.frequency.value = 1175; o2.start(a.currentTime + .12); o2.stop(a.currentTime + .4); } } catch {} }

  // 2.9: built-in bots — anyone's ChatTrimangees answers "!" commands, so they work with no server
  const QUIZ = [['Which cloud makes thunderstorms?', 'cumulonimbus'], ['What is the flat top of a storm cloud called?', 'anvil'], ['Which gas makes up most of the air?', 'nitrogen'], ['What do you call a spinning storm over the sea near India?', 'cyclone'], ['How many legs does an insect have?', '6'], ['Which planet has the Great Red Spot?', 'jupiter'], ['What does ESP32 use to talk to Wi-Fi: a radio or a cable?', 'radio'], ['What unit measures air pressure on a weather map?', 'hpa']];
  async function bot(cmd, arg, me) {
    const c = cmd.toLowerCase();
    if (c === 'help' || c === 'bot') return 'I am TrimBot 🤖  Try:\n!weather — the weather in Whitefield now\n!time — the time\n!remind 10m stretch — a reminder just for you\n!quiz — a question (answer with !answer …)\n!define cumulus — what a word means\n!wiki lightning — a short Wikipedia summary\n!roll 2d6, !coin';
    if (c === 'time') return '🕒 ' + new Date().toLocaleString([], { weekday: 'long', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'long' });
    if (c === 'coin') return '🪙 ' + (Math.random() < .5 ? 'Heads' : 'Tails');
    if (c === 'roll') { const m = /^(\d*)d(\d+)$/i.exec(arg || 'd6') || [0, 1, 6]; const n = Math.min(20, +m[1] || 1), sd = Math.min(1000, +m[2]); const rs = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sd)); return `🎲 ${rs.join(' + ')}${n > 1 ? ' = ' + rs.reduce((a, b) => a + b, 0) : ''}`; }
    if (c === 'weather') { const city = Settings.get('city') || { lat: 12.9698, lon: 77.75, name: 'Whitefield' }; const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`)).json(); const cu = j.current, d = j.daily;
      const W = { 0: '☀️ clear', 1: '🌤 mostly clear', 2: '⛅ partly cloudy', 3: '☁️ overcast', 45: '🌫 fog', 51: '🌦 drizzle', 61: '🌧 rain', 63: '🌧 rain', 65: '🌧 heavy rain', 80: '🌦 showers', 81: '🌧 showers', 82: '⛈ violent showers', 95: '⛈ thunderstorm', 96: '⛈ thunderstorm with hail', 99: '⛈ thunderstorm with hail' };
      return `${W[cu.weather_code] || '🌡'} in ${city.name}: ${cu.temperature_2m}°C, humidity ${cu.relative_humidity_2m}%, wind ${cu.wind_speed_10m} km/h\nToday ${d.temperature_2m_min[0]}–${d.temperature_2m_max[0]}°C, rain chance ${d.precipitation_probability_max[0]}%`; }
    if (c === 'remind') { const m = /^(\d+)\s*(s|m|h)\s+(.+)$/i.exec(arg || ''); if (!m) return 'Usage: !remind 10m drink water'; const ms = +m[1] * { s: 1e3, m: 6e4, h: 36e5 }[m[2].toLowerCase()]; setTimeout(() => { Notify.push({ app: 'TrimBot', title: '⏰ Reminder', body: m[3], timeout: 0 }); Tri.sound && Tri.sound('notify'); }, ms); return `⏰ OK ${me}, I will remind you in ${m[1]}${m[2]}: "${m[3]}" (keep TrimangeesOS on)`; }
    if (c === 'quiz') { const q = QUIZ[Math.floor(Math.random() * QUIZ.length)]; bot.q = q; return '❓ ' + q[0] + '\nAnswer with !answer …'; }
    if (c === 'answer') { if (!bot.q) return 'Ask for a question first: !quiz'; const ok = (arg || '').toLowerCase().includes(bot.q[1]); const a = bot.q[1]; if (ok) bot.q = null; return ok ? `✅ Correct, ${me}! It's ${a}.` : `❌ Not quite — try again, or !quiz for another.`; }
    if (c === 'define') { if (!arg) return 'Usage: !define word'; const j = await (await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(arg))).json(); const d = j[0] && j[0].meanings && j[0].meanings[0]; return d ? `📖 ${arg} (${d.partOfSpeech}): ${d.definitions[0].definition}` : `I don't know "${arg}".`; }
    if (c === 'wiki') { if (!arg) return 'Usage: !wiki topic'; const j = await (await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(arg.replace(/ /g, '_')))).json(); return j.extract ? `📚 ${j.title}: ${j.extract.slice(0, 600)}` : `Nothing on Wikipedia for "${arg}".`; }
    return null;
  }
  // shrink pictures before sending (keeps chat fast and the database small)
  async function shrink(blob, max = 1600) { const url = URL.createObjectURL(blob); const im = new Image(); await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = url; }); const sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * sc); c.height = Math.round(im.naturalHeight * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); return new Promise(r => c.toBlob(r, 'image/jpeg', .85)); }
  const toB64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(b); });
  const fileCache = {};

  let cssDone = false;
  Apps.register('chattrimangees', {
    name: 'ChatTrimangees', keywords: 'chat message messages element rooms dm family team sudo chattrimangees', icon: ICON, width: 1100, height: 700, single: true, contentBg: false,
    launch(win) {
      if (!cssDone) { const st = document.createElement('style'); st.textContent = CHAT_CSS; document.head.append(st); cssDone = true; }
      const ME = uidOf(meName()), MYNAME = meName();
      const S = { rooms: {}, users: {}, presence: {}, reads: {}, typing: {}, msgs: {}, active: null, want: Settings.get('ctActive') || null, filter: '', replyTo: null, editing: null, boom: 0, clearedAt: Settings.get('ctCleared') || {}, myReads: Settings.get('ctReads') || {}, online: true, ac: null, seenKeys: new Set(), first: true };
      const muted = () => Settings.get('ctMuted') || [];
      const root = document.createElement('div'); root.className = 'ct-app'; /* 2.9: was "ct", which also styled the taskbar clock's time (the black box) */ win.body.style.position = 'relative'; win.body.append(root);
      root.innerHTML = `
        <aside class="ct-side">
          <div class="ct-me"><div class="ct-av" style="background:${colorOf(ME)}">${esc(MYNAME[0].toUpperCase())}<span class="dot on"></span></div><b>${esc(MYNAME)}</b></div>
          <input class="ct-search" placeholder="Search rooms and people">
          <div class="ct-list"></div>
        </aside>
        <section class="ct-main"><div class="ct-empty">Loading ChatTrimangees…</div></section>
        <aside class="ct-right"></aside>`;
      const $ = s => root.querySelector(s);
      const list = $('.ct-list'), main = $('.ct-main'), right = $('.ct-right');
      // 2.9.9.1: the middle never stays on "Loading…" — it says what to do, or that the chat server can't be reached
      const idle = () => { const e = main.querySelector('.ct-empty'); if (!e || main.querySelector('.ct-head') || !/Loading ChatTrimangees|Pick a chat|Can't reach/.test(e.textContent)) return;
        e.innerHTML = S.gotRooms && Object.keys(S.rooms).length ? '<div><div style="font-size:40px">💬</div><b>Pick a chat on the left</b><div>or press + to start one</div></div>' : S.gotRooms ? '<div><div style="font-size:40px">💬</div><b>No chats yet</b><div>Press + next to Rooms or People to start one</div></div>' : '<div><div style="font-size:40px">📡</div><b>Can\'t reach ChatTrimangees right now</b><div>Check the internet — it keeps trying, and messages you send wait until it\'s back.</div></div>'; };
      setTimeout(idle, 6000); setTimeout(idle, 15000);
      const stops = [];
      const room = id => S.rooms[id];
      const isAdmin = (r, uid = ME) => !!(r && ((r.admins || {})[uid] || r.createdBy === uid || uid === 'adithya'));
      const nameOf = uid => (S.users[uid] && S.users[uid].name) || (S.presence[uid] && S.presence[uid].name) || (uid === 'root' ? 'root' : uid.charAt(0).toUpperCase() + uid.slice(1));
      const presenceOf = uid => { const p = S.presence[uid]; if (!p) return 'off'; const age = Date.now() - p.ts; return age > 90e3 ? 'off' : p.idle ? 'idle' : 'on'; };
      const roomTitle = r => r.type === 'dm' ? nameOf(Object.keys(r.members || {}).find(u => u !== ME) || ME) : r.name;
      const av = (uid, cls = '', dot = false) => `<div class="ct-av ${cls}" style="background:${colorOf(uid)}">${esc((nameOf(uid)[0] || '?').toUpperCase())}${dot ? `<span class="dot ${presenceOf(uid)}"></span>` : ''}</div>`;
      const visibleRooms = () => Object.entries(S.rooms).filter(([, r]) => r && (r.members || {})[ME] && !(r.banned || {})[ME]).map(([id, r]) => ({ id, ...r }));

      // ---------- identity, presence (heartbeat), first-time setup ----------
      const heartbeat = () => fb.put(`presence/${ME}`, { name: MYNAME, ts: Date.now(), idle: document.hidden || !(WM.active === win) }).then(() => setOnline(true)).catch(() => setOnline(false));
      fb.patch(`users/${ME}`, { name: MYNAME, lastSeen: Date.now() }).catch(() => {});
      heartbeat(); const hb = setInterval(heartbeat, 30000);
      async function ensureSeed() {
        const rooms = await fb.get('rooms').catch(() => undefined);
        if (rooms === undefined) return setOnline(false);
        if (rooms && rooms.general) { if (!(rooms.general.members || {})[ME]) fb.put(`rooms/general/members/${ME}`, true); return; }
        const now = Date.now();
        await fb.put('rooms/general', { name: 'general', topic: 'Everything Trimangees 🌩️', type: 'room', createdBy: 'adithya', created: now, members: { adithya: true, tarun: true, arjun: true, [ME]: true }, admins: { adithya: true } });
        await post('general', { type: 'notice', body: 'Welcome to ChatTrimangees! Type / for commands, @ to mention someone, and $sudo help for admin commands.' });
      }
      function setOnline(on) { if (S.online === on) return; S.online = on; if (on) setTimeout(() => flushQueue(), 500); const b = $('.ct-off'); if (b) b.remove(); if (!on && main.querySelector('.ct-head')) main.insertAdjacentHTML('beforeend', '<div class="ct-off">No connection to ChatTrimangees — reconnecting…</div>'); }

      // ---------- live data ----------
      stops.push(live('rooms', '', t => { S.rooms = t || {}; S.gotRooms = true; if (S.active && (!room(S.active) || !(room(S.active).members || {})[ME] || (room(S.active).banned || {})[ME])) S.active = null; if (!S.active) { const vis = visibleRooms(); const f = vis.find(r => r.id === S.want) || vis.sort((a, b) => (b.last?.ts || 0) - (a.last?.ts || 0))[0]; S.want = null; if (f) openRoom(f.id, true); } renderList(); renderHead(); if (root.classList.contains('panel')) renderRight(); notifyFromRooms(); }));
      stops.push(live('presence', '', t => { S.presence = t || {}; renderList(); if (root.classList.contains('panel')) renderRight(); }));
      let stopMsgs = null, stopTyping = null;
      ensureSeed();
      const presTimer = setInterval(() => { renderList(); renderTyping(); }, 20000);

      // unread + notifications come from each room's "last" summary
      function unread(r) { const last = r.last; if (!last || last.by === ME) return 0; const rd = S.myReads[r.id] || 0; return last.ts > rd ? (r.id === S.active && !document.hidden && (WM.active === win) ? 0 : 1) : 0; }
      function notifyFromRooms() {
        for (const r of visibleRooms()) {
          const l = r.last; if (!l) continue;
          const key = r.id + ':' + l.ts;
          if (S.first) { S.seenKeys.add(key); continue; }
          if (S.seenKeys.has(key) || l.by === ME || muted().includes(l.by)) continue;
          S.seenKeys.add(key);
          const mentioned = new RegExp('@' + MYNAME + '\\b', 'i').test(l.preview || '') || r.type === 'dm';
          const here = r.id === S.active && (WM.active === win) && !document.hidden;
          const mode = (Settings.get('ctNotif') || {})[r.id] || (r.type === 'dm' ? 'all' : 'mentions');   // 2.9: per-room: all / mentions / off
          const ann = /^📢/.test(l.preview || '');
          if (mode === 'off' && !ann) continue;
          if (!here) { beep(mentioned || ann ? 'mention' : 'msg');
            if (mentioned || ann || mode === 'all') Notify.push({ app: 'ChatTrimangees', title: (r.type === 'dm' ? '' : '#' + r.name + ' · ') + nameOf(l.by), body: l.preview, timeout: 7000, actions: [{ label: 'Open', primary: true, run: () => { WM.focus(win); openRoom(r.id); } }] }); }
        }
        S.first = false;
      }

      // ---------- room list ----------
      function renderList() {
        const q = S.filter.toLowerCase();
        const rs = visibleRooms().filter(r => !q || roomTitle(r).toLowerCase().includes(q)).sort((a, b) => (b.last?.ts || b.created || 0) - (a.last?.ts || a.created || 0));
        const rooms = rs.filter(r => r.type !== 'dm'), dms = rs.filter(r => r.type === 'dm');
        const people = Object.keys({ ...S.users, ...S.presence, adithya: 1, tarun: 1, arjun: 1 }).filter(u => u !== ME && !dms.some(d => (d.members || {})[u]) && (!q || nameOf(u).toLowerCase().includes(q)));
        const item = r => { const u = unread(r), hl = u && (r.type === 'dm' || new RegExp('@' + MYNAME + '\\b', 'i').test(r.last?.preview || ''));
          const other = r.type === 'dm' ? Object.keys(r.members || {}).find(x => x !== ME) || ME : null;
          return `<div class="ct-room${r.id === S.active ? ' on' : ''}${u ? ' unread' : ''}" data-room="${esc(r.id)}">${other ? av(other, 's', true) : `<div class="ct-hash">${r.locked ? '🔒' : '#'}</div>`}<span class="nm">${esc(roomTitle(r))}</span>${u ? `<span class="ct-badge${hl ? ' hl' : ''}">${hl ? '@' : '•'}</span>` : ''}</div>`; };
        list.innerHTML = `<div class="ct-sec">Rooms<button title="New room" data-act="newroom">+</button></div>${rooms.map(item).join('') || '<div class="ct-room" style="color:#6e7885">No rooms yet</div>'}
          <div class="ct-sec">People<button title="Message someone" data-act="newdm">+</button></div>${dms.map(item).join('')}
          ${people.slice(0, 12).map(u => `<div class="ct-room" data-dm="${esc(u)}">${av(u, 's', true)}<span class="nm" style="color:#8d97a5">${esc(nameOf(u))}</span></div>`).join('')}`;
        const totalUnread = visibleRooms().reduce((a, r) => a + unread(r), 0);
        WM.setTitle(win, totalUnread ? `ChatTrimangees (${totalUnread})` : 'ChatTrimangees');
      }
      list.addEventListener('click', e => {
        const r = e.target.closest('[data-room]'); if (r) return openRoom(r.dataset.room);
        const d = e.target.closest('[data-dm]'); if (d) return openDM(d.dataset.dm);
        const a = e.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'newroom') newRoomDialog(); else newDMDialog();
      });
      $('.ct-search').addEventListener('input', e => { S.filter = e.target.value; renderList(); });

      // ---------- open a room ----------
      function openRoom(id, quiet) {
        if (!room(id)) return;
        S.active = id; Settings.set('ctActive', id); S.replyTo = null; S.editing = null;
        stopMsgs && stopMsgs(); stopTyping && stopTyping(); S.msgs = {}; S.typing = {};
        main.innerHTML = `<div class="ct-head"></div><div class="ct-tl"><div class="ct-empty" style="height:100%">Loading messages…</div></div><div class="ct-seen"></div><div class="ct-typing"></div><div class="ct-comp"></div>`;
        if (!S.online) setOnline(false);
        renderHead(); renderComposer(); renderList();
        stopMsgs = live(`messages/${id}`, '?orderBy="$key"&limitToLast=400', t => { const pend = Object.fromEntries(Object.entries(S.msgs).filter(([k]) => k.startsWith('pending-'))); S.msgs = { ...(t || {}), ...pend }; cleanupBoom(); renderTimeline(); markRead(); if (S.thread && root.classList.contains('panel')) renderRight(); });
        // typing and read receipts share one live stream per room (browsers allow only 6 connections to one server)
        stopTyping = live(`meta/${id}`, '', t => { S.typing = (t && t.typing) || {}; S.reads[id] = (t && t.reads) || {}; renderTyping(); renderSeen(); });
        if (root.classList.contains('panel')) renderRight();
        if (!quiet) setTimeout(() => { const ta = $('.ct-box textarea'); ta && ta.focus(); }, 30);
        takeDraft();
      }
      async function openDM(uid) {
        const ex = visibleRooms().find(r => r.type === 'dm' && (r.members || {})[uid] && (uid === ME || Object.keys(r.members).length === 2));
        if (ex) return openRoom(ex.id);
        const id = 'dm-' + [ME, uid].sort().join('-');
        await fb.put(`rooms/${id}`, { name: 'dm', type: 'dm', createdBy: ME, created: Date.now(), members: { [ME]: true, [uid]: true }, admins: { [ME]: true, [uid]: true } });
        S.rooms[id] = { name: 'dm', type: 'dm', members: { [ME]: true, [uid]: true } }; openRoom(id);
      }
      function markRead() { if (!S.active || document.hidden || !(WM.active === win)) return; const r = room(S.active); const last = r && r.last;
        const mine = S.myReads[S.active] || 0; const newest = Math.max(last ? last.ts : 0, ...Object.values(S.msgs).map(m => m.ts || 0));
        if (newest > mine) { S.myReads[S.active] = newest; Settings.set('ctReads', S.myReads); fb.put(`meta/${S.active}/reads/${ME}`, newest); renderList(); } }
      const focusCheck = setInterval(markRead, 3000);
      document.addEventListener('visibilitychange', markRead);
      const typingTimer = setInterval(() => renderTyping(), 2000);

      function renderHead() {
        const h = $('.ct-head'); const r = room(S.active); if (!h || !r) return;
        const n = Object.keys(r.members || {}).length;
        const other = r.type === 'dm' ? Object.keys(r.members || {}).find(x => x !== ME) || ME : null;
        h.innerHTML = `${other ? av(other, '', true) : `<div class="ct-hash" style="width:32px;height:32px;font-size:16px">${r.locked ? '🔒' : '#'}</div>`}
          <div class="t"><b>${esc(roomTitle(r))}</b><div>${other ? ({ on: 'Online', idle: 'Away', off: S.presence[other] ? 'Last seen ' + ago(S.presence[other].ts) : 'Offline' })[presenceOf(other)] : esc(r.topic || `${n} member${n === 1 ? '' : 's'}`)}</div></div>
          <button class="ct-ib" title="Search messages (Ctrl+F)" data-act="search">🔍</button>
          <button class="ct-ib" title="Pinned messages" data-act="pins">📌${Object.keys(r.pins || {}).length ? '<small style="font-size:10px">' + Object.keys(r.pins).length + '</small>' : ''}</button>
          <button class="ct-ib" title="Start a Google Meet" data-act="call">📞</button>
          <button class="ct-ib" title="Room info and members" data-act="info"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.01"/></svg></button>`;
        h.querySelector('[data-act=info]').onclick = () => { S.thread = null; root.classList.toggle('panel'); renderRight(); };
        h.querySelector('[data-act=search]').onclick = () => openSearch();
        h.querySelector('[data-act=pins]').onclick = e => { const pins = Object.entries(r.pins || {}).sort((a, b) => b[1] - a[1]); if (!pins.length) return Notify.push({ app: 'ChatTrimangees', title: 'No pinned messages', body: 'Hover a message and press 📌 to pin it.', silent: true, timeout: 3000 }); Tri.menu(e.clientX - 200, e.clientY + 16, pins.map(([id]) => { const m = S.msgs[id]; return { label: m ? nameOf(m.by) + ': ' + String(m.body || m.name || m.q || '').slice(0, 60) : '(an older message)', run: () => jump(id) }; })); };
        h.querySelector('[data-act=call]').onclick = e => { const other = r.type === 'dm' ? Object.keys(r.members || {}).find(x => x !== ME) : null; const go = u => { const url = 'https://meet.google.com/new'; if (window.TriNative && TriNative.iso) TriNative.run({ app: 'chrome', url }); else Apps.open('browser', { url }); post(S.active, { type: 'call', body: `📞 ${MYNAME} is starting a Google Meet — the link comes next` }); };   // 3.0.4: calls use Google Meet in Chrome
          if (other) return go(other); Tri.menu(e.clientX - 160, e.clientY + 16, Object.keys(r.members || {}).filter(u => u !== ME).map(u => ({ label: (presenceOf(u) === 'on' ? '🟢 ' : '⚪ ') + nameOf(u), run: () => go(u) }))); };
      }

      // ---------- timeline ----------
      const visibleMsgs = () => Object.entries(S.msgs).map(([id, m]) => ({ id, ...m })).filter(m => m && m.ts && !(m.destructAt && m.destructAt < Date.now()) && !muted().includes(m.by) && m.ts > (S.clearedAt[S.active] || 0)).sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
      function renderTimeline() {
        const tl = $('.ct-tl'); if (!tl) return;
        const atBottom = tl.scrollHeight - tl.scrollTop - tl.clientHeight < 80;
        const all = visibleMsgs(); const ms = all.filter(m => !m.thread);
        const thr = {}; all.forEach(m => { if (m.thread) thr[m.thread] = (thr[m.thread] || 0) + 1; });
        if (!ms.length) { tl.innerHTML = `<div class="ct-empty" style="height:100%"><div><div style="font-size:40px">💬</div><b>No messages yet</b><div>Say hello! Type <code class="ct-code">/</code> for commands or <code class="ct-code">$sudo help</code>.</div></div></div>`; renderSeen(); return; }
        let html = '', lastDay = '', prev = null;
        for (const m of ms) {
          const day = dayOf(m.ts); if (day !== lastDay) { html += `<div class="ct-day">${day}</div>`; lastDay = day; prev = null; }
          const cont = prev && prev.by === m.by && m.type !== 'sudo' && prev.type !== 'sudo' && m.ts - prev.ts < 5 * 60e3 && !m.replyTo;
          const mentioned = m.by !== ME && new RegExp('@' + MYNAME + '\\b', 'i').test(m.body || '');
          const cls = ['ct-msg', String(m.id).startsWith('pending-') ? 'pending' : '', cont ? 'cont' : '', m.highlight ? 'hl' : '', mentioned ? 'mentioned' : '', m.type === 'notice' ? 'notice' : '', m.type === 'emote' ? 'emote' : '', m.destructAt ? 'boom' : ''].join(' ');
          let body;
          if (m.type === 'sudo') body = `<div class="ct-sudo"><span class="p">root@chattrimangees:~$ sudo ${esc(m.cmd || '')}</span>\n${esc(m.body)}</div>`;
          else if (m.type === 'emote') body = `<div class="tx">* ${esc(nameOf(m.by))} ${fmt(m.body)}</div>`;
          else if (m.type === 'file') body = (m.body ? `<div class="tx">${fmt(m.body)}</div>` : '') + (m.kind === 'image' ? `<img class="ct-img" data-file="${esc(m.fileId)}" data-name="${esc(m.name)}" alt="${esc(m.name)}">` : m.kind === 'audio' ? `<audio class="ct-audio" controls data-file="${esc(m.fileId)}" preload="none"></audio>` : `<div class="ct-file">📄<div><b>${esc(m.name)}</b><small>${(m.size / 1024).toFixed(0)} KB</small></div><button class="ct-btn" data-save="${esc(m.fileId)}" data-name="${esc(m.name)}">Save</button></div>`);
          else if (m.type === 'poll') { const votes = m.votes || {}; const tot = Object.values(votes).reduce((a, v) => a + Object.keys(v || {}).length, 0); body = `<div class="ct-poll"><b>📊 ${esc(m.q)}</b>${(m.opts || []).map((o, i) => { const n = Object.keys(votes[i] || {}).length; return `<div class="ct-opt${(votes[i] || {})[ME] ? ' mine' : ''}" data-vote="${i}"><i style="width:${tot ? n / tot * 100 : 0}%"></i><span>${esc(o)}</span><em>${n}</em></div>`; }).join('')}<small style="color:#8d97a5">${tot} vote${tot === 1 ? '' : 's'} · click to vote</small></div>`; }
          else if (m.type === 'announce') body = `<div class="ct-ann"><b>📢 Announcement</b><div class="tx">${fmt(m.body.replace(/^📢\s*/, ''))}</div></div>`;
          else if (m.type === 'bot') body = `<div class="ct-bot">${fmt(m.body)}</div>`;
          else if (m.type === 'call') body = `<div class="ct-call">📞 <span>${esc(m.body.replace(/^📞\s*/, ''))}</span>${m.by !== ME ? `<button class="ct-btn pri" data-join="${esc(m.by)}">Call back</button>` : ''}</div>`;
          else body = `<div class="tx">${fmt(m.body)}${m.edited ? '<span class="ed">(edited)</span>' : ''}</div>`;
          if (thr[m.id]) body += `<div class="ct-thr" data-thread="${esc(m.id)}">💬 ${thr[m.id]} repl${thr[m.id] === 1 ? 'y' : 'ies'} in the thread</div>`;
          const q = m.replyTo && S.msgs[m.replyTo] ? `<div class="ct-quote" data-jump="${esc(m.replyTo)}"><b>${esc(nameOf(S.msgs[m.replyTo].by))}</b> ${esc(String(S.msgs[m.replyTo].body || '').slice(0, 120))}</div>` : (m.replyTo ? '<div class="ct-quote">(a deleted message)</div>' : '');
          const reacts = Object.entries(m.reactions || {}).filter(([, us]) => us && Object.keys(us).length).map(([e, us]) => `<span class="ct-react${us[ME] ? ' mine' : ''}" data-react="${esc(e)}" title="${esc(Object.keys(us).map(nameOf).join(', '))}">${esc(e)} ${Object.keys(us).length}</span>`).join('');
          const mine = m.by === ME, r = room(S.active);
          const acts = m.type === 'sudo' ? '' : `<div class="ct-acts">${QUICK.slice(0, 4).map(e => `<button data-qr="${e}" title="React">${e}</button>`).join('')}<button data-more title="More emoji">＋</button><button data-reply title="Reply">↩</button><button data-thread="${esc(m.id)}" title="Reply in a thread">🧵</button><button data-pin title="${(r.pins || {})[m.id] ? 'Unpin' : 'Pin'}">📌</button>${mine && m.type !== 'notice' ? '<button data-edit title="Edit">✏️</button>' : ''}${mine || isAdmin(r) ? '<button data-del title="Delete">🗑</button>' : ''}</div>`;
          html += `<div class="${cls}" data-id="${esc(m.id)}">${m.type === 'sudo' ? av('root').replace(/>[^<]*</, '>#<') : av(m.by)}<div class="bd">${cont ? '' : `<span class="who" style="color:${colorOf(m.by)}">${m.type === 'sudo' ? 'root' : esc(nameOf(m.by))}</span><span class="tm">${timeOf(m.ts)}</span>`}${q}${body}${reacts ? `<div class="ct-reacts">${reacts}</div>` : ''}</div>${acts}</div>`;
          prev = m;
        }
        tl.innerHTML = html;
        loadFiles(tl);
        if (atBottom || S.first || S.scrollDown) { tl.scrollTop = tl.scrollHeight; S.scrollDown = false; }
        renderSeen();
      }
      main.addEventListener('click', e => {
        const a = e.target.closest('.ct-link'); if (a) { e.preventDefault(); Apps.open('browser', { url: a.dataset.url }); return; }
        const msgEl = e.target.closest('.ct-msg'); const id = msgEl && msgEl.dataset.id; const m = id && S.msgs[id];
        const j = e.target.closest('[data-jump]'); if (j) { const t = main.querySelector(`.ct-msg[data-id="${CSS.escape(j.dataset.jump)}"]`); if (t) { t.scrollIntoView({ block: 'center' }); t.style.background = '#264b7a55'; setTimeout(() => t.style.background = '', 1500); } return; }
        const th = e.target.closest('[data-thread]'); if (th) { S.thread = th.dataset.thread; root.classList.add('panel'); renderRight(); return; }
        const im = e.target.closest('.ct-img'); if (im && im.src) { const v = document.createElement('div'); v.className = 'ct-viewer'; v.innerHTML = `<img src="${im.src}">`; v.onclick = () => v.remove(); root.append(v); return; }
        const sv = e.target.closest('[data-save]'); if (sv) return saveFile(sv.dataset.save, sv.dataset.name);
        const jn = e.target.closest('[data-join]'); if (jn) return;
        const vo = e.target.closest('[data-vote]'); if (vo && m) { const i = vo.dataset.vote; const votes = m.votes || {}; const had = Object.keys(votes).find(k => (votes[k] || {})[ME]); if (had != null) fb.del(`messages/${S.active}/${id}/votes/${had}/${ME}`); if (had !== i) fb.put(`messages/${S.active}/${id}/votes/${i}/${ME}`, true); return; }
        if (!m) return;
        if (e.target.closest('[data-more]')) { const ta = $('.ct-box textarea'); S.reactTo = id; if (window.TriEmoji) { const hidden = document.createElement('input'); hidden.style.cssText = 'position:fixed;left:-50px;top:-50px;width:1px'; root.append(hidden); hidden.focus(); hidden.oninput = () => { const v = hidden.value.trim(); hidden.remove(); if (v) toggleReact(id, v); }; TriEmoji.open(); } return; }
        if (e.target.closest('[data-pin]')) { const r = room(S.active); const on = (r.pins || {})[id]; (on ? fb.del(`rooms/${S.active}/pins/${id}`) : fb.put(`rooms/${S.active}/pins/${id}`, Date.now())); if (!on) post(S.active, { type: 'notice', body: `📌 ${MYNAME} pinned a message` }); return; }
        const rc = e.target.closest('[data-react]'); if (rc) return toggleReact(id, rc.dataset.react);
        const qr = e.target.closest('[data-qr]'); if (qr) return toggleReact(id, qr.dataset.qr);
        if (e.target.closest('[data-reply]')) { S.replyTo = id; S.editing = null; renderComposer(); $('.ct-box textarea').focus(); return; }
        if (e.target.closest('[data-edit]')) { S.editing = id; S.replyTo = null; renderComposer(m.body); $('.ct-box textarea').focus(); return; }
        if (e.target.closest('[data-del]')) { delMsg(id); }
      });
      const toggleReact = (id, emo) => { const m = S.msgs[id]; const on = m && m.reactions && m.reactions[emo] && m.reactions[emo][ME]; (on ? fb.del : (p) => fb.put(p, true))(`messages/${S.active}/${id}/reactions/${encodeURIComponent(emo)}/${ME}`); };
      function renderSeen() {
        const el = $('.ct-seen'); if (!el || !S.active) return;
        const ms = visibleMsgs(); const last = ms[ms.length - 1];
        if (!last) { el.innerHTML = ''; return; }
        const rd = S.reads[S.active] || {};
        const who = Object.keys(rd).filter(u => u !== ME && u !== last.by && rd[u] >= last.ts && (room(S.active).members || {})[u]);
        el.innerHTML = who.map(u => `<span title="Seen by ${esc(nameOf(u))}">${av(u, 's')}</span>`).join('') + (last.by === ME ? `<span style="color:#6e7885;font-size:11px;margin-left:4px">${who.length ? 'Seen' : 'Sent'}</span>` : '');
      }
      function renderTyping() {
        const el = $('.ct-typing'); if (!el) return;
        const who = Object.entries(S.typing).filter(([u, ts]) => u !== ME && Date.now() - ts < 6000).map(([u]) => nameOf(u));
        el.textContent = who.length ? (who.length === 1 ? `${who[0]} is typing…` : who.length === 2 ? `${who[0]} and ${who[1]} are typing…` : 'Several people are typing…') : '';
      }
      function cleanupBoom() {   // self-destructing messages: whoever sees an expired one removes it
        for (const [id, m] of Object.entries(S.msgs)) if (m && m.destructAt) { const left = m.destructAt - Date.now(); if (left <= 0) fb.del(`messages/${S.active}/${id}`); else setTimeout(() => { renderTimeline(); if (m.by === ME) fb.del(`messages/${S.active}/${id}`); }, left + 200); }
      }

      // ---------- composer ----------
      let typingSent = 0;
      function renderComposer(text = '') {
        const c = $('.ct-comp'); if (!c) return; const r = room(S.active);
        const locked = r && r.locked && !isAdmin(r);
        const rep = S.replyTo && S.msgs[S.replyTo] ? `<div class="ct-reply">↩ Replying to <b>${esc(nameOf(S.msgs[S.replyTo].by))}</b><span>${esc(S.msgs[S.replyTo].body)}</span><button class="ct-ib" data-x>✕</button></div>`
          : S.editing ? `<div class="ct-reply">✏️ Editing your message<span></span><button class="ct-ib" data-x>✕</button></div>` : '';
        c.innerHTML = `${rep}<div class="ct-box"><button class="ct-ib" data-emoji title="Emoji"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M8 14.5s1.5 2 4 2 4-2 4-2M9 9.5v.01M15 9.5v.01"/></svg></button><button class="ct-ib" data-attach title="Send a picture or file">📎</button><button class="ct-ib" data-voice title="Voice message (click to start and stop)">🎤</button><textarea rows="1" placeholder="${locked ? 'This room is locked — only admins can write ($sudo still works)' : r ? `Message ${r.type === 'dm' ? esc(roomTitle(r)) : '#' + esc(r.name)}${S.boom ? ' (self-destructs 💣)' : ''}` : ''}"></textarea><button class="ct-send" title="Send (Enter)">➤</button></div>`;
        const ta = c.querySelector('textarea'); ta.value = text; autosize(ta);
        c.querySelector('[data-x]') && (c.querySelector('[data-x]').onclick = () => { S.replyTo = null; S.editing = null; renderComposer(); });
        c.querySelector('[data-emoji]').onclick = e => { ta.focus(); if (window.TriEmoji) return TriEmoji.open(); const pick = Object.entries(SHORT).slice(0, 24); Tri.menu(e.clientX, e.clientY - 240, pick.map(([k, v]) => ({ label: `${v}  :${k}:`, run: () => { ta.value += v; ta.focus(); } }))); };
        c.querySelector('[data-attach]').onclick = async () => { const choice = await Tri.dialog({ title: 'Send a file', body: 'From your TrimangeesOS files, or from the computer?', buttons: [{ label: 'My files', primary: true, value: 'tri' }, { label: 'This computer', value: 'pc' }, { label: 'Cancel', value: null }] }); if (choice === 'tri') { const p = await Tri.filePicker({ mode: 'open' }); if (p) { const b = await (await fetch(API.url(p))).blob(); sendFile(new File([b], Tri.baseName(p), { type: b.type })); } } else if (choice === 'pc') { const f = document.createElement('input'); f.type = 'file'; f.multiple = true; f.onchange = () => [...f.files].forEach(sendFile); f.click(); } };
        c.querySelector('[data-voice]').onclick = e => voice(e.currentTarget);
        ta.addEventListener('paste', e => { const f = [...(e.clipboardData || {}).items || []].find(i => i.kind === 'file'); if (f) { e.preventDefault(); sendFile(f.getAsFile()); } });
        c.querySelector('.ct-send').onclick = () => send(ta);
        ta.addEventListener('input', () => { autosize(ta); updateAC(ta); if (Date.now() - typingSent > 3000 && ta.value.trim() && !ta.value.startsWith('/') && !ta.value.startsWith('$')) { typingSent = Date.now(); fb.put(`meta/${S.active}/typing/${ME}`, Date.now()); } });
        ta.addEventListener('keydown', e => {
          if (S.ac) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); S.ac.sel = (S.ac.sel + (e.key === 'ArrowDown' ? 1 : -1) + S.ac.items.length) % S.ac.items.length; drawAC(); return; }
            if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && S.ac.items.length)) { e.preventDefault(); const before = ta.value.trim(); acceptAC(ta); if (e.key === 'Enter' && ta.value.trim() === before) send(ta); return; } if (e.key === 'Escape') { closeAC(); return; } }
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ta); }
          else if (e.key === 'Escape' && (S.replyTo || S.editing)) { S.replyTo = null; S.editing = null; renderComposer(); }
          else if (e.key === 'ArrowUp' && !ta.value) { const mine = visibleMsgs().filter(m => m.by === ME && !m.type).pop(); if (mine) { e.preventDefault(); S.editing = mine.id; renderComposer(mine.body); } }
        });
      }
      const autosize = ta => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; };
      // autocomplete for /commands, $sudo and @mentions
      function updateAC(ta) {
        const v = ta.value, pos = ta.selectionStart;
        if (/^\/[a-z0-9]*$/i.test(v)) { const q = v.slice(1).toLowerCase(); const items = SLASH.filter(c => c[0].startsWith(q)); return items.length ? openAC('slash', items, 0) : closeAC(); }
        const sm = /^\$sudo\s*(.*)$/i.exec(v); if (sm) { const q = sm[1].toLowerCase(); const items = SUDO.filter(c => c[0].startsWith(q) || (!q)); return items.length ? openAC('sudo', items.slice(0, 10), 0) : closeAC(); }
        const mt = /(^|\s)@([a-z0-9_-]*)$/i.exec(v.slice(0, pos));
        if (mt) { const q = mt[2].toLowerCase(); const r = room(S.active); const items = Object.keys((r && r.members) || {}).filter(u => nameOf(u).toLowerCase().startsWith(q)).map(u => [u]); return items.length ? openAC('mention', items, pos - q.length - 1) : closeAC(); }
        closeAC();
      }
      function openAC(mode, items, start) { S.ac = { mode, items, sel: 0, start }; drawAC(); }
      function drawAC() { const c = $('.ct-comp'); let el = c.querySelector('.ct-ac'); if (!el) { el = document.createElement('div'); el.className = 'ct-ac'; c.prepend(el); }
        const { mode, items, sel } = S.ac;
        el.innerHTML = `<div class="h">${{ slash: 'Commands', sudo: '$sudo — admin commands', mention: 'People' }[mode]}</div>` + items.map((it, i) => `<div class="it${i === sel ? ' sel' : ''}" data-i="${i}">${mode === 'mention' ? av(it[0], 's') + `<b>${esc(nameOf(it[0]))}</b>` : mode === 'slash' ? `<code>/${esc(it[0])} ${esc(it[1])}</code><span>${esc(it[2])}</span>` : `<code>${esc(it[0])}</code><span>${esc(it[1])}</span>`}</div>`).join('');
        el.onmousedown = e => { const it = e.target.closest('[data-i]'); if (it) { e.preventDefault(); S.ac.sel = +it.dataset.i; acceptAC($('.ct-box textarea')); } };
        const s = el.querySelector('.sel'); s && s.scrollIntoView({ block: 'nearest' }); }
      function closeAC() { S.ac = null; const el = $('.ct-comp .ct-ac'); el && el.remove(); }
      function acceptAC(ta) {
        const { mode, items, sel, start } = S.ac; const it = items[sel];
        if (mode === 'slash') ta.value = '/' + it[0] + (it[1] ? ' ' : '');
        else if (mode === 'sudo') ta.value = '$sudo ' + it[0].replace(/\s*<[^>]+>.*$/, '').replace(/^(self-destruct)$/, '$1 ') + (/<|delete last 3/.test(it[0]) ? ' ' : '');
        else { const v = ta.value; ta.value = v.slice(0, start) + '@' + nameOf(it[0]) + ' ' + v.slice(ta.selectionStart); }
        closeAC(); ta.focus(); autosize(ta);
      }

      // text shared from elsewhere ("Send in ChatTrimangees")
      function takeDraft() { const d = Settings.get('ctDraft'); if (!d) return; const ta = $('.ct-box textarea'); if (!ta) return; Settings.set('ctDraft', null); ta.value = d; autosize(ta); ta.focus();
        Notify.push({ app: 'ChatTrimangees', title: 'Ready to send', body: 'Pick a room on the left if you want a different one, then press Enter.', timeout: 5000, silent: true }); }
      const offDraft = Tri.Bus.on('chat:draft', () => setTimeout(takeDraft, 300));
      // ---------- sending ----------
      async function post(roomId, msg) {
        const id = newId(); const m = { by: ME, ts: Date.now(), ...msg };
        // 2.9: no internet? keep it and send it later (shown greyed with 🕓)
        const r0 = await fb.put(`messages/${roomId}/${id}`, m).catch(() => null);
        if (!r0 || !r0.ok) { const q = JSON.parse(localStorage.getItem('ctQueue') || '[]'); q.push({ roomId, id, m }); localStorage.setItem('ctQueue', JSON.stringify(q)); if (roomId === S.active) { S.msgs['pending-' + id] = m; renderTimeline(); } setOnline(false); return id; }
        if (m.type !== 'sudo') fb.put(`rooms/${roomId}/last`, { ts: m.ts, by: ME, preview: String(m.type === 'emote' ? '* ' + MYNAME + ' ' + m.body : m.body).slice(0, 140) });
        return id;
      }
      async function flushQueue() {
        const q = JSON.parse(localStorage.getItem('ctQueue') || '[]'); if (!q.length) return; const left = [];
        for (const x of q) { const r1 = await fb.put(`messages/${x.roomId}/${x.id}`, x.m).catch(() => null); if (r1 && r1.ok) { delete S.msgs['pending-' + x.id]; if (x.m.type !== 'sudo') fb.put(`rooms/${x.roomId}/last`, { ts: x.m.ts, by: ME, preview: String(x.m.body || x.m.name || '').slice(0, 140) }); } else left.push(x); }
        localStorage.setItem('ctQueue', JSON.stringify(left)); if (left.length < q.length) { setOnline(true); renderTimeline(); Notify.push({ app: 'ChatTrimangees', title: `Sent ${q.length - left.length} waiting message(s)`, silent: true, timeout: 2500 }); }
      }
      const qTimer = setInterval(flushQueue, 10000); addEventListener('online', flushQueue);
      // pictures, files, voice
      async function sendFile(file) {
        if (!S.active || !file) return; let blob = file, kind = /^image\//.test(file.type) ? 'image' : /^audio\//.test(file.type) ? 'audio' : 'file';
        if (kind === 'image' && !/gif|svg/.test(file.type)) blob = await shrink(file).catch(() => file);
        if (blob.size > 3e6) return Notify.push({ app: 'ChatTrimangees', title: 'That file is too big', body: 'Files up to 3 MB can be sent (pictures are shrunk automatically). Share bigger ones with Cloud sync.' });
        const fileId = newId(); const data = await toB64(blob);
        Notify.push({ app: 'ChatTrimangees', title: 'Sending ' + file.name + '…', silent: true, timeout: 2000 });
        const ok = await fb.put(`files/${S.active}/${fileId}`, { d: data, n: file.name, t: blob.type }).then(r2 => r2.ok).catch(() => false);
        if (!ok) return Notify.push({ app: 'ChatTrimangees', title: 'Not sent', body: 'No connection. Try again when you are online.' });
        fileCache[fileId] = data; await post(S.active, { type: 'file', kind, name: file.name.replace(/\.(png|heic|webp|bmp)$/i, kind === 'image' ? '.jpg' : '$&'), size: blob.size, mime: blob.type, fileId, body: kind === 'image' ? '' : '' });
      }
      async function getFile(fid) { if (fileCache[fid]) return fileCache[fid]; const j = await fb.get(`files/${S.active}/${fid}`).catch(() => null); if (j && j.d) fileCache[fid] = j.d; return j && j.d; }
      function loadFiles(tl) { tl.querySelectorAll('[data-file]').forEach(async el => { if (el.src) return; const d = await getFile(el.dataset.file); if (d) { el.src = d; if (el.tagName === 'IMG') el.onload = () => { if (S.scrollDown !== false) {} }; } }); }
      async function saveFile(fid, name) { const d = await getFile(fid); if (!d) return; const b = await (await fetch(d)).blob(); const dir = `/Users/${Settings.user}/Downloads`; await API.write(dir + '/' + name, b); Tri.Bus.emit('fs:changed', dir); Notify.push({ app: 'ChatTrimangees', title: 'Saved to Downloads', body: name, actions: [{ label: 'Open', run: () => Tri.openFile(dir + '/' + name) }] }); }
      let recorder = null;
      async function voice(btn) {
        if (recorder) { recorder.stop(); return; }
        let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return Notify.push({ app: 'ChatTrimangees', title: 'No microphone', body: e.message }); }
        const ch = []; recorder = new MediaRecorder(st, { mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm', audioBitsPerSecond: 32000 }); const t0 = Date.now();
        btn.classList.add('ct-rec'); btn.title = 'Recording — click to send'; const auto = setTimeout(() => recorder && recorder.stop(), 120000);
        recorder.ondataavailable = e => e.data.size && ch.push(e.data);
        recorder.onstop = () => { clearTimeout(auto); st.getTracks().forEach(t => t.stop()); btn.classList.remove('ct-rec'); recorder = null; const secs = Math.round((Date.now() - t0) / 1000); if (secs < 1) return; sendFile(new File([new Blob(ch, { type: 'audio/webm' })], `Voice message ${secs}s.webm`, { type: 'audio/webm' })); };
        recorder.start();
      }
      main.addEventListener('dragover', e => { if (!e.dataTransfer.types.includes('Files') && !e.dataTransfer.types.includes('text/tri-path')) return; e.preventDefault(); if (!main.querySelector('.ct-drop')) main.insertAdjacentHTML('beforeend', '<div class="ct-drop">Drop to send</div>'); });
      main.addEventListener('dragleave', e => { if (e.target === main || !main.contains(e.relatedTarget)) { const d = main.querySelector('.ct-drop'); d && d.remove(); } });
      main.addEventListener('drop', async e => { const d = main.querySelector('.ct-drop'); d && d.remove(); e.preventDefault(); e.stopPropagation(); if (e.dataTransfer.files.length) return [...e.dataTransfer.files].forEach(sendFile); const p = e.dataTransfer.getData('text/tri-path'); if (p) { const b = await (await fetch(API.url(p))).blob(); sendFile(new File([b], Tri.baseName(p), { type: b.type })); } });
      // search in this room, or all rooms
      function jump(id) { const t = main.querySelector(`.ct-msg[data-id="${CSS.escape(id)}"]`); if (t) { t.scrollIntoView({ block: 'center' }); t.style.background = '#264b7a55'; setTimeout(() => t.style.background = '', 1600); } else if (S.msgs[id] && S.msgs[id].thread) { S.thread = S.msgs[id].thread; root.classList.add('panel'); renderRight(); } }
      function openSearch() {
        let bar = main.querySelector('.ct-sbar'); if (bar) { bar.remove(); main.querySelector('.ct-sresults') && main.querySelector('.ct-sresults').remove(); return; }
        bar = document.createElement('div'); bar.className = 'ct-sbar'; bar.innerHTML = '<input placeholder="Search messages"><label style="font-size:12px;color:#8d97a5;display:flex;gap:4px;align-items:center"><input type="checkbox" style="width:auto"> all rooms</label>';
        main.querySelector('.ct-head').after(bar); const inp = bar.querySelector('input'), allR = bar.querySelectorAll('input')[1]; inp.focus();
        const res = document.createElement('div'); res.className = 'ct-sresults'; res.style.cssText = 'max-height:45%;overflow:auto;border-bottom:1px solid #30363d'; bar.after(res);
        const run = async () => { const q = inp.value.trim().toLowerCase(); res.innerHTML = ''; if (q.length < 2) return;
          const found = []; const add = (rid, id, m) => { const t = String(m.body || m.name || m.q || ''); if (t.toLowerCase().includes(q)) found.push({ rid, id, m }); };
          Object.entries(S.msgs).forEach(([id, m]) => m && add(S.active, id, m));
          if (allR.checked) for (const r2 of visibleRooms()) { if (r2.id === S.active) continue; const ms = await fb.get(`messages/${r2.id}`).catch(() => null) || {}; Object.entries(ms).forEach(([id, m]) => m && add(r2.id, id, m)); }
          found.sort((a, b) => b.m.ts - a.m.ts).slice(0, 80).forEach(f => { const d = document.createElement('div'); d.className = 'ct-sres'; const t = String(f.m.body || f.m.name || f.m.q || ''); const i = t.toLowerCase().indexOf(q); d.innerHTML = `<small>${f.rid === S.active ? '' : '#' + esc(roomTitle(room(f.rid) || { name: f.rid })) + ' · '}${esc(nameOf(f.m.by))} · ${dayOf(f.m.ts)} ${timeOf(f.m.ts)}</small>${esc(t.slice(Math.max(0, i - 40), i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length, i + q.length + 80))}`; d.onclick = () => { if (f.rid !== S.active) { openRoom(f.rid); setTimeout(() => jump(f.id), 1500); } else jump(f.id); }; res.append(d); });
          if (!found.length) res.innerHTML = '<div class="ct-sres"><small>No messages found.</small></div>'; };
        inp.addEventListener('input', Tri.debounce(run, 300)); allR.onchange = run; inp.addEventListener('keydown', e => { if (e.key === 'Escape') openSearch(); });
      }
      win.el.addEventListener('keydown', e => { if (e.ctrlKey && (e.key === 'f' || e.key === 'F') && S.active) { e.preventDefault(); openSearch(); } });
      const localNote = (cmd, lines) => { const id = 'local-' + newId(); S.msgs[id] = { by: 'root', type: 'sudo', cmd, body: lines.join('\n'), ts: Date.now() }; S.scrollDown = true; renderTimeline(); };
      async function send(ta) {
        const text = ta.value.trim(); if (!text || !S.active) return;
        const r = room(S.active); closeAC();
        if (/^\$sudo\b/i.test(text)) { ta.value = ''; autosize(ta); return sudo(text.replace(/^\$sudo\s*/i, '')); }
        if (text.startsWith('/') && !text.startsWith('//')) { ta.value = ''; autosize(ta); return slash(text); }
        if (r.locked && !isAdmin(r)) return Notify.push({ app: 'ChatTrimangees', title: 'Room locked', body: 'Only admins can write here right now.', timeout: 4000 });
        if (r.slowmode && !isAdmin(r) && !S.editing) { const lastMine = Math.max(0, ...visibleMsgs().filter(m => m.by === ME).map(m => m.ts)); const wait = lastMine + r.slowmode - Date.now(); if (wait > 0) return Notify.push({ app: 'ChatTrimangees', title: 'Slow mode is on', body: `You can send again in ${Math.ceil(wait / 1000)} s.`, timeout: 3000, silent: true }); }
        if (/^![a-z]/i.test(text)) { const [, bc, barg = ''] = /^!(\S+)\s*([\s\S]*)$/.exec(text); ta.value = ''; autosize(ta); await post(S.active, { body: text }); try { const reply = await bot(bc, barg.trim(), MYNAME); if (reply) await post(S.active, { type: 'bot', by: 'trimbot', body: reply }); } catch (err) { await post(S.active, { type: 'bot', by: 'trimbot', body: '🤖 I could not get that right now (' + err.message + ').' }); } return; }
        ta.value = ''; autosize(ta);
        if (S.editing) { const id = S.editing; S.editing = null; renderComposer(); fb.patch(`messages/${S.active}/${id}`, { body: text.replace(/^\/\//, '/'), edited: Date.now() }); return; }
        const msg = { body: text.replace(/^\/\//, '/') };
        if (S.replyTo) { msg.replyTo = S.replyTo; S.replyTo = null; }
        if (S.boom) { msg.destructAt = Date.now() + S.boom; S.boom = 0; }
        fb.del(`meta/${S.active}/typing/${ME}`); typingSent = 0;
        S.scrollDown = true; renderComposer();
        await post(S.active, msg).catch(() => Notify.push({ app: 'ChatTrimangees', title: 'Not sent', body: 'No connection. Check the internet and try again.', timeout: 5000 }));
      }
      async function delMsg(id) { await fb.del(`messages/${S.active}/${id}`); }

      // ---------- /commands ----------
      async function slash(text) {
        const [, cmd, arg = ''] = /^\/(\S+)\s*([\s\S]*)$/.exec(text) || [];
        const c = (cmd || '').toLowerCase();
        if (c === 'me') return arg && post(S.active, { type: 'emote', body: arg });
        if (c === 'shrug') return post(S.active, { body: (arg ? arg + ' ' : '') + '¯\\_(ツ)_/¯' });
        if (c === 'tableflip') return post(S.active, { body: (arg ? arg + ' ' : '') + '(╯°□°)╯︵ ┻━┻' });
        if (c === 'unflip') return post(S.active, { body: (arg ? arg + ' ' : '') + '┬─┬ノ( º _ ºノ)' });
        if (c === 'topic') { if (!arg) return localNote('topic', ['Usage: /topic <new topic>']); await fb.put(`rooms/${S.active}/topic`, arg); return post(S.active, { type: 'notice', body: `${MYNAME} changed the topic to "${arg}"` }); }
        if (c === 'roll') { const m = /^(\d*)d(\d+)$/i.exec(arg.trim() || 'd6'); if (!m) return localNote('roll', ['Usage: /roll 2d6']); const n = Math.min(20, +m[1] || 1), s = Math.min(1000, +m[2]); const rs = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * s)); return post(S.active, { type: 'notice', body: `🎲 ${MYNAME} rolled ${n}d${s}: ${rs.join(' + ')}${n > 1 ? ' = ' + rs.reduce((a, b) => a + b, 0) : ''}` }); }
        if (c === 'flip') return post(S.active, { type: 'notice', body: `🪙 ${MYNAME} flipped a coin: ${Math.random() < .5 ? 'Heads' : 'Tails'}` });
        if (c === '8ball') { const A = ['It is certain.', 'Without a doubt.', 'Yes.', 'Most likely.', 'Ask again later.', 'Cannot predict now.', "Don't count on it.", 'My sources say no.', 'Very doubtful.', 'Signs point to yes.']; return post(S.active, { type: 'notice', body: `🎱 ${MYNAME} asked "${arg || '…'}" — ${A[Math.floor(Math.random() * A.length)]}` }); }
        if (c === 'storm') { storm(); return post(S.active, { type: 'notice', body: `⛈️ ${MYNAME} summoned a thunderstorm` }); }
        if (c === 'clear') { S.clearedAt[S.active] = Date.now(); Settings.set('ctCleared', S.clearedAt); renderTimeline(); return; }
        if (c === 'help') return localNote('help', ['Commands:', ...SLASH.map(s => `  /${s[0]} ${s[1]}`.padEnd(24) + s[2]), '', 'Markdown: **bold** *italic* ~~strike~~ `code` ```code block```', 'Mention someone with @name. Admin commands: $sudo help']);
        localNote(text, [`Unknown command "/${cmd}". Type /help for the list. (Start with // to send a message that begins with /)`]);
      }

      // ---------- $sudo ----------
      function resolve(r, name) { const k = String(name || '').trim().toLowerCase().replace(/^@/, ''); if (!k) return null; return Object.keys(r.members || {}).concat(Object.keys(r.banned || {})).find(u => u === uidOf(k) || nameOf(u).toLowerCase() === k) || null; }
      const names = s => s.split(/,|&|\band\b/i).map(x => x.trim()).filter(Boolean);
      async function sudo(raw) {
        const r = room(S.active); const cmd = raw.trim(); const low = cmd.toLowerCase(); const out = []; let mt;
        const say = async () => post(S.active, { type: 'sudo', cmd, body: out.join('\n') });
        const adminOnly = ['delete', 'ban', 'unban', 'highlight', 'unhighlight', 'rename', 'set topic', 'promote', 'demote', 'lock', 'unlock', 'announce', 'slowmode'];
        if (adminOnly.some(a => low.startsWith(a)) && !isAdmin(r) && !low.startsWith('delete last message')) { out.push(`sudo: ${MYNAME} is not an admin of this room. This incident will be reported. 🙂`); return localNote(cmd, out); }
        const recent = () => visibleMsgs().filter(m => m.type !== 'sudo' && !m.id.startsWith('local-'));
        if (low === 'delete last message' || low === 'delete the last message') {
          const last = recent().filter(m => isAdmin(r) || m.by === ME).pop(); if (last) { await delMsg(last.id); out.push('Deleted 1 message.'); } else out.push('Nothing to delete.');
        } else if ((mt = /^delete (?:the )?last (\d+) messages?$/.exec(low))) {
          const ts = recent().slice(-Math.min(100, +mt[1])); await Promise.all(ts.map(m => delMsg(m.id))); out.push(ts.length ? `Deleted ${ts.length} message${ts.length === 1 ? '' : 's'}.` : 'Nothing to delete.');
        } else if ((mt = /^delete (?:the )?(?:last )?message from (.+)$/i.exec(cmd))) {
          const u = resolve(r, mt[1]); const m = u && recent().filter(x => x.by === u).pop();
          if (!u) out.push(`No member named "${mt[1].trim()}" here.`); else if (!m) out.push(`${nameOf(u)} has no messages here.`); else { await delMsg(m.id); out.push(`Deleted ${nameOf(u)}'s last message.`); }
        } else if (low === 'delete all messages' || low === 'delete everything') {
          await fb.del(`messages/${S.active}`); await fb.del(`rooms/${S.active}/last`); await fb.del(`meta/${S.active}/reads`); out.push('All messages in this room were deleted.');
        } else if ((mt = /^ban (.+)$/i.exec(cmd))) {
          for (const n of names(mt[1])) { const u = resolve(r, n); if (!u) out.push(`No member named "${n}".`); else if (u === ME) out.push("You can't ban yourself."); else { await fb.put(`rooms/${S.active}/banned/${u}`, true); await fb.del(`rooms/${S.active}/members/${u}`); out.push(`${nameOf(u)} was banned from this room.`); } }
        } else if ((mt = /^unban (.+)$/i.exec(cmd))) {
          for (const n of names(mt[1])) { const u = resolve(r, n) || uidOf(n); if (!(r.banned || {})[u]) out.push(`${nameOf(u)} is not banned.`); else { await fb.del(`rooms/${S.active}/banned/${u}`); await fb.put(`rooms/${S.active}/members/${u}`, true); out.push(`${nameOf(u)} can come back in.`); } }
        } else if ((mt = /^(un)?mute (.+)$/i.exec(cmd))) {
          const un = !!mt[1]; let list = muted();
          for (const n of names(mt[2])) { const u = resolve(r, n) || uidOf(n); if (u === ME) { out.push("You can't mute yourself."); continue; } list = un ? list.filter(x => x !== u) : [...new Set([...list, u])]; out.push(`${nameOf(u)} ${un ? 'is unmuted' : 'is muted (only for you)'}.`); }
          Settings.set('ctMuted', list); renderTimeline(); return localNote(cmd, out);
        } else if ((mt = /^(un)?highlight (?:the )?(last message|message from (.+))$/i.exec(cmd))) {
          const un = !!mt[1]; let m;
          if (mt[3]) { const u = resolve(r, mt[3]); m = u && recent().filter(x => x.by === u).pop(); } else m = un ? recent().filter(x => x.highlight).pop() : recent().pop();
          if (!m) out.push('No message found.'); else { await (un ? fb.del(`messages/${S.active}/${m.id}/highlight`) : fb.put(`messages/${S.active}/${m.id}/highlight`, true)); out.push(un ? 'Spotlight removed.' : 'Message highlighted.'); }
        } else if ((mt = /^rename (?:the )?room to (.+)$/i.exec(cmd))) {
          if (r.type === 'dm') out.push('Direct messages cannot be renamed.'); else { const n = mt[1].trim().replace(/\s+/g, '-').toLowerCase().slice(0, 40); await fb.put(`rooms/${S.active}/name`, n); out.push(`Renamed to #${n}.`); }
        } else if ((mt = /^set (?:the )?topic to (.+)$/i.exec(cmd))) {
          await fb.put(`rooms/${S.active}/topic`, mt[1].trim()); out.push('Topic updated.');
        } else if ((mt = /^(promote|demote) (.+?)(?: to (?:an? )?(?:admin|member))?$/i.exec(cmd))) {
          const u = resolve(r, mt[2]); const up = mt[1].toLowerCase() === 'promote';
          if (!u) out.push(`No member named "${mt[2].trim()}".`); else if (up && isAdmin(r, u)) out.push(`${nameOf(u)} is already an admin.`); else if (!up && u === 'adithya') out.push('Adithya is the owner and stays an admin.');
          else { await (up ? fb.put(`rooms/${S.active}/admins/${u}`, true) : fb.del(`rooms/${S.active}/admins/${u}`)); out.push(`${nameOf(u)} is now ${up ? 'an admin' : 'a member'}.`); }
        } else if (/^(un)?lock (?:the )?room$/.test(low)) {
          const un = low.startsWith('un'); await fb.put(`rooms/${S.active}/locked`, !un); out.push(un ? 'Room unlocked. Everyone can write again.' : 'Room locked. Only admins can write ($sudo still works).');
        } else if (low === 'status') {
          const ms = recent(); const mem = Object.keys(r.members || {});
          out.push(`room:      ${r.type === 'dm' ? 'direct message with ' + roomTitle(r) : '#' + r.name}`, `members:   ${mem.length} (${mem.map(u => nameOf(u) + (isAdmin(r, u) ? '*' : '') + ({ on: ' ●', idle: ' ◐', off: '' })[presenceOf(u)]).join(', ')})`,
            `online:    ${mem.filter(u => presenceOf(u) !== 'off').length}`, `messages:  ${ms.length}${ms.length ? ' (last ' + ago(ms[ms.length - 1].ts) + ')' : ''}`, `locked:    ${r.locked ? 'yes' : 'no'}`, `banned:    ${Object.keys(r.banned || {}).map(nameOf).join(', ') || 'nobody'}`,
            `muted:     ${muted().map(nameOf).join(', ') || 'nobody'} (only for you)`, `you:       ${MYNAME}${isAdmin(r) ? ' (admin)' : ''}`, `sync:      ${window.TRI_CHAT_DEMO ? 'demo mode (this browser only)' : S.online ? 'connected to Firebase' : 'offline'}`);
        } else if ((mt = /^self-?destruct(?: in)? (.+)$/i.exec(cmd))) {
          const ms = parseDur(mt[1]); if (!ms || ms > 24 * 36e5) { out.push('Usage: $sudo self-destruct 10s | 5m | 1h  (up to 24 hours)'); return localNote(cmd, out); }
          S.boom = ms; renderComposer(); out.push(`Armed 💣 Your next message deletes itself ${mt[1].trim()} after sending.`); return localNote(cmd, out);
        } else if (/^(cancel|disarm) self-?destruct$/.test(low)) { S.boom = 0; renderComposer(); out.push('Self-destruct disarmed.'); return localNote(cmd, out);
        } else if ((mt = /^poll\s+(?:"([^"]+)"|(.+?\?))\s*(.+)$/i.exec(cmd))) {
          const q = (mt[1] || mt[2]).trim(); const opts = mt[3].split(/,|\|/).map(x => x.trim()).filter(Boolean).slice(0, 10);
          if (opts.length < 2) { out.push('Usage: $sudo poll "Pizza or pasta?" Pizza, Pasta, Both'); return localNote(cmd, out); }
          await post(S.active, { type: 'poll', q, opts, body: '📊 ' + q }); return;
        } else if ((mt = /^announce\s+([\s\S]+)$/i.exec(cmd))) {
          const id = await post(S.active, { type: 'announce', body: '📢 ' + mt[1].trim() }); await fb.put(`rooms/${S.active}/pins/${id}`, Date.now()); return;
        } else if ((mt = /^slow-?mode\s+(.+)$/i.exec(cmd))) {
          if (/^(off|0)$/i.test(mt[1].trim())) { await fb.del(`rooms/${S.active}/slowmode`); out.push('Slow mode is off.'); }
          else { const ms = parseDur(mt[1]); if (!ms || ms > 36e5) { out.push('Usage: $sudo slowmode 30s | 2m | off'); return localNote(cmd, out); } await fb.put(`rooms/${S.active}/slowmode`, ms); out.push(`Slow mode on: members can send one message every ${mt[1].trim()}. Admins are not limited.`); }
        } else if (low === 'matrix') { matrix(); out.push('Wake up, ' + MYNAME + '…'); return localNote(cmd, out);
        } else if (low === 'whoami') { out.push(`${MYNAME} (${ME}) — ${isAdmin(r) ? 'admin' : 'member'} of ${r.type === 'dm' ? 'this conversation' : '#' + r.name}.`); return localNote(cmd, out);
        } else if (low === 'help' || !low) { out.push(...SUDO.map(s => s[0].padEnd(32) + s[1]), '', 'Admin commands need you to be an admin of the room. mute, poll, matrix and self-destruct work for everyone.', 'Bots: type !help'); return localNote(cmd, out);
        } else { out.push(`sudo: command not recognised: "${cmd}"`, 'Try $sudo help.'); return localNote(cmd, out); }
        await say();
      }

      // ---------- effects ----------
      function matrix() {
        const cv = document.createElement('canvas'); cv.className = 'ct-matrix'; main.append(cv);
        const w = cv.width = main.clientWidth, h = cv.height = main.clientHeight, x = cv.getContext('2d'); const cols = Math.floor(w / 14), y = Array(cols).fill(0).map(() => Math.random() * -50);
        const ch = 'アイウエオカキクケコサシスセソ0123456789TRIMANGEES'; let t0 = performance.now();
        const step = t => { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 0, w, h); x.fillStyle = '#35ff6a'; x.font = '14px monospace';
          for (let i = 0; i < cols; i++) { x.fillText(ch[Math.floor(Math.random() * ch.length)], i * 14, y[i] * 14); if (y[i] * 14 > h && Math.random() > .975) y[i] = 0; y[i]++; }
          if (t - t0 < 7000) requestAnimationFrame(step); else { cv.style.transition = 'opacity 1s'; cv.style.opacity = 0; setTimeout(() => cv.remove(), 1000); } };
        requestAnimationFrame(step);
      }
      function storm() {
        const cv = document.createElement('canvas'); cv.className = 'ct-matrix'; main.append(cv);
        const w = cv.width = main.clientWidth, h = cv.height = main.clientHeight, x = cv.getContext('2d'); const drops = Array.from({ length: 160 }, () => [Math.random() * w, Math.random() * h, 6 + Math.random() * 8]); let t0 = performance.now(), flash = 0;
        const step = t => { x.clearRect(0, 0, w, h); if (Math.random() < .012) flash = 1; if (flash > 0) { x.fillStyle = `rgba(220,230,255,${flash * .35})`; x.fillRect(0, 0, w, h); flash -= .08; }
          x.strokeStyle = 'rgba(160,190,255,.55)'; x.lineWidth = 1.2; x.beginPath(); for (const d of drops) { x.moveTo(d[0], d[1]); x.lineTo(d[0] - 2, d[1] + d[2] * 1.6); d[1] += d[2]; d[0] -= 1; if (d[1] > h) { d[1] = -10; d[0] = Math.random() * w; } } x.stroke();
          if (t - t0 < 6000) requestAnimationFrame(step); else { cv.style.transition = 'opacity 1s'; cv.style.opacity = 0; setTimeout(() => cv.remove(), 1000); } };
        requestAnimationFrame(step);
      }

      // ---------- right panel: room info ----------
      function renderRight() {
        const r = room(S.active); if (!r) { right.innerHTML = ''; return; }
        if (S.thread && S.msgs[S.thread]) {   // 2.9: a thread
          const root0 = S.msgs[S.thread]; const reps = Object.entries(S.msgs).map(([id, m]) => ({ id, ...m })).filter(m => m.thread === S.thread).sort((a, b) => a.ts - b.ts);
          const item = m => `<div class="ct-msg" data-id="${esc(m.id)}">${av(m.by)}<div class="bd"><span class="who" style="color:${colorOf(m.by)}">${esc(nameOf(m.by))}</span><span class="tm">${timeOf(m.ts)}</span><div class="tx">${fmt(m.body || m.name || '')}</div></div></div>`;
          right.innerHTML = `<div class="ct-thread"><div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0">🧵 Thread</h3><button class="ct-ib" data-close>✕</button></div><div class="list">${item({ id: S.thread, ...root0 })}<div class="ct-sec" style="padding-left:0">${reps.length} repl${reps.length === 1 ? 'y' : 'ies'}</div>${reps.map(item).join('')}</div><textarea rows="2" placeholder="Reply in the thread (Enter to send)"></textarea></div>`;
          right.querySelector('[data-close]').onclick = () => { S.thread = null; root.classList.remove('panel'); };
          const ta = right.querySelector('textarea'); ta.focus(); ta.onkeydown = async e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const t = ta.value.trim(); if (!t) return; ta.value = ''; await post(S.active, { body: t, thread: S.thread }); } };
          const l = right.querySelector('.list'); l.scrollTop = l.scrollHeight; return;
        }
        const mem = Object.keys(r.members || {}).sort((a, b) => (presenceOf(a) === 'off') - (presenceOf(b) === 'off') || nameOf(a).localeCompare(nameOf(b)));
        right.innerHTML = `<h3>${r.type === 'dm' ? esc(roomTitle(r)) : '#' + esc(r.name)}</h3><div class="sub">${esc(r.topic || (r.type === 'dm' ? 'Direct message' : 'No topic'))}</div>
          <div class="ct-sec" style="padding-left:0">Members · ${mem.length}</div>
          ${mem.map(u => `<div class="ct-mem">${av(u, 's', true)}<span class="nm">${esc(nameOf(u))}${u === ME ? ' <small>(you)</small>' : ''}</span>${isAdmin(r, u) ? '<span class="ct-tag adm">Admin</span>' : ''}${muted().includes(u) ? '<span class="ct-tag">Muted</span>' : ''}</div>`).join('')}
          ${Object.keys(r.banned || {}).length ? `<div class="ct-sec" style="padding-left:0">Banned</div>${Object.keys(r.banned).map(u => `<div class="ct-mem">${av(u, 's')}<span class="nm">${esc(nameOf(u))}</span>${isAdmin(r) ? `<button class="ct-btn" data-unban="${esc(u)}">Unban</button>` : ''}</div>`).join('')}` : ''}
          ${muted().length ? `<div class="ct-sec" style="padding-left:0">Muted (only for you)</div>${muted().map(u => `<div class="ct-mem">${av(u, 's')}<span class="nm">${esc(nameOf(u))}</span><button class="ct-btn" data-unmute="${esc(u)}">Unmute</button></div>`).join('')}` : ''}
          <div class="ct-sec" style="padding-left:0">Notifications</div>
          <select data-notif style="width:100%;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px">${[['all', 'Every message'], ['mentions', 'Only when I am mentioned'], ['off', 'Off (announcements still come)']].map(([k, l]) => `<option value="${k}" ${((Settings.get('ctNotif') || {})[S.active] || (r.type === 'dm' ? 'all' : 'mentions')) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
          ${r.slowmode ? `<div class="sub" style="margin-top:8px">🐢 Slow mode: one message every ${Math.round(r.slowmode / 1000)} s</div>` : ''}
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
            ${r.type !== 'dm' && isAdmin(r) ? '<button class="ct-btn" data-add>Add people</button>' : ''}
            ${r.type !== 'dm' ? '<button class="ct-btn" data-leave>Leave room</button>' : ''}
          </div>`;
        right.querySelectorAll('[data-unban]').forEach(b => b.onclick = () => sudo('unban ' + nameOf(b.dataset.unban)));
        const ns = right.querySelector('[data-notif]'); ns && (ns.onchange = () => Settings.set('ctNotif', { ...(Settings.get('ctNotif') || {}), [S.active]: ns.value }));
        right.querySelectorAll('[data-unmute]').forEach(b => b.onclick = () => { Settings.set('ctMuted', muted().filter(x => x !== b.dataset.unmute)); renderRight(); renderTimeline(); });
        const add = right.querySelector('[data-add]'); add && (add.onclick = () => pickPeople('Add people to #' + r.name, Object.keys(r.members || {}), async us => { for (const u of us) await fb.put(`rooms/${S.active}/members/${u}`, true); if (us.length) post(S.active, { type: 'notice', body: `${MYNAME} added ${us.map(nameOf).join(', ')}` }); }));
        const lv = right.querySelector('[data-leave]'); lv && (lv.onclick = async () => { if (!await Tri.confirmBox('Leave #' + r.name + '?', 'You can be added back by an admin.', undefined, 'Leave')) return; await post(S.active, { type: 'notice', body: `${MYNAME} left the room` }); await fb.del(`rooms/${S.active}/members/${ME}`); root.classList.remove('panel'); S.active = null; });
      }

      // ---------- dialogs ----------
      function modal(html, onReady) { const m = document.createElement('div'); m.className = 'ct-modal'; m.innerHTML = `<div>${html}</div>`; root.append(m); m.addEventListener('mousedown', e => { if (e.target === m) m.remove(); }); onReady(m, () => m.remove()); }
      const everyone = () => Object.keys({ ...S.users, ...S.presence, adithya: 1, tarun: 1, arjun: 1 });
      function newRoomDialog() {
        modal(`<h3>New room</h3><div class="sub" style="color:#8d97a5">Name</div><input placeholder="e.g. storm-chasers" maxlength="40"><div class="sub" style="color:#8d97a5">Topic (optional)</div><input placeholder="What is it about?"><div class="row"><button class="ct-btn" data-c>Cancel</button><button class="ct-btn pri" data-ok>Create</button></div>`, (m, close) => {
          const [n, t] = m.querySelectorAll('input'); n.focus();
          m.querySelector('[data-c]').onclick = close;
          const ok = async () => { const name = n.value.trim().replace(/\s+/g, '-').toLowerCase().replace(/[^a-z0-9_-]/g, ''); if (!name) return n.focus(); const id = name + '-' + Math.random().toString(36).slice(2, 6);
            const members = { [ME]: true }; everyone().forEach(u => { if (['adithya', 'tarun', 'arjun'].includes(u)) members[u] = true; });
            await fb.put(`rooms/${id}`, { name, topic: t.value.trim(), type: 'room', createdBy: ME, created: Date.now(), members, admins: { [ME]: true } }); close();
            S.rooms[id] = { name, members }; openRoom(id); post(id, { type: 'notice', body: `${MYNAME} created #${name}` }); };
          m.querySelector('[data-ok]').onclick = ok; m.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') close(); });
        });
      }
      function newDMDialog() { pickPeople('Message someone', [ME], us => us[0] && openDM(us[0]), true); }
      function pickPeople(title, exclude, done, single) {
        modal(`<h3>${esc(title)}</h3><input placeholder="Name (anyone who has opened ChatTrimangees, or type a new name)"><div class="ct-pick"></div><div class="row"><button class="ct-btn" data-c>Cancel</button><button class="ct-btn pri" data-ok>${single ? 'Message' : 'Add'}</button></div>`, (m, close) => {
          const inp = m.querySelector('input'), pk = m.querySelector('.ct-pick'); const chosen = new Set();
          const draw = () => { const q = inp.value.trim().toLowerCase(); let us = everyone().filter(u => !exclude.includes(u) && nameOf(u).toLowerCase().includes(q));
            if (q && !us.some(u => nameOf(u).toLowerCase() === q)) us.push(uidOf(q));
            pk.innerHTML = us.map(u => `<label class="ct-mem" style="cursor:pointer"><input type="${single ? 'radio' : 'checkbox'}" name="pp" value="${esc(u)}" ${chosen.has(u) ? 'checked' : ''} style="width:auto;margin:0">${av(u, 's', true)}<span class="nm">${esc(S.users[u] || S.presence[u] ? nameOf(u) : inp.value.trim() || u)}</span></label>`).join(''); };
          pk.addEventListener('change', e => { if (single) chosen.clear(); e.target.checked ? chosen.add(e.target.value) : chosen.delete(e.target.value); });
          inp.addEventListener('input', draw); draw(); inp.focus();
          m.querySelector('[data-c]').onclick = close;
          m.querySelector('[data-ok]').onclick = () => { close(); done([...chosen]); };
        });
      }

      renderList();
      win.onclose = () => { stops.forEach(f => f()); stopMsgs && stopMsgs(); stopTyping && stopTyping(); clearInterval(hb); clearInterval(presTimer); clearInterval(focusCheck); clearInterval(typingTimer); clearInterval(qTimer); document.removeEventListener('visibilitychange', markRead); offDraft(); fb.put(`presence/${ME}`, { name: MYNAME, ts: Date.now() - 100e3 }); };
    },
  });

  // pin it to the taskbar once (2.3)
  const pin = () => { if (!Settings.user || Settings.get('ctPinned23')) return; Settings.set('ctPinned23', true); const p = Settings.get('pinned') || []; if (!p.includes('chattrimangees')) Settings.set('pinned', [...p, 'chattrimangees']); };
  Tri.Bus.on('signedin', () => setTimeout(pin, 800));
  setTimeout(pin, 3000);
})();
