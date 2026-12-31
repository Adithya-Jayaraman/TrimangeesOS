// TrimangeesOS Max 1.7 — TriShell understands plain English and reads the folder you're in.
// "show my pictures", "make a folder called storms", "delete the notes file", "is it going to rain?",
// "send Tarun a mail saying look up!" … are turned into commands, shown, then run.
(function () {
  const { Settings, Apps, WM, baseName, joinPath, parentPath } = Tri;
  const me = () => Settings.user;
  const C = { dim: '#7d869e', ok: '#5cf2a8', err: '#ff8a8a', acc: '#ffb36b', say: '#9fd4ff', warn: '#ffd23d' };
  const exec0 = TriShell.exec; const R = (p, cwd) => TriShell.resolvePath(p, cwd);
  const q = s => /[\s"]/.test(s) ? `"${String(s).replace(/"/g, '')}"` : s;
  const lev = (a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const clean = s => String(s || '').trim().replace(/^["']|["']$/g, '').replace(/^(?:the|my|this|that|a|an)\s+/i, '').replace(/\s+(?:file|folder|directory|app|application|window)$/i, '').trim();
  const PEOPLE = ['Adithya', 'Tarun', 'Arjun'];

  // ---------------- reading the folder: turn a loose name into a real path ----------------
  const FOLDERS = { home: '~', 'home folder': '~', documents: '~/Documents', docs: '~/Documents', document: '~/Documents', pictures: '~/Pictures', photos: '~/Pictures', images: '~/Pictures', pics: '~/Pictures', music: '~/Music', songs: '~/Music', videos: '~/Videos', movies: '~/Videos', downloads: '~/Downloads', download: '~/Downloads', desktop: '~/Desktop', playground: '~/TermiGuide Playground', 'termiguide playground': '~/TermiGuide Playground', apps: '/Apps', pendrive: '/', drive: '/', 'recycle bin': '/RecycleBin/@', bin: '/RecycleBin/@', trash: '/RecycleBin/@' };
  async function list(dir) { try { return await API.list(dir); } catch { return []; } }
  async function ref(name, x, want = 'any') { // want: any | file | dir
    name = clean(name); if (!name) return null;
    const known = FOLDERS[name.toLowerCase()]; if (known && want !== 'file') return R(known.replace('@', me()), x.cwd);
    const direct = R(name, x.cwd); const st = await API.stat(direct).catch(() => null);
    if (st && (want === 'any' || (want === 'dir') === !!st.dir)) return direct;
    const dir = name.includes('/') ? R(name.slice(0, name.lastIndexOf('/')) || '.', x.cwd) : x.cwd; const base = name.slice(name.lastIndexOf('/') + 1).toLowerCase();
    const items = (await list(dir)).filter(f => !f.name.startsWith('.') && (want === 'any' || (want === 'dir') === !!f.dir));
    const stem = f => f.name.toLowerCase().replace(/\.[^.]+$/, '');
    const pick = items.find(f => f.name.toLowerCase() === base) || items.find(f => stem(f) === base) || (items.filter(f => f.name.toLowerCase().startsWith(base)).length === 1 && items.find(f => f.name.toLowerCase().startsWith(base))) || (items.filter(f => f.name.toLowerCase().includes(base)).length === 1 && items.find(f => f.name.toLowerCase().includes(base))) || (base.length > 3 && items.find(f => lev(stem(f), base) <= 2));
    if (pick) return joinPath(dir, pick.name);
    if (want !== 'file') { const home = (await list(`/Users/${me()}`)).find(f => f.dir && f.name.toLowerCase() === base); if (home) return `/Users/${me()}/${home.name}`; }
    return null;
  }
  const rel = (p, x) => p.startsWith(x.cwd + '/') ? p.slice(x.cwd.length + 1) : p;
  async function libFind(name) { const idx = await TriLibrary.index(); const n = clean(name).toLowerCase().replace(/\s+/g, ''); if (!n) return null; return idx.apps.find(a => a.id === n || a.name.toLowerCase().replace(/\s+/g, '') === n) || idx.apps.find(a => a.name.toLowerCase().replace(/\s+/g, '').includes(n)) || idx.apps.find(a => lev(a.name.toLowerCase().replace(/\s+/g, ''), n) <= 2); }
  function appFind(name) { const n = clean(name).toLowerCase().replace(/\s+/g, ''); if (!n) return null; const all = Object.entries(Apps.list).filter(([, a]) => !a.hidden); return (all.find(([id, a]) => id === n || a.name.toLowerCase().replace(/\s+/g, '') === n) || all.find(([, a]) => a.name.toLowerCase().replace(/\s+/g, '').includes(n)) || all.find(([, a]) => n.length > 3 && lev(a.name.toLowerCase().replace(/\s+/g, ''), n) <= 2) || [])[0] || null; }

  // ---------------- understanding a sentence ----------------
  const FILLER = /^(?:please|pls|plz|can you|could you|would you|will you|can i|could i|hey|hi|hello|ok|okay|so|now|then|i want to|i wanna|i want|i need to|i need|i would like to|i'd like to|let's|lets|just|kindly|go ahead and|help me|tell me|show me how to)\s+/i;
  const TAIL = /\s+(?:please|pls|for me|now|thanks|thank you|right now)$/i;
  async function understand(raw, x) {
    let s = raw.trim().replace(/[?!.]+$/, ''); for (let i = 0; i < 4; i++) s = s.replace(FILLER, ''); s = s.replace(TAIL, '').trim(); const low = s.toLowerCase(); let m;
    if (!s) return null;
    if (/^(hi|hello|hey|yo|hiya|namaste|good (morning|afternoon|evening))$/i.test(raw.trim().replace(/[!.]+$/, ''))) return { reply: `Hi ${me()}! What shall we do? Try "show my files", "open hail dodge" or "what's the weather".` };
    if (/^(thanks|thank you|thx|ty|cool|nice|great|awesome)\b/.test(low)) return { reply: 'You\'re welcome! 😊' };
    if (/^(help|what can (you|i) do|commands|how does this work|how do i use (this|you)|what do i type)$/.test(low)) return { cmd: 'help', pre: 'You can talk to me normally — like "make a folder called storms" or "is it going to rain?". Here are the short commands too:' };
    if (/^(teach me|learn|tutorial|guide|termiguide|how do i learn)/.test(low)) return { cmd: 'guide', say: 'Opening TermiGuide — it has missions to practise with.' };
    if (/^(where am i|which folder(?: am i in)?|what folder(?: is this| am i in)?|current folder|what('s| is) this folder)$/.test(low)) return { cmd: 'pwd', say: '' };
    if (/^(who am i|whoami|which account|what('s| is) my name)$/.test(low)) return { cmd: 'whoami' };
    if (/^(clear|clean)( the)?( screen| terminal| it)?( up)?$/.test(low)) return { cmd: 'clear' };
    if (/^(what did i (type|do)|history|my commands|show (my )?history)$/.test(low)) return { cmd: 'history' };
    if ((m = /^(?:go |move |take me |switch |change )?(?:back|up)(?: a folder| one folder| one level| a level)?$/.exec(low))) return { cmd: 'cd ..', say: '⬆️ Went up one folder.' };
    if (/^(?:go |take me )?(?:back )?home$/.test(low)) return { cmd: 'cd ~', say: '🏠 You\'re in your home folder.' };
    // the time, maths, speaking, reminders
    if (/^(?:what(?:'s| is) )?(?:the )?(time|date|day)(?: is it)?(?: today| now)?$/.test(low) || /^what day is it/.test(low)) return { cmd: 'date' };
    if ((m = /^(?:what(?:'s| is)|calculate|calc|compute|how much is|work out|solve)\s+([\d\s+\-*/x×÷().^%,]+)$/i.exec(s)) || (m = /^([\d.\s]+[+\-*/×÷^x][\d\s+\-*/x×÷().^]+)$/i.exec(s))) return { cmd: 'calc ' + m[1].replace(/(\d)\s*x\s*(\d)/gi, '$1*$2') };
    if ((m = /^(?:say|speak|read out|read aloud)\s+(.+)$/i.exec(s))) return { cmd: 'say ' + m[1] };
    if ((m = /^(?:remind me(?: to)?|notify me(?: to| about)?|alert me(?: to)?|send (?:me )?a notification(?: saying)?)\s+(.+)$/i.exec(s))) return { cmd: `notify Reminder ${q(m[1])}`, say: '🔔 Done — check the notification.' };
    // weather and sky
    if (/\b(rain|raining|umbrella|thunder|storm(s|y)?)\b/.test(low) && /^(is|will|are|any|should|do|does|what|when|could)\b/.test(low) && !/\b(file|folder|log)\b/.test(low)) return { cmd: 'weather', after: rainAnswer };
    if (/^(?:what(?:'s| is) the |how(?:'s| is) the |check the |show (?:me )?the |get the )?(weather|forecast|temperature)(?: today| now| like| outside)?$/.test(low) || /^how (hot|cold|warm) is it/.test(low)) return { cmd: 'weather' };
    if (/\b(clouds?|sky)\b/.test(low) && /^(what|which|any|show|look|clouds|sky|tell)/.test(low) && !/\b(file|folder|diary|log|guide|atlas)\b/.test(low)) return { cmd: 'sky' };
    // mail
    if ((m = /^(?:send|write|email|mail|message|tell)\s+(?:an?\s+)?(?:e?mail|message|note)?\s*(?:to\s+)?(adithya|tarun|arjun)(?:\s*(?:and|,)\s*(adithya|tarun|arjun))?\s*(?:an?\s+)?(?:e?mail|message|note)?\s*(?:saying|that says|that|telling (?:him|them)|:|,|with|-)?\s*(.+)$/i.exec(s)) && m[3]) {
      const to = [m[1], m[2]].filter(Boolean).map(n => PEOPLE.find(p => p.toLowerCase() === n.toLowerCase())); const subject = m[3].split(/\s+/).slice(0, 6).join(' ') + (m[3].split(/\s+/).length > 6 ? '…' : '');
      return { cmd: `mail send ${to.join(',')} ${q(subject)} -- ${m[3]}`, confirm: `Send this TriMail to ${to.join(' and ')}?\n   "${m[3]}"` };
    }
    if (/^(?:check|show|open|read|any|do i have)\s+(?:my\s+)?(?:new\s+|any\s+)?(?:e?mails?|inbox|messages)/.test(low) || /^(inbox|mail|email)$/.test(low)) return { cmd: 'mail' };
    // modes and power
    if (/\b(soft night|no[- ]?contrast|low[- ]?contrast|soft mode|easy on (?:my|the) eyes)\b/.test(low) && window.TriSoft) { const off = /\b(off|disable|stop|normal)\b/.test(low); TriSoft.set(off ? 'off' : 'on'); return { reply: off ? '🌗 Soft night off — back to normal.' : '🌙 Soft night on. Easy on the eyes.' }; }
    if ((m = /\b(dark|light)\s*(?:mode|theme)\b/.exec(low))) { const t = /\b(off|disable|stop)\b/.test(low) ? (m[1] === 'dark' ? 'light' : 'dark') : m[1]; return { cmd: 'theme ' + t, say: `🎨 Switched to ${t} mode.` }; }
    if ((m = /\b(?:turn|switch|put|set)\s+(on|off)\s+(?:the\s+)?(night\s*light|focus|do not disturb|efficiency(?: mode)?)\b/.exec(low)) || (m = /\b(?:turn|switch|put|set)\s+(?:the\s+)?(night\s*light|focus|do not disturb|efficiency(?: mode)?)\s+(on|off)\b/.exec(low)) || (m = /^(night\s*light|focus|efficiency(?: mode)?)\s+(on|off)$/.exec(low))) {
      const onoff = /^(on|off)$/.test(m[1]) ? m[1] : m[2], what = /^(on|off)$/.test(m[1]) ? m[2] : m[1];
      if (/efficiency/.test(what)) { TriPerf.set(onoff === 'on'); return { reply: `⚡ Efficiency mode ${onoff}.` }; }
      return { cmd: (/night/.test(what) ? 'night ' : 'focus ') + onoff };
    }
    if (/^(lock|lock (the )?(screen|computer|pc|it))$/.test(low)) return { cmd: 'lock' };
    if (/^(restart|reboot)( the)?( computer| os| trimangees.*)?$/.test(low)) return { cmd: 'restart', confirm: 'Restart TrimangeesOS Max now?' };
    if (/^(shut ?down|turn off|power off|switch off)( the)?( computer| os| pc| trimangees.*)?$/.test(low)) return { cmd: 'shutdown', confirm: 'Shut down TrimangeesOS Max now?' };
    if (/\b(how much space|free space|storage|disk space|space left|space is left)\b/.test(low)) return { cmd: 'du' };
    if ((m = /^(?:(make|create|do|take|start|run)\s+)?(?:a\s+|my\s+|the\s+|new\s+)*(?:back ?ups?|restore points?)(\s+now)?$/.exec(low)) || (m = /^(?:(show|list|see))\s+(?:my\s+|the\s+)?(?:back ?ups|restore points)$/.exec(low))) return (m[1] && !/show|list|see/.test(m[1])) || m[2] ? { cmd: 'backup now' } : { cmd: 'backup' };
    if (/^(check (for )?updates?|any updates?|update|is there an update)/.test(low)) return { cmd: 'update' };
    if (/^(what(?:'s| is) open|(?:show |list )?open windows|which windows)/.test(low)) return { cmd: 'ps' };
    if (/^(close|kill) (everything|all( windows)?|all apps)$/.test(low)) return { cmd: 'kill all', say: 'Closed everything except me.' };
    if ((m = /^(?:close|kill|quit|exit)\s+(?:the\s+)?(.+?)(?:\s+(?:window|app))?$/i.exec(s)) && !/^(trishell|terminal|this|me)$/i.test(clean(m[1]))) { const w = WM.wins.find(w => (w.title || '').toLowerCase().includes(clean(m[1]).toLowerCase())); if (w) return { cmd: 'kill ' + (WM.wins.indexOf(w) + 1), say: `Closed ${w.title}.` }; return { reply: `I can't see an open window called "${clean(m[1])}". Type "what's open" to see them.` }; }
    if ((m = /^(?:open\s+)?settings(?:\s+(?:for|page)?\s*(.*))?$/.exec(low))) return { cmd: 'settings ' + ({ wallpaper: 'personal', theme: 'personal', accessibility: 'access', sound: 'system', storage: 'storage', backup: 'backup', speed: 'speed' }[clean(m[1] || '')] || '').trim() };
    if (/^(?:what|which|show|list|see)\s+(?:all\s+)?(?:my\s+|the\s+)?apps/.test(low) || /^(what|which) apps (do i have|are there)/.test(low)) return { cmd: 'apps' };
    // the library
    if ((m = /^(?:install|get|download|add)\s+(?:all|every)\s+(?:the\s+|of the\s+)?(.+?)(?:\s+apps?)?$/i.exec(s))) {
      const idx = await TriLibrary.index(); const cats = [...new Set(idx.apps.map(a => a.cat))]; const c = cats.find(c => c.toLowerCase().startsWith(clean(m[1]).toLowerCase())) || cats.find(c => c.toLowerCase().includes(clean(m[1]).toLowerCase()));
      if (c) { const n = idx.apps.filter(a => a.cat === c).length; return { cmd: `lib install cat ${c}`, confirm: `Install all ${n} ${c} apps?` }; }
    }
    if ((m = /^(?:install|get|download)\s+(?:the\s+)?(.+?)(?:\s+app)?$/i.exec(s))) { const t = clean(m[1]); if (/\.html?$/i.test(t)) { const f = await ref(t, x, 'file'); if (f) return { cmd: `install ${q(rel(f, x))}` }; } const a = await libFind(t); if (a) return { cmd: `lib install ${a.id}`, say: `${a.icon} ${a.name} is in Start now. Say "open ${a.name.toLowerCase()}" to play.` }; return { reply: `I couldn't find an app called "${t}" in the library. Try "show library" to see them all.` }; }
    if ((m = /^(?:uninstall|remove the app|delete the app)\s+(.+)$/i.exec(s))) return { cmd: `uninstall ${clean(m[1])}`, confirm: `Uninstall ${clean(m[1])}?` };
    if (/^(show |open |list |see )?(the )?(app )?(library|store)$/.test(low)) return { cmd: /store/.test(low) ? 'store' : 'lib' };
    // folders: create, go to, list
    if ((m = /^(?:make|create|add|new)\s+(?:a\s+|an\s+|another\s+)?(?:new\s+)?(?:folder|directory|dir)(?:\s+(?:called|named|with the name|:))?\s+(.+)$/i.exec(s))) { const n = clean(m[1].replace(/^(called|named)\s+/i, '')); return { cmd: `mkdir ${q(n)}`, say: `📁 Made the folder "${n}". Say "go to ${n}" to go inside.` }; }
    if ((m = /^(?:make|create|add|new|start)\s+(?:a\s+|an\s+)?(?:new\s+)?(?:(text|html|web|python|markdown|empty|blank)\s+)?(?:file|note|document|doc|page|script)(?:\s+(?:called|named|:))?\s+(.+?)(?:\s+(?:saying|that says|with|containing|with the text|which says|and write)\s+(.+))?$/i.exec(s))) {
      let n = clean(m[2].replace(/^(called|named)\s+/i, '')); if (!/\.\w+$/.test(n)) n += { html: '.html', web: '.html', python: '.py', markdown: '.md' }[(m[1] || '').toLowerCase()] || (/page/.test(low) ? '.html' : /script/.test(low) ? '.py' : '.txt');
      return m[3] ? { cmd: `echo ${m[3]} > ${q(n)}`, say: `📄 Made ${n} with your text in it.` } : { cmd: `touch ${q(n)}`, say: `📄 Made the empty file ${n}. Say "write hello in ${n}" to add text.` };
    }
    if ((m = /^(?:make|create|new)\s+(?:a\s+|an\s+)?(?:new\s+)?([\w\- ]+?)\s+(?:folder|directory)$/i.exec(s))) { const n = clean(m[1]); return { cmd: `mkdir ${q(n)}`, say: `📁 Made the folder "${n}".` }; }
    if ((m = /^(?:go|move|take me|switch|change|navigate|cd|open folder|enter|get into)\s+(?:to\s+|into\s+|in\s+|inside\s+)?(?:the\s+|my\s+)?(.+?)(?:\s+folder)?$/i.exec(s)) && !/^(back|up|home)$/i.test(m[1]) && !/\s(?:to|into|inside)\s/i.test(m[1])) { const p = await ref(m[1], x, 'dir'); if (p) return { cmd: `cd ${q(rel(p, x))}`, say: '' }; if (/^(go|move|take me|navigate|cd|enter)/i.test(s)) return { reply: `I can't find a folder called "${clean(m[1])}" here.`, suggest: true }; }
    if ((m = /^(?:show|list|see|display|what(?:'s| is) in|whats in|what(?:'s| is) inside|look (?:in|at|inside)|open)(?:\s+me)?(?:\s+(?:all\s+)?(?:the\s+|my\s+)?(?:files|stuff|everything|things|items|contents))?(?:\s+(?:in|inside|of|from))?(?:\s+(?:the|my))?\s*(.*?)(?:\s+folder)?$/i.exec(s))) {
      const t = clean(m[1]);
      if (!t || /^(here|this folder|this|it|files|all|everything)$/i.test(t)) return { cmd: 'ls' };
      const special = { weather: 'weather', forecast: 'weather', clouds: 'sky', sky: 'sky', mail: 'mail', inbox: 'mail', windows: 'ps', history: 'history', space: 'du', storage: 'du', library: 'lib', commands: 'help', apps: 'apps', 'restore points': 'backup', backups: 'backup' }[t.toLowerCase()];
      if (special) return { cmd: special };
      const p = await ref(t, x);
      if (p) { const st = await API.stat(p).catch(() => null); if (st && st.dir) return /^open/i.test(s) ? { cmd: `explorer ${q(p)}` } : { cmd: `ls ${q(p)}` }; if (st && !/^open/i.test(s) && st.size < 200000 && /\.(txt|md|csv|json|trish|html?|js|css|py|log|ini|xml|ya?ml)$/i.test(p)) return { cmd: `cat ${q(rel(p, x))}` }; return { cmd: `open ${q(p)}` }; }
      if (/^open/i.test(s)) { const r = await openThing(t); if (r) return r; }
      return { reply: `I couldn't find "${t}" in this folder.`, suggest: true };
    }
    if ((m = /^(?:read|tell|give|show|find|open)\s+(?:me\s+)?(?:a\s+|some\s+)?(?:story|stories|book)(?:\s+(?:about|on|with)\s+(.+))?$/i.exec(s))) return { cmd: 'story' + (m[1] ? ' ' + clean(m[1]) : '') };
    // files: read, write, delete, copy, move, rename
    if ((m = /^(?:read|print|cat|what does|what's written in|what is written in)\s+(?:the\s+|my\s+)?(?:file\s+)?(.+?)(?:\s+say)?$/i.exec(s))) { const p = await ref(m[1], x, 'file'); if (p) return { cmd: `cat ${q(rel(p, x))}` }; return { reply: `I can't find a file called "${clean(m[1])}" here.`, suggest: true }; }
    if ((m = /^(?:write|put|type|save|add|append)\s+(.+?)\s+(?:in|into|to|inside|onto)\s+(?:the\s+|my\s+)?(?:file\s+)?(.+)$/i.exec(s))) { const p = await ref(m[2], x, 'file'); const n = p ? rel(p, x) : clean(m[2]) + (/\.\w+$/.test(clean(m[2])) ? '' : '.txt'); return { cmd: `echo ${m[1].replace(/^["']|["']$/g, '')} ${p ? '>>' : '>'} ${q(n)}`, say: p ? `✏️ Added that to ${n}.` : `📄 Made ${n} and wrote that in it.` }; }
    if ((m = /^(?:delete|remove|trash|bin|erase|get rid of|throw away|rm|del)\s+(?:the\s+|my\s+|this\s+|that\s+)?(?:file\s+|folder\s+)?(.+)$/i.exec(s))) { const p = await ref(m[1], x); if (p) return { cmd: `rm ${q(rel(p, x))}`, say: '🗑️ It\'s in the Recycle Bin — you can still get it back.' }; return { reply: `I can't find "${clean(m[1])}" here, so I didn't delete anything.`, suggest: true }; }
    if ((m = /^(?:copy|duplicate)\s+(.+?)\s+(?:to|into|in|inside)\s+(.+)$/i.exec(s))) { const a = await ref(m[1], x), b = await ref(m[2], x, 'dir'); if (a && b) return { cmd: `cp ${q(rel(a, x))} ${q(rel(b, x))}`, say: `📋 Copied into ${baseName(b)}.` }; if (a && !b) return { reply: `There's no folder called "${clean(m[2])}". Make it first: "make a folder called ${clean(m[2])}".` }; }
    if ((m = /^(?:move|put)\s+(.+?)\s+(?:to|into|in|inside)\s+(.+)$/i.exec(s))) { const a = await ref(m[1], x), b = await ref(m[2], x, 'dir'); if (a && b) return { cmd: `mv ${q(rel(a, x))} ${q(rel(b, x))}`, say: `📦 Moved into ${baseName(b)}.` }; if (a && !b) return { reply: `There's no folder called "${clean(m[2])}" to move it into.` }; }
    if ((m = /^(?:rename|change the name of)\s+(.+?)\s+(?:to|as|into)\s+(.+)$/i.exec(s))) { const a = await ref(m[1], x); if (a) { let n = clean(m[2]); const ext = (a.match(/\.[^./]+$/) || [''])[0]; if (ext && !/\.\w+$/.test(n)) n += ext; return { cmd: `mv ${q(rel(a, x))} ${q(rel(joinPath(parentPath(a), n), x))}`, say: `✏️ Renamed to ${n}.` }; } }
    // finding
    if ((m = /^(?:find|search|look for|which files?|show)\s+(?:me\s+)?(?:files?\s+|anything\s+|everything\s+)?(?:that\s+)?(?:with|containing|contain|say|that say|saying|mentioning|mention|have|has|with the word|with the text|about)\s+(.+?)(?:\s+in\s+(?:the\s+|my\s+)?(.+))?$/i.exec(s))) { const where = m[2] ? await ref(m[2], x, 'dir') : null; return { cmd: `grep ${q(clean(m[1]))}${where ? ' ' + q(where) : ''}` }; }
    if ((m = /^(?:find|search for|search|look for|where is|where's|where are|locate)\s+(?:my\s+|the\s+)?(.+?)(?:\s+(?:files?|folders?))?$/i.exec(s))) { const t = clean(m[1]); const here = await API.search(x.cwd, t).catch(() => []); return { cmd: here.length ? `find ${q(t)}` : `find ${q(t)} ~` }; }
    // zip
    if ((m = /^(?:zip|compress|pack)\s+(?:up\s+)?(.+)$/i.exec(s))) { const p = await ref(m[1], x); if (p) return { cmd: `zip ${q(rel(p, x))}` }; }
    if ((m = /^(?:unzip|extract|unpack)\s+(.+)$/i.exec(s))) { const p = await ref(m[1], x, 'file'); if (p) return { cmd: `unzip ${q(rel(p, x))}` }; }
    // open / run / play anything
    if ((m = /^(?:open|launch|start|run|play|bring up|load|show me)\s+(?:the\s+|my\s+|up\s+)?(.+?)(?:\s+app)?$/i.exec(s))) { const r = await openThing(m[1], x); if (r) return r; return { reply: `I couldn't find "${clean(m[1])}" — not a file here, an app, or a library app.`, suggest: true }; }
    if ((m = /^(?:make|create|new)\s+(.+)$/i.exec(s))) return { reply: `Do you want a folder or a file? Say "make a folder called ${clean(m[1])}" or "make a file called ${clean(m[1])}".` };
    return null;
  }
  async function openThing(name, x) {
    const t = clean(name); if (!t) return null;
    if (/^https?:\/\//i.test(t) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t) && /\.(com|org|in|net|io|earth|gov|edu|dev|app)\b/i.test(t)) return { cmd: `open ${/^https?:/i.test(t) ? t : 'https://' + t}` };
    if (x && /^(?:files?|explorer|file explorer)$/i.test(t)) return { cmd: 'explorer' };
    if (x) { const p = await ref(t, x); if (p) { const st = await API.stat(p).catch(() => null); return st && st.dir ? { cmd: `explorer ${q(p)}` } : { cmd: `open ${q(p)}` }; } }
    if (/\.\w{2,4}$/.test(t)) return null; // looks like a file name that isn't here
    const id = appFind(t); if (id) return { cmd: `run ${Apps.list[id].name}`, say: '' };
    const a = await libFind(t); if (a) return { cmd: `lib open ${a.id}`, say: `${a.icon} Opening ${a.name}${(await TriLibrary.installed()).some(i => i.libId === a.id) ? '' : ' (installed it for you)'}.` };
    return null;
  }
  async function rainAnswer(x) {
    const w = TriWeather.get(); if (!w || !w.hourly) return;
    const hr = w.hourly; let i0 = hr.time.findIndex(t => new Date(t).getTime() >= Date.now() - 3600e3); if (i0 < 0) i0 = 0;
    const next = hr.time.slice(i0, i0 + 12).map((t, k) => ({ t, p: (hr.precipitation_probability || [])[i0 + k] || 0, code: (hr.weather_code || [])[i0 + k] || 0 }));
    const wet = next.filter(n => n.p >= 50); const storm = next.find(n => n.code >= 95);
    x.out(storm ? `⛈️ Yes — thunderstorms are possible around ${new Date(storm.t).toLocaleTimeString([], { hour: 'numeric' })}. Head indoors if you hear thunder.` : wet.length ? `🌧️ Probably — rain is likely from around ${new Date(wet[0].t).toLocaleTimeString([], { hour: 'numeric' })}. Take an umbrella.` : '☀️ Probably not in the next 12 hours.', C.say);
  }
  function suggest(raw, x) {
    const w = raw.trim().split(/\s+/)[0].toLowerCase(); const names = Object.keys(TriShell.commands);
    const close = names.map(n => [n, lev(n, w)]).filter(([, d]) => d <= 2).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([n]) => n);
    if (close.length) x.out(`💡 Did you mean: ${close.join(', ')}?`, C.warn);
    x.out('💡 You can also just say things like: "show my files", "make a folder called storms", "open hail dodge", "what\'s the weather". Type help for everything.', C.dim);
  }
  const looksClassic = line => /\s\|\s|\s>>?\s|>>?\S/.test(' ' + line) || /^\S+\s+-\w/.test(line);
  const YES = /^(y|yes|yeah|yep|yup|sure|ok|okay|do it|go ahead|confirm|please do|send it)$/i, NO = /^(n|no|nope|cancel|stop|don't|dont|never ?mind)$/i;

  TriShell.exec = async function (line, x) {
    line = String(line || '').trim(); if (!line) return;
    if (x.pending) { const p = x.pending; x.pending = null; if (YES.test(line)) return run(p.cmd, x, p); if (NO.test(line)) return x.out('OK, cancelled.', C.dim); }
    if (line.includes('&&')) { for (const part of line.split('&&')) await TriShell.exec(part, x); return; }
    const first = line.split(/\s+/)[0].toLowerCase(); const known = !!TriShell.commands[first];
    let r = null;
    if (!looksClassic(line)) { try { r = await understand(line, x); } catch (e) { r = null; } }
    if (r && r.reply) { x.out(r.reply, C.say); if (r.suggest) suggest(line, x); return; }
    if (r && r.cmd) {
      const same = r.cmd.trim().toLowerCase() === line.toLowerCase();
      if (r.confirm && x.guard) { const g = x.guard(r.cmd); if (g) { x.out('🛡️ ' + g, C.warn); return; } }
      if (r.confirm && !x.noConfirm) { x.pending = r; x.out(`🤔 ${r.confirm}  (yes / no)`, C.warn); if (!same) x.out(`   → ${r.cmd}`, C.dim); return; }
      return run(r.cmd, x, r, same);
    }
    if (known) return run(line, x, {}, true);
    x.out(`I didn't understand "${line}".`, C.err); suggest(line, x);
  };
  async function run(cmd, x, r = {}, same) {
    if (x.guard) { const g = x.guard(cmd); if (g) { x.out('🛡️ ' + g, C.warn); return; } }
    if (!same && cmd !== 'clear') x.out(`→ ${cmd}`, C.dim);
    if (r.pre) x.out(r.pre, C.say);
    try { await exec0(cmd, x); }
    catch (e) {
      let msg = e.message;
      if (/No such folder/i.test(msg)) msg = `I can't find that folder here. Say "show files" to see what's here.`;
      else if (/ENOENT|not found|no such file/i.test(msg)) msg = `I can't find that file here. Say "show files" to see what's here.`;
      else if (/already exists/i.test(msg)) msg = 'Something with that name is already here — try another name.';
      x.out(msg, C.err); return;
    }
    if (x.onRan) try { x.onRan(cmd); } catch {}
    if (r.say) x.out(r.say, C.say);
    if (r.after) await r.after(x);
  }
  TriShell.understand = understand;
})();
