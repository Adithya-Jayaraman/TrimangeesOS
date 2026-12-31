// TrimangeesOS Max — original icon set (all drawn for Trimangees)
(function () {
  let gid = 0;
  const g = (stops, x2 = 1, y2 = 1) => { const id = 'g' + (++gid); return [id, `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`]; };
  const svg = (inner, defs = '') => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${inner}</svg>`;

  const A = {}; // app icons (colourful)
  A.logo = () => { const [a, da] = g(['#ffd27a', '#ff8a3d', '#ff4f7b']); const [b, db] = g(['#7cc4ff', '#3d6bff'], 0, 1); return svg(
    `<path d="M24 5 L43 39 H5 Z" fill="url(#${b})" opacity=".95"/><path d="M24 5 L34 23 L28 21 L24 26 L19 20 L14 23 Z" fill="url(#${a})"/><path d="M12 39 L24 18 L36 39 Z" fill="url(#${a})" opacity=".92"/><path d="M5 39 L15 22 L25 39 Z" fill="#fff" opacity=".18"/>`, da + db); };
  A.explorer = () => { const [a, d1] = g(['#ffd66b', '#f4a52a'], 0, 1); const [b, d2] = g(['#ffe38f', '#ffc444'], 0, 1); return svg(
    `<path d="M5 13a3 3 0 0 1 3-3h10l4 4h18a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="url(#${a})"/><path d="M5 19a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="url(#${b})"/><path d="M17 33l7-10 7 10z" fill="#ff8a3d" opacity=".75"/>`, d1 + d2); };
  A.folder = A.explorer;
  A.settings = () => { const [a, d] = g(['#a9b6cc', '#5b6880']); return svg(
    `<path d="M21 4h6l1.2 5.2a15 15 0 0 1 3.9 2.2l5-1.7 3 5.2-4 3.5a15 15 0 0 1 0 4.6l4 3.5-3 5.2-5-1.7a15 15 0 0 1-3.9 2.2L27 44h-6l-1.2-5.2a15 15 0 0 1-3.9-2.2l-5 1.7-3-5.2 4-3.5a15 15 0 0 1 0-4.6l-4-3.5 3-5.2 5 1.7a15 15 0 0 1 3.9-2.2z" fill="url(#${a})" transform="translate(0 0) scale(1)"/><circle cx="24" cy="24" r="7" fill="#26304a"/><circle cx="24" cy="24" r="4" fill="#ff8a3d"/>`, d); };
  A.notepad = () => { const [a, d] = g(['#6ec6ff', '#2f7de1'], 0, 1); return svg(
    `<rect x="9" y="6" width="30" height="37" rx="4" fill="url(#${a})"/><rect x="13" y="12" width="22" height="27" rx="2" fill="#fff"/><path d="M16 18h16M16 23h16M16 28h11M16 33h8" stroke="#7aa6d9" stroke-width="2" stroke-linecap="round"/><rect x="15" y="3" width="4" height="7" rx="2" fill="#1d4f9a"/><rect x="29" y="3" width="4" height="7" rx="2" fill="#1d4f9a"/>`, d); };
  A.calc = () => { const [a, d] = g(['#3b4257', '#1e2230'], 0, 1); return svg(
    `<rect x="8" y="4" width="32" height="40" rx="6" fill="url(#${a})"/><rect x="12" y="8" width="24" height="9" rx="2" fill="#9fe7c9"/><g fill="#5d6680"><rect x="12" y="21" width="6" height="5" rx="1.5"/><rect x="21" y="21" width="6" height="5" rx="1.5"/><rect x="12" y="29" width="6" height="5" rx="1.5"/><rect x="21" y="29" width="6" height="5" rx="1.5"/><rect x="12" y="37" width="15" height="4" rx="1.5"/></g><rect x="30" y="21" width="6" height="20" rx="1.5" fill="#ff8a3d"/>`, d); };
  A.terminal = () => svg(`<rect x="4" y="8" width="40" height="32" rx="5" fill="#141824"/><rect x="4" y="8" width="40" height="7" rx="5" fill="#2b3245"/><path d="M11 22l6 4-6 4" fill="none" stroke="#5cf2a8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 31h12" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`);
  A.browser = () => { const [a, d1] = g(['#4be3d0', '#2a7fff', '#7a4bff']); const [b, d2] = g(['#ffd27a', '#ff6a3d']); return svg(
    `<circle cx="24" cy="24" r="19" fill="url(#${a})"/><path d="M24 5a19 19 0 0 1 0 38" fill="#fff" opacity=".12"/><ellipse cx="24" cy="24" rx="19" ry="7" fill="none" stroke="url(#${b})" stroke-width="3" transform="rotate(-28 24 24)"/><path d="M16 30l8-14 8 14z" fill="#fff" opacity=".92"/>`, d1 + d2); };
  A.photos = () => { const [a, d1] = g(['#ffb36b', '#ff6a88', '#6a5cff'], 0, 1); return svg(
    `<rect x="5" y="9" width="38" height="30" rx="5" fill="url(#${a})"/><circle cx="34" cy="17" r="3.5" fill="#fff3c4"/><path d="M5 34l11-13 8 9 5-5 14 12v2a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z" fill="#1f2a55" opacity=".85"/><path d="M16 21l4 5-3-1-1 2-2-2z" fill="#fff"/>`, d1); };
  A.media = () => { const [a, d] = g(['#ff6a88', '#ff8a3d']); return svg(`<circle cx="24" cy="24" r="19" fill="url(#${a})"/><circle cx="24" cy="24" r="13" fill="#1a1426" opacity=".35"/><path d="M20 16.5l12 7.5-12 7.5z" fill="#fff"/>`, d); };
  A.paint = () => { const [a, d] = g(['#fff1dc', '#ffd9a8']); return svg(
    `<path d="M24 5C12 5 5 13 5 23c0 9 7 16 15 16 4 0 4-3 3-5-1-3 1-5 4-5h6c6 0 10-4 10-9C43 11 35 5 24 5z" fill="url(#${a})"/><circle cx="14" cy="20" r="3.4" fill="#ff4f7b"/><circle cx="21" cy="13" r="3.4" fill="#ffb020"/><circle cx="30" cy="13" r="3.4" fill="#36c98e"/><circle cx="36" cy="20" r="3.4" fill="#3d9bff"/><path d="M40 30l-9 13" stroke="#7b4a2a" stroke-width="3" stroke-linecap="round"/>`, d); };
  A.clock = () => { const [a, d] = g(['#5d7bff', '#2c3fa8'], 0, 1); return svg(`<circle cx="24" cy="25" r="18" fill="url(#${a})"/><circle cx="24" cy="25" r="14" fill="#f4f6ff"/><path d="M24 15v10l7 4" fill="none" stroke="#2c3fa8" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="25" r="2" fill="#ff8a3d"/><path d="M9 11l5-4M39 11l-5-4" stroke="#5d7bff" stroke-width="3" stroke-linecap="round"/>`, d); };
  A.calendar = () => { const [a, d] = g(['#ff6a6a', '#e0344d'], 0, 1); return svg(`<rect x="6" y="9" width="36" height="33" rx="5" fill="#f5f6fa"/><path d="M6 14a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v5H6z" fill="url(#${a})"/><rect x="14" y="5" width="4" height="8" rx="2" fill="#5a2230"/><rect x="30" y="5" width="4" height="8" rx="2" fill="#5a2230"/><text x="24" y="37" text-anchor="middle" font-size="15" font-weight="700" font-family="Inter,sans-serif" fill="#2a2f3f">${new Date().getDate()}</text>`, d); };
  A.weather = () => { const [a, d1] = g(['#ffe27a', '#ffa53d']); return svg(`<circle cx="19" cy="18" r="9" fill="url(#${a})"/><path d="M15 40h20a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 1 13z" fill="#eef3ff"/><path d="M15 40h20a8 8 0 0 0 3-.6" fill="none" stroke="#b9c7e6" stroke-width="2"/>`, d1); };
  A.taskmgr = () => { const [a, d] = g(['#36c98e', '#1b8a8f'], 0, 1); return svg(`<rect x="5" y="7" width="38" height="34" rx="5" fill="#1a2230"/><path d="M9 32l7-8 6 5 8-12 5 6 4-3" fill="none" stroke="url(#${a})" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 32l7-8 6 5 8-12 5 6 4-3V37H9z" fill="url(#${a})" opacity=".22"/>`, d); };
  A.store = () => { const [a, d1] = g(['#7a5cff', '#3d9bff'], 0, 1); return svg(`<path d="M8 16h32l-2 24a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="url(#${a})"/><path d="M17 18v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#2a2470" stroke-width="3" stroke-linecap="round"/><path d="M24 22l7 12H17z" fill="#ffb36b"/>`, d1); };
  A.keep = () => { const [a, d] = g(['#fff27a', '#ffd23d'], 0, 1); return svg(`<path d="M8 8h32v24l-10 10H8z" fill="url(#${a})"/><path d="M30 42V32h10z" fill="#d9a400"/><path d="M14 17h20M14 23h20M14 29h12" stroke="#8a6d00" stroke-width="2.2" stroke-linecap="round" opacity=".7"/><circle cx="24" cy="8" r="3" fill="#ff4f7b"/>`, d); };
  A.update = () => { const [a, d] = g(['#ffb36b', '#ff4f7b']); return svg(`<circle cx="24" cy="24" r="19" fill="url(#${a})"/><path d="M33 20a10 10 0 0 0-18-3M15 28a10 10 0 0 0 18 3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M14 11v7h7M34 37v-7h-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`, d); };
  A.recycle = () => { const [a, d] = g(['#cfe0ff', '#8fa7d6'], 0, 1); return svg(`<path d="M12 14h24l-2.5 26a3 3 0 0 1-3 2.7h-13a3 3 0 0 1-3-2.7z" fill="url(#${a})" opacity=".92"/><rect x="9" y="9" width="30" height="5" rx="2" fill="#b9cbee"/><path d="M19 22l2 15M29 22l-2 15M24 22v15" stroke="#5f77a8" stroke-width="2" stroke-linecap="round"/>`, d); };
  A.recycleFull = () => A.recycle().replace('</svg>', '<path d="M16 9l6-5 4 3 6-2 2 4" fill="#fff" stroke="#8fa7d6" stroke-width="1.5"/></svg>');
  A.pc = () => { const [a, d] = g(['#5da9ff', '#3b5fe0', '#ff8a3d']); return svg(`<rect x="4" y="8" width="40" height="27" rx="3" fill="#1e2433"/><rect x="7" y="11" width="34" height="21" rx="1.5" fill="url(#${a})"/><path d="M14 31l10-16 10 16z" fill="#fff" opacity=".85"/><path d="M18 40h12l-1-5h-10z" fill="#8a93a8"/><rect x="14" y="40" width="20" height="3" rx="1.5" fill="#a6aec0"/>`, d); };
  A.drive = () => { const [a, d] = g(['#ffb36b', '#ff6a3d']); return svg(`<rect x="13" y="4" width="22" height="40" rx="5" fill="#2a3044"/><rect x="17" y="3" width="14" height="8" rx="2" fill="#9aa3b8"/><rect x="13" y="16" width="22" height="16" fill="url(#${a})"/><text x="24" y="28" text-anchor="middle" font-size="8" font-weight="800" fill="#fff" font-family="Inter,sans-serif">TRI</text><circle cx="24" cy="38" r="1.8" fill="#5cf2a8"/>`, d); };
  A.htmlapp = () => { const [a, d] = g(['#ff8a3d', '#ff4f7b', '#7a5cff']); return svg(`<rect x="6" y="6" width="36" height="36" rx="9" fill="url(#${a})"/><path d="M18 18l-6 6 6 6M30 18l6 6-6 6M26 15l-4 18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`, d); };
  A.snip = () => { const [a, d] = g(['#ff6a88', '#7a5cff']); return svg(`<rect x="6" y="9" width="36" height="28" rx="4" fill="none" stroke="url(#${a})" stroke-width="3.5" stroke-dasharray="6 4"/><circle cx="17" cy="38" r="5" fill="none" stroke="#ff6a88" stroke-width="3"/><circle cx="31" cy="38" r="5" fill="none" stroke="#7a5cff" stroke-width="3"/><path d="M20 34l10-14M28 34L18 20" stroke="#cfd6ea" stroke-width="3" stroke-linecap="round"/>`, d); };
  A.help = () => { const [a, d] = g(['#5cf2a8', '#2a9dff']); return svg(`<circle cx="24" cy="24" r="19" fill="url(#${a})"/><path d="M18 19a6 6 0 1 1 8 5.7c-1.4.6-2 1.6-2 3V30" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="36" r="2.2" fill="#fff"/>`, d); };
  A.trivia = A.logo;

  // file-type icons
  const doc = (color, label) => svg(`<path d="M11 4h18l10 10v27a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="#f3f5fb"/><path d="M29 4v7a3 3 0 0 0 3 3h7z" fill="#c9d1e4"/><rect x="8" y="26" width="26" height="12" rx="2" fill="${color}"/><text x="21" y="35" text-anchor="middle" font-size="8" font-weight="800" font-family="Inter,sans-serif" fill="#fff">${label}</text>`);
  const F = {
    txt: () => svg(`<path d="M11 4h18l10 10v27a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="#f3f5fb"/><path d="M29 4v7a3 3 0 0 0 3 3h7z" fill="#c9d1e4"/><path d="M14 20h18M14 25h18M14 30h18M14 35h11" stroke="#8b96b0" stroke-width="2" stroke-linecap="round"/>`),
    image: () => svg(`<rect x="6" y="8" width="36" height="32" rx="4" fill="#5da9ff"/><circle cx="33" cy="17" r="3.5" fill="#fff3c4"/><path d="M6 34l11-12 8 8 5-4 12 10v0a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="#2c4a8a"/>`),
    audio: () => doc('#ff4f7b', '♪ MUSIC'), video: () => doc('#7a5cff', '▶ VIDEO'), html: () => A.htmlapp(), pdf: () => doc('#e0344d', 'PDF'),
    zip: () => doc('#c48a2a', 'ZIP'), code: () => doc('#2a9d8f', '</>'), json: () => doc('#5d6680', '{ }'), update: () => A.update(), file: () => doc('#8b96b0', 'FILE'),
    doc: () => doc('#2f7de1', 'DOC'), sheet: () => doc('#22a05b', 'SHEET'), exe: () => doc('#444b60', 'EXE')
  };

  // monochrome line icons (UI glyphs, use currentColor)
  const L = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  const U = {
    search: L('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'),
    taskview: L('<rect x="3" y="5" width="8" height="14" rx="2"/><rect x="13" y="5" width="8" height="9" rx="2"/>'),
    widgets: L('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>'),
    min: L('<path d="M6 12h12"/>', 'stroke-width="1.2"'), max: L('<rect x="6" y="6" width="12" height="12" rx="1.5"/>', 'stroke-width="1.2"'),
    restore: L('<rect x="5" y="8" width="11" height="11" rx="1.5"/><path d="M8 8V6.5A1.5 1.5 0 0 1 9.5 5h8A1.5 1.5 0 0 1 19 6.5v8a1.5 1.5 0 0 1-1.5 1.5H16"/>', 'stroke-width="1.2"'),
    close: L('<path d="M6 6l12 12M18 6L6 18"/>', 'stroke-width="1.2"'), x: L('<path d="M7 7l10 10M17 7L7 17"/>'),
    wifi: L('<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.2" r=".9" fill="currentColor"/>'),
    ethernet: L('<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M8 16v4M16 16v4M12 16v4M8 9h8"/>'),
    nonet: L('<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M3 3l18 18"/>'),
    vol: L('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
    mute: L('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
    battery: L('<rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M22 10.5v3"/><rect x="5" y="9.5" width="9" height="5" rx="1" fill="currentColor"/>'),
    plug: L('<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>'),
    sun: L('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: L('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    plane: L('<path d="M10.5 3.5a1.5 1.5 0 0 1 3 0V9l7 4v2l-7-2v5l2 1.5V21l-3.5-1-3.5 1v-1.5l2-1.5v-5l-7 2v-2l7-4z"/>'),
    bluetooth: L('<path d="M7 7l10 10-5 4V3l5 4L7 17"/>'), focus: L('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>'),
    bell: L('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'), bellOff: L('<path d="M6 16V11a6 6 0 0 1 9-5.2M18 11v5l2 2H8M10 21h4M3 3l18 18"/>'),
    power: L('<path d="M12 3v9"/><path d="M6.3 6.3a8 8 0 1 0 11.4 0"/>'), restart: L('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>'),
    lock: L('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'), signout: L('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>'),
    user: L('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'), users: L('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a6.5 6.5 0 0 1 3.5 6.5"/>'),
    gear: L('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    chevR: L('<path d="M9 6l6 6-6 6"/>'), chevL: L('<path d="M15 6l-6 6 6 6"/>'), chevD: L('<path d="M6 9l6 6 6-6"/>'), chevU: L('<path d="M6 15l6-6 6 6"/>'),
    back: L('<path d="M19 12H5M11 6l-6 6 6 6"/>'), fwd: L('<path d="M5 12h14M13 6l6 6-6 6"/>'), up: L('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    refresh: L('<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8"/><path d="M20 3v5h-5"/>'), home: L('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
    usb: L('<rect x="7" y="9" width="10" height="13" rx="2"/><path d="M9 9V3h6v6M10.5 5.5h.01M13.5 5.5h.01M10 17h4"/>'),
    mail: L('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>'),
    reply: L('<path d="M10 7L4 12l6 5M4 12h10a6 6 0 0 1 6 6v1"/>'), star: L('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>'),
    send: L('<path d="M4 12L20 4l-6 16-3-7z"/><path d="M11 13l9-9"/>'), clip: L('<path d="M20 11l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.5 3.5 0 0 1 5 5L10 17a2 2 0 0 1-3-3l7.5-7.5"/>'),
    inbox: L('<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>'), zip: L('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 3v2m0 2v2m0 2v2"/><rect x="10.5" y="13" width="3" height="4" rx="1"/>'),
    preview: L('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/>'), star2: L('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor"/>'),
    plus: L('<path d="M12 5v14M5 12h14"/>'), minus: L('<path d="M5 12h14"/>'), check: L('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    trash: L('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), edit: L('<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>'),
    copy: L('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
    cut: L('<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16L19 4M16 16L5 4"/>'),
    paste: L('<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>'),
    rename: L('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 11v2M12 4v16M10 4h4M10 20h4"/>'),
    newfolder: L('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5h5"/>'),
    newfile: L('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/>'),
    grid: L('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    list: L('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'), sort: L('<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>'),
    open: L('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    info: L('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'), warn: L('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>'),
    star: L('<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>'), pin: L('<path d="M15 3l6 6-3 1-4 4 1 5-2 1-4-4-5 5M9 9l-1-3 1-1"/>'),
    download: L('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'), upload: L('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
    save: L('<path d="M5 4h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
    play: L('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'), pause: L('<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>'),
    prev: L('<path d="M18 5L9 12l9 7zM6 5v14"/>'), next: L('<path d="M6 5l9 7-9 7zM18 5v14"/>'), stop: L('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'),
    flag: L('<path d="M5 21V4h11l-2 4 2 4H5"/>'), timer: L('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'), alarm: L('<circle cx="12" cy="13" r="7"/><path d="M12 10v3l2 1.5M4 5l3-2M20 5l-3-2"/>'),
    stopwatch: L('<circle cx="12" cy="14" r="7"/><path d="M12 14V10M10 2h4M18 6l1.5-1.5"/>'), globe: L('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    palette: L('<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.4-2.2-.7-1.5.3-2.8 1.8-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7" r="1" fill="currentColor"/>'),
    display: L('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'), apps: L('<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>'),
    clockU: L('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), shield: L('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'), storage: L('<rect x="3" y="5" width="18" height="6" rx="2"/><rect x="3" y="13" width="18" height="6" rx="2"/><path d="M7 8h.01M7 16h.01"/>'),
    brush: L('<path d="M15 4l5 5-9 9H6v-5z"/><path d="M6 18c0 2-1.5 3-3 3 1-1 1-2 1-3"/>'), eraser: L('<path d="M8 20h12M4 15l9-9 6 6-7 7H8z"/>'), bucket: L('<path d="M5 11l7-7 7 7-7 7z"/><path d="M19 15s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4z"/>'),
    line: L('<path d="M5 19L19 5"/>'), rect: L('<rect x="4" y="6" width="16" height="12" rx="1"/>'), circle: L('<circle cx="12" cy="12" r="8"/>'), text: L('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'),
    undo: L('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), redo: L('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
    zoomin: L('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 8v5M8 10.5h5"/>'), zoomout: L('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 10.5h5"/>'),
    rotate: L('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'), fullscreen: L('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
    shuffle: L('<path d="M16 4h4v4M4 20L20 4M20 16v4h-4M15 15l5 5M4 4l5 5"/>'), repeat: L('<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>'),
    tab: L('<path d="M3 20V8a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9"/>'), more: L('<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>'),
    desktop: L('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M3 13h18M9 21h6"/>'), doc: L('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
    pics: L('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>'), music: L('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
    videos: L('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>'), dl: L('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    star2: L('<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z" fill="currentColor"/>'), sparkle: L('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'),
    snapL: L('<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="5" y="6" width="6" height="12" rx="1" fill="currentColor"/>'), keyboard: L('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'),
    cpu: L('<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'), mem: L('<rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M7 7v10M11 7v10M15 7v10M3 20h18"/>'),
    pen: L('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'), heart: L('<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>'), link: L('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>')
  };

  // weather glyphs (colourful, small)
  const W = {
    sun: () => svg(`<circle cx="24" cy="24" r="9" fill="#ffcf4a"/><g stroke="#ffcf4a" stroke-width="3" stroke-linecap="round"><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11.3 11.3l3.5 3.5M33.2 33.2l3.5 3.5M11.3 36.7l3.5-3.5M33.2 14.8l3.5-3.5"/></g>`),
    moon: () => svg(`<path d="M32 30A13 13 0 0 1 20 9a14 14 0 1 0 19 19 13 13 0 0 1-7 2z" fill="#ffe7a3"/>`),
    partly: () => svg(`<circle cx="19" cy="18" r="8" fill="#ffcf4a"/><path d="M16 39h19a7.5 7.5 0 0 0 0-15 10 10 0 0 0-19.4 3A6 6 0 0 0 16 39z" fill="#f2f5ff"/>`),
    cloud: () => svg(`<path d="M13 37h22a8.5 8.5 0 0 0 0-17 11.5 11.5 0 0 0-22 3.5A6.8 6.8 0 0 0 13 37z" fill="#dfe5f2"/>`),
    rain: () => svg(`<path d="M13 30h22a8.5 8.5 0 0 0 0-17 11.5 11.5 0 0 0-22 3.5A6.8 6.8 0 0 0 13 30z" fill="#c9d3e8"/><path d="M17 34l-2 6M25 34l-2 6M33 34l-2 6" stroke="#4aa3ff" stroke-width="2.6" stroke-linecap="round"/>`),
    storm: () => svg(`<path d="M13 29h22a8.5 8.5 0 0 0 0-17 11.5 11.5 0 0 0-22 3.5A6.8 6.8 0 0 0 13 29z" fill="#8f9ab8"/><path d="M25 27l-5 9h5l-3 8 9-11h-5l3-6z" fill="#ffcf4a"/>`),
    fog: () => svg(`<path d="M8 20h32M6 27h36M10 34h28" stroke="#cfd6ea" stroke-width="3.2" stroke-linecap="round"/>`),
    snow: () => svg(`<path d="M13 28h22a8.5 8.5 0 0 0 0-17 11.5 11.5 0 0 0-22 3.5A6.8 6.8 0 0 0 13 28z" fill="#e6ecf8"/><g fill="#fff" stroke="#9ab" stroke-width=".5"><circle cx="17" cy="36" r="2.2"/><circle cx="25" cy="40" r="2.2"/><circle cx="33" cy="36" r="2.2"/></g>`)
  };
  const weatherFor = (code, day = true) => {
    if (code === 0 || code === 1) return day ? W.sun() : W.moon();
    if (code === 2) return W.partly(); if (code === 3) return W.cloud(); if (code === 45 || code === 48) return W.fog();
    if (code >= 95) return W.storm(); if ((code >= 71 && code <= 77) || code === 85 || code === 86) return W.snow();
    return W.rain();
  };
  const weatherText = c => ({ 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Storm & hail', 99: 'Severe storm' }[c] || 'Mixed');

  function fileIcon(name, isDir) {
    if (isDir) return A.folder();
    const e = (name.split('.').pop() || '').toLowerCase();
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(e)) return F.image();
    if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(e)) return F.audio();
    if (['mp4', 'webm', 'mkv', 'mov'].includes(e)) return F.video();
    if (['html', 'htm'].includes(e)) return F.html(); if (e === 'pdf') return F.pdf(); if (['zip', 'rar', '7z', 'gz', 'tar'].includes(e)) return F.zip();
    if (['js', 'py', 'css', 'ts', 'c', 'cpp', 'rs', 'sh', 'bat'].includes(e)) return F.code(); if (e === 'json') return F.json();
    if (e === 'triupdate') return F.update(); if (['txt', 'md', 'log', 'ini', 'cfg'].includes(e)) return F.txt();
    if (['doc', 'docx', 'tridoc'].includes(e)) return F.doc(); if (['xls', 'xlsx', 'csv', 'trisheet'].includes(e)) return F.sheet(); if (e === 'exe') return F.exe();
    return F.file();
  }

  window.Icons = { A, F, U, W, weatherFor, weatherText, fileIcon };
})();
