// TrimangeesOS Max 1.6 — TermiGuide: learn TriShell with 116 ready-made commands, a safe playground and missions
(function () {
  const { $$, h, esc, joinPath, baseName, Settings, Bus, Notify, WM, Apps } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const PG = () => `/Users/${me()}/TermiGuide Playground`;

  // [command, what it does, category, level 1-3, real?]  real = does something outside the playground (copy it to TriTerminal)
  const CMDS = [
    // Just say it — TriShell understands plain English
    ['show my files', 'Lists what is in the folder you are in.', 'Just say it', 1], ['show my pictures', 'Lists your Pictures folder — works with documents, music, downloads…', 'Just say it', 1],
    ['where am I?', 'Tells you which folder you are in.', 'Just say it', 1], ['go to documents', 'Moves into a folder. "go back" goes up, "go home" goes home.', 'Just say it', 1],
    ['make a folder called storms', 'Creates a new folder.', 'Just say it', 1], ['create a note called ideas saying look at the sky', 'Makes a text file with words already in it.', 'Just say it', 1],
    ['write cumulus in clouds', 'Adds a line to a file (and makes the file if needed).', 'Just say it', 1], ['read the clouds file', 'Shows what is in a file — you don\'t need the exact name or capitals.', 'Just say it', 1],
    ['rename clouds to sky', 'Renames a file. The .txt ending is kept for you.', 'Just say it', 1], ['copy sky into storms', 'Copies a file into a folder.', 'Just say it', 1],
    ['move sky to storms', 'Moves a file into a folder.', 'Just say it', 1], ['delete the notes file', 'Moves it to the Recycle Bin (you can get it back).', 'Just say it', 1],
    ['find files with cirrus', 'Finds files that have that word inside them.', 'Just say it', 1], ['where is my monsoon file', 'Finds a file by its name.', 'Just say it', 1],
    ['open hail dodge', 'Opens any app — and installs library apps for you if needed.', 'Just say it', 1], ['install all the games', 'Installs a whole library category (asks first).', 'Just say it', 1],
    ['what\'s the weather', 'Today\'s weather and the forecast.', 'Just say it', 1], ['is it going to rain?', 'Answers yes or no from the forecast.', 'Just say it', 1],
    ['which clouds will I see?', 'Clouds to look for in the next hours.', 'Just say it', 1], ['send Tarun a mail saying look at the sky', 'Writes a TriMail — it asks you "yes / no" before sending.', 'Just say it', 1, true],
    ['turn on dark mode', 'Switches the theme. "turn on night light" and "focus on" work too.', 'Just say it', 1], ['how much space is left?', 'Shows free space on the pendrive.', 'Just say it', 1],
    ['what is 12 x 7', 'Does maths.', 'Just say it', 1], ['remind me to water the plants', 'Shows a reminder notification.', 'Just say it', 1],
    ['close the calculator', 'Closes an open window by its name.', 'Just say it', 1, true], ['make a backup', 'Makes a restore point (asks nothing — it\'s safe).', 'Just say it', 1, true],
    // Basics
    ['help', 'Lists every TriShell command, grouped by what it does.', 'Basics', 1], ['help ls', 'Explains one command in detail — swap ls for any command.', 'Basics', 1],
    ['pwd', 'Prints the folder you are in right now ("print working directory").', 'Basics', 1], ['whoami', 'Shows which account is signed in.', 'Basics', 1],
    ['date', 'Shows today\'s date and the time.', 'Basics', 1], ['clear', 'Clears the screen. Ctrl+L does the same.', 'Basics', 1],
    ['history', 'Lists the commands you typed before. Press ↑ to bring them back.', 'Basics', 1], ['sysinfo', 'Shows the TrimangeesOS logo with system details.', 'Basics', 1],
    ['calc 12 * (3 + 4)', 'A calculator. Use + − * / ^ and brackets.', 'Basics', 1], ['echo Hello TrimangeesOS', 'Prints whatever you type after echo.', 'Basics', 1],
    // Moving around
    ['ls', 'Lists the files and folders here. Folders end with /. Click a name to open it.', 'Moving around', 1], ['ls -l', 'The long list: size and date for every item.', 'Moving around', 1],
    ['ls -a', 'Also shows hidden items (names starting with a dot).', 'Moving around', 2], ['cd storms', 'Goes into the folder called storms.', 'Moving around', 1],
    ['cd ..', 'Goes up one folder.', 'Moving around', 1], ['cd ~', 'Goes to your home folder (/Users/your name). ~ always means home.', 'Moving around', 1],
    ['tree', 'Draws the folders below you as a tree.', 'Moving around', 1], ['explorer', 'Opens this folder in the Files app.', 'Moving around', 1],
    // Files & folders
    ['mkdir storms', 'Makes a new folder called storms.', 'Files & folders', 1], ['mkdir "storm photos"', 'Use quotes when a name has a space in it.', 'Files & folders', 1],
    ['touch notes.txt', 'Makes a new empty file.', 'Files & folders', 1], ['echo Cumulus > clouds.txt', 'Saves text into a file. > replaces what was in the file.', 'Files & folders', 1],
    ['echo Cirrus >> clouds.txt', '>> adds to the end of the file instead of replacing it.', 'Files & folders', 2], ['cat clouds.txt', 'Shows what is inside a text file.', 'Files & folders', 1],
    ['head -n 3 clouds.txt', 'Shows only the first 3 lines of a file.', 'Files & folders', 2], ['cp clouds.txt storms', 'Copies a file into a folder.', 'Files & folders', 1],
    ['mv clouds.txt sky.txt', 'Renames a file (mv = move).', 'Files & folders', 1], ['mv sky.txt storms', 'Moves a file into a folder.', 'Files & folders', 1],
    ['rm notes.txt', 'Moves a file to the Recycle Bin — you can still get it back.', 'Files & folders', 1], ['touch storms/log.txt', 'Makes a file inside another folder using a path.', 'Files & folders', 2],
    ['edit clouds.txt', 'Opens a file in TriPad to edit it.', 'Files & folders', 1], ['code page.html', 'Opens TriCode with that file.', 'Files & folders', 2],
    ['open clouds.txt', 'Opens a file with the right app — like double-clicking it.', 'Files & folders', 1], ['du', 'Shows how much space is free on the pendrive and what uses it.', 'Files & folders', 1],
    // Finding things
    ['find cloud', 'Finds files and folders whose name contains "cloud".', 'Finding things', 1], ['find .txt ~', 'Finds every .txt file in your whole home folder.', 'Finding things', 2],
    ['grep Cumulus', 'Finds files that have the word Cumulus inside them.', 'Finding things', 2], ['grep storm ~/Documents', 'Searches inside the files of one folder.', 'Finding things', 2],
    ['ls | grep txt', 'The | (pipe) sends the output to grep, which keeps only lines with "txt".', 'Finding things', 2], ['ls -l | head 5', 'Keeps only the first 5 lines of the output.', 'Finding things', 2],
    ['apps | count', 'Counts the lines of output — here, how many apps you have.', 'Finding things', 2], ['lib | grep Lightning', 'Lists only the lightning apps in the library.', 'Finding things', 2],
    // Apps
    ['apps', 'Lists every app on TrimangeesOS Max.', 'Apps', 1], ['apps weather', 'Lists apps whose name contains "weather".', 'Apps', 1],
    ['run Calculator', 'Opens an app by its name.', 'Apps', 1], ['run Sky Now', 'Opens a library app (install it first).', 'Apps', 1],
    ['open weather', 'open works with app names too.', 'Apps', 1], ['ps', 'Lists the windows that are open, with numbers.', 'Apps', 1],
    ['kill 2', 'Closes window number 2 from the ps list.', 'Apps', 2, true], ['kill all', 'Closes every window except the terminal.', 'Apps', 2, true],
    ['open https://zoom.earth', 'Opens a website in Trimangees Browser.', 'Apps', 1], ['store', 'Opens TrimangeesStore.', 'Apps', 1],
    ['store installed', 'Opens TrimangeesStore on the Installed tab.', 'Apps', 1], ['explorer ~/Pictures', 'Opens your Pictures folder in Files.', 'Apps', 1],
    // Library
    ['lib', 'Lists all 100 library apps. ✓ means installed.', 'Library', 1], ['lib cats', 'Shows the library categories and how many apps each has.', 'Library', 1],
    ['lib search cloud', 'Finds library apps about clouds.', 'Library', 1], ['lib install haildodge', 'Installs one library app by its id.', 'Library', 1],
    ['lib install cat Games', 'Installs every app in a category.', 'Library', 2], ['lib open lightningsim', 'Opens a library app (installs it first if needed).', 'Library', 1],
    ['lib remove haildodge', 'Uninstalls a library app.', 'Library', 1], ['install clouddiary', 'install also works with library ids.', 'Library', 1],
    ['install page.html "My Page"', 'Turns your own .html file into an app in Start.', 'Library', 3], ['uninstall "My Page"', 'Removes an app you installed.', 'Library', 2],
    // Weather & sky
    ['weather', 'Today\'s weather and a 5-day forecast.', 'Weather & sky', 1], ['sky', 'Which clouds to look for in the next hours, and why.', 'Weather & sky', 1],
    ['clouds', 'Same as sky.', 'Weather & sky', 1], ['weather > weather.txt', 'Saves the forecast into a file.', 'Weather & sky', 2],
    ['sky | grep Likely', 'Shows only the clouds that are likely.', 'Weather & sky', 2], ['notify "Look up!" Cumulus forming', 'Shows a real notification. The first word in quotes is the title.', 'Weather & sky', 1],
    // People
    ['mail', 'Shows your TriMail inbox. ● means unread.', 'People', 1], ['mail send Tarun "Hello" -- Look at the sky!', 'Sends a TriMail: who, then the subject, then -- and the message.', 'People', 2, true],
    ['mail send Tarun,Arjun "Storm" -- Thunder in 10 min', 'Separate several people with commas.', 'People', 2, true], ['users', 'Lists the three accounts.', 'People', 1],
    ['say Hello Adithya', 'Reads the text aloud.', 'People', 1], ['notify Reminder "Water the plants"', 'A quick reminder notification.', 'People', 1],
    // System & settings
    ['theme dark', 'Switches to dark mode.', 'System', 1], ['theme light', 'Switches to light mode.', 'System', 1], ['theme', 'Flips between dark and light.', 'System', 1],
    ['night on', 'Turns on night light (warmer colours).', 'System', 1], ['night off', 'Turns night light off.', 'System', 1], ['focus on', 'Turns on Focus — notifications stay quiet.', 'System', 1],
    ['wallpaper default', 'Puts the alpenglow wallpaper back.', 'System', 1], ['wallpaper ~/Pictures/peak.png', 'Uses one of your pictures as the wallpaper.', 'System', 2],
    ['settings', 'Opens Settings.', 'System', 1], ['settings access', 'Opens one page of Settings (here: Accessibility).', 'System', 1],
    ['settings get theme', 'Reads a setting\'s value.', 'System', 2], ['settings set uiScale 120', 'Changes a setting directly — here, makes everything 120% big.', 'System', 3, true],
    ['volume 50', 'Sets the sound volume (in the VirtualBox version).', 'System', 1, true], ['lock', 'Locks the screen — you need your PIN to get back.', 'System', 1, true],
    // Safety & power
    ['backup', 'Lists your restore points.', 'Safety & power', 1], ['backup now', 'Makes a restore point of your files right now.', 'Safety & power', 1, true],
    ['update', 'Shows your version and any .triupdate files on the pendrive.', 'Safety & power', 1], ['update install', 'Installs the newest .triupdate found (restarts the OS).', 'Safety & power', 2, true],
    ['restart', 'Restarts TrimangeesOS Max.', 'Safety & power', 1, true], ['shutdown eject', 'Shuts down and ejects the pendrive safely.', 'Safety & power', 1, true],
    // Handy
    ['clip Hello there', 'Copies text to the clipboard.', 'Handy', 1], ['clip', 'Opens clipboard history (same as Ctrl+Shift+V).', 'Handy', 1],
    ['calc 9.8 * 3', 'Decimal numbers work too.', 'Handy', 1], ['date > today.txt', 'Saves the date into a file.', 'Handy', 2],
    ['sleep 2', 'Waits 2 seconds — handy inside scripts.', 'Handy', 2], ['history | grep lib', 'Finds the lib commands you typed before.', 'Handy', 2],
    ['js Settings.get("theme")', 'Runs JavaScript inside the OS. For experts!', 'Handy', 3, true], ['sh dir', 'Runs a command in the computer\'s own shell (cmd on Windows, bash in the VM).', 'Handy', 3, true],
    // Combining
    ['mkdir trip && cd trip', '&& runs the second command after the first one.', 'Combining', 2], ['echo a > a.txt && cat a.txt', 'Make a file and show it, in one line.', 'Combining', 2],
    ['ls > list.txt', 'Saves the file list into list.txt.', 'Combining', 2], ['ls >> list.txt', 'Adds the list to the end of list.txt.', 'Combining', 2],
    ['zip storms', 'Packs the storms folder into storms.zip.', 'Combining', 2], ['unzip storms.zip', 'Unpacks a ZIP file into a new folder.', 'Combining', 2],
    ['du > space.txt', 'Saves the space report into a file.', 'Combining', 2], ['cd ~ && ls', 'Go home and list it straight away.', 'Combining', 1],
    // Scripts
    ['echo weather > morning.trish', 'Starts a script: a .trish file holds one command per line.', 'Scripts', 2], ['echo sky >> morning.trish', 'Adds a second command to the script.', 'Scripts', 2],
    ['source morning.trish', 'Runs every line of the script, one after another.', 'Scripts', 2], ['run morning.trish', 'run also runs .trish scripts.', 'Scripts', 2],
    ['echo "# my script" > hi.trish', 'Lines starting with # are comments — notes that are not run.', 'Scripts', 3], ['cat morning.trish', 'Look at what is inside a script.', 'Scripts', 1],
    // Fun
    ['say I am TrimangeesOS Max', 'Make the computer talk.', 'Fun', 1], ['lib open haildodge', 'Play Hail Dodge.', 'Fun', 1], ['lib open lightningsim', 'Make lightning.', 'Fun', 1],
    ['calc 2 ^ 10', '2 to the power of 10.', 'Fun', 1], ['notify ⚡ "Lightning is cool"', 'Emoji work in notifications.', 'Fun', 1], ['echo ☁️☁️☁️ > sky.txt && cat sky.txt', 'Emoji in files too.', 'Fun', 1]
  ];
  // Missions: [title, task, hint, check(state) -> true when done]
  const MISSIONS = [
    ['Where am I?', 'Find out which folder you are in.', 'Ask "where am I?"  —  or type pwd', s => s.ran.some(c => /^pwd\b/.test(c))],
    ['Look around', 'See what is in the playground.', 'Say "show my files"  —  or type ls', s => s.ran.some(c => /^(ls|dir)\b/.test(c))],
    ['Make a folder', 'Create a folder called storms.', 'Say "make a folder called storms"  —  or type mkdir storms', async s => (await s.stat('storms'))?.dir],
    ['Go inside', 'Move into the storms folder.', 'Say "go to storms"  —  or type cd storms', s => /\/storms$/i.test(s.cwd)],
    ['Write a file', 'Make a file called clouds.txt with the word Cumulus in it.', 'Say "create a note called clouds saying Cumulus"  —  or type echo Cumulus > clouds.txt', async s => /cumulus/i.test(await s.read('storms/clouds.txt'))],
    ['Add a line', 'Add Cirrus to clouds.txt without losing Cumulus.', 'Say "write Cirrus in clouds"  —  or type echo Cirrus >> clouds.txt', async s => { const t = await s.read('storms/clouds.txt'); return /cumulus/i.test(t) && /cirrus/i.test(t); }],
    ['Read it', 'Show what is inside clouds.txt.', 'Say "read the clouds file"  —  or type cat clouds.txt', s => s.ran.some(c => /^(cat|type|open|edit)\b.*clouds/i.test(c))],
    ['Go back up', 'Go back to the playground folder.', 'Say "go back"  —  or type cd ..', s => s.cwd.toLowerCase() === PG().toLowerCase()],
    ['Copy it', 'Make a folder called backup and copy clouds.txt into it.', 'Say "make a folder called backup", then "copy storms/clouds into backup"', async s => !!(await s.stat('backup/clouds.txt')) && !!(await s.stat('storms/clouds.txt'))],
    ['Rename', 'Rename backup/clouds.txt to sky.txt.', 'Say "go to backup" then "rename clouds to sky"  —  or type mv backup/clouds.txt backup/sky.txt', async s => !!(await s.stat('backup/sky.txt'))],
    ['Search inside', 'Find which files contain the word Cirrus.', 'Say "find files with cirrus"  —  or type grep cirrus', s => s.ran.some(c => /^(grep|search)\s+"?cirrus/i.test(c))],
    ['Use a pipe', 'Show a list but keep only the lines with "txt" — use | grep.', 'Type: ls -l storms | grep txt   (pipes are a typed-command trick)', s => s.ran.some(c => /\|\s*(grep|head|count)/.test(c))],
    ['Two in one', 'Make a folder called lab and go into it (try && to do both in one line).', 'Type: mkdir lab && cd lab   —  or say "make a folder called lab" then "go to lab"', async s => /\/lab$/i.test(s.cwd) && (await s.stat('lab'))?.dir],
    ['Save an answer', 'Save the answer to 6 × 7 into a file called answer.txt.', 'Type: calc 6 * 7 > answer.txt', async s => /42/.test(await s.read('lab/answer.txt')) || /42/.test(await s.read('answer.txt'))],
    ['Write a script', 'Make hello.trish with two commands in it, then run it.', 'echo say hello > hello.trish  →  echo date >> hello.trish  →  source hello.trish', s => s.ran.some(c => /^(source|run)\s+.*\.trish/i.test(c))],
    ['Clean up', 'Delete backup/sky.txt (it goes to the Recycle Bin).', 'Say "go back", then "delete backup/sky"  —  or type rm backup/sky.txt', async s => !(await s.stat('backup/sky.txt')) && (await s.stat('backup'))?.dir]
  ];
  const SAFE = new Set('help ? pwd whoami date time clear cls history sysinfo neofetch about calc echo write ls dir cd tree explorer files mkdir md touch new cat type head cp copy mv move rm del edit notepad code open start du disk df find grep search apps run launch ps store lib library install uninstall weather sky clouds notify mail users say speak theme night focus wallpaper settings backup update clip sleep wait source zip unzip'.split(' '));
  const WRITERS = new Set('mkdir md touch new rm del cp copy mv move zip unzip'.split(' '));
  function guard(line, cwd) {
    for (const part of line.split('&&')) {
      const p = part.trim(); if (!p) continue; const words = TriShell.split(p); const name = (words[0] || '').toLowerCase();
      if (!TriShell.commands[name]) continue;
      if (!SAFE.has(name)) return `"${name}" does real things, so it's off in the playground. Copy it and try it in TriTerminal.`;
      if (name === 'mail' && words[1] === 'send') return 'Sending mail is off in the playground — try it in TriTerminal.';
      if (name === 'settings' && words[1] === 'set') return 'Changing settings directly is off in the playground — try it in TriTerminal.';
      if ((name === 'backup' && words[1]) || (name === 'update' && words[1])) return 'That one is off in the playground — try it in TriTerminal.';
      const m = /\s(>>?)\s*("[^"]+"|\S+)\s*$/.exec(' ' + p); const targets = m ? [m[2].replace(/"/g, '')] : [];
      if (WRITERS.has(name)) targets.push(...words.slice(1).filter(w => !w.startsWith('-')));
      for (const t of targets) { const full = TriShell.resolvePath(t, cwd); if (!full.startsWith(PG())) return `In the playground you can only change things inside "TermiGuide Playground". (${t} is outside it.)`; }
    }
    return null;
  }
  async function resetPlayground() {
    if (await API.exists(PG())) await API.trash(PG(), me()).catch(() => {});
    await API.mkdir(PG()); await API.mkdir(PG() + '/notes');
    await API.write(PG() + '/welcome.txt', 'Welcome to the TermiGuide playground!\nEverything here is just for practice.\nTry: ls, cat welcome.txt, mkdir test\n');
    await API.write(PG() + '/notes/monsoon.txt', 'The southwest monsoon reaches Kerala around 1 June.\nCumulonimbus clouds bring thunder and lightning.\n');
    await API.write(PG() + '/page.html', '<!DOCTYPE html>\n<title>My Page</title>\n<h1>Hello from my page!</h1>\n');
  }

  Apps.register('termiguide', {
    name: 'TermiGuide', keywords: 'terminal guide learn commands help trishell tutorial playground', width: 1180, height: 760,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="tgd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#36c98e"/><stop offset="1" stop-color="#2f5de1"/></linearGradient></defs><rect x="4" y="6" width="40" height="36" rx="7" fill="#0c0f17"/><rect x="4" y="6" width="40" height="8" rx="4" fill="url(#tgd)"/><path d="M11 22l6 5-6 5" fill="none" stroke="#5cf2a8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="20" y="30" width="12" height="3" rx="1.5" fill="#fff"/><circle cx="37" cy="33" r="7" fill="#ffd23d"/><path d="M37 29.5v4M37 36h.01" stroke="#0c0f17" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    launch(win, args) {
      let tab = args.tab || 'commands', cat = 'All', q = '', favOnly = false;
      const favs = new Set(Settings.get('tgFavs') || []); let done = new Set(Settings.get('tgMissions') || []);
      const tabs = h('div', { class: 'st-tabs' }); const main = h('div', { class: 'tg-main' }); win.body.append(tabs, main);
      // ---- playground terminal (built once, kept alive between tabs)
      const pgOut = h('div', { class: 'tsh', style: { background: '#0c0f17', borderRadius: '10px' } }); const promptEl = h('span', { class: 'tsh-p' }); const inp = h('input', { class: 'tsh-in', spellcheck: false, autocomplete: 'off', placeholder: 'type a command…' });
      const pline = h('div', { class: 'tsh-line' }, promptEl, inp); pgOut.append(pline);
      const hist = []; let hi = 0, ready = false;
      let ran = [];
      const x = { cwd: PG(), hist, win, guard: c => guard(c, x.cwd), onRan: c => ran.push(c),
        out(t, color, path) { const s = h('div', { class: 'tsh-o', text: String(t) }); if (color) s.style.color = color; if (path) { s.classList.add('tsh-link'); s.onclick = async () => { const st = await API.stat(path).catch(() => null); if (st) Tri.openFile(path, st.dir); }; } pgOut.insertBefore(s, pline); pgOut.scrollTop = pgOut.scrollHeight; },
        cols(items, w) { const width = w || Math.min(28, Math.max(...items.map(i => i[0].length)) + 2); const row = h('div', { class: 'tsh-o tsh-cols', style: { gridTemplateColumns: `repeat(auto-fill, minmax(${width}ch, 1fr))` } }); for (const [t, c] of items) { const s = h('span', { text: t }); if (c) s.style.color = c; row.append(s); } pgOut.insertBefore(row, pline); pgOut.scrollTop = pgOut.scrollHeight; },
        clear() { while (pgOut.firstChild !== pline) pgOut.firstChild.remove(); }, changed() { Bus.emit('fs:changed'); }
      };
      const setPrompt = () => promptEl.innerHTML = `<span style="color:#ffd23d">practice</span> <span style="color:#6ab8ff">${esc(x.cwd.startsWith(PG()) ? 'playground' + x.cwd.slice(PG().length) : x.cwd.replace(`/Users/${me()}`, '~'))}</span> <span style="color:#5cf2a8">❯</span>`;
      async function prep() { if (ready) return; if (!(await API.exists(PG()))) await resetPlayground(); ready = true; x.out('This is a safe practice terminal — it can only change files inside "TermiGuide Playground".', '#ffb36b'); x.out('Type in plain English ("show my files", "make a folder called storms") or use commands. The folder on the right updates as you go.', '#7d869e'); setPrompt(); }
      async function run(c) {
        await prep(); x.out(promptEl.textContent + ' ' + c, '#fff'); if (!c.trim()) return;
        hist.push(c); hi = hist.length;
        inp.disabled = true; try { await TriShell.exec(c, x); } catch (e) { x.out(e.message, '#ff8a8a'); x.out('💡 ' + tip(e.message, c), '#ffd27a'); }
        inp.disabled = false; setPrompt(); inp.focus(); await checkMission(); drawFolder();
      }
      const tip = (msg, c) => /Unknown command/.test(msg) ? 'Check the spelling. Type help to see every command.' : /No such folder|not found|ENOENT|No such/i.test(msg) ? 'That name does not exist here. Type ls to see what is in this folder (names are case-sensitive in the VM).' : /already exists/.test(msg) ? 'Something with that name is already there — pick another name.' : 'Type help ' + c.split(' ')[0] + ' to see how this command is used.';
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const c = inp.value; inp.value = ''; run(c); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) inp.value = hist[--hi]; } else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length - 1) inp.value = hist[++hi]; else { hi = hist.length; inp.value = ''; } } else if (e.ctrlKey && e.key === 'l') { e.preventDefault(); x.clear(); } });
      pgOut.addEventListener('mouseup', () => { if (!getSelection().toString()) inp.focus(); });
      // ---- missions
      const misBox = h('div', { class: 'tg-mis' });
      // read the playground case-insensitively (Windows ignores capitals, the VM doesn't)
      async function find(p) { const parts = p.split('/').filter(Boolean); let cur = PG(); for (const part of parts) { const l = await API.list(cur).catch(() => []); const hit = l.find(f => f.name.toLowerCase() === part.toLowerCase()); if (!hit) return null; cur = joinPath(cur, hit.name); } return cur; }
      const state = () => ({ ran, cwd: x.cwd, stat: async p => { const f = await find(p); return f ? API.stat(f).catch(() => null) : null; }, read: async p => { const f = await find(p); return f ? API.readText(f).catch(() => '') : ''; } });
      const current = () => MISSIONS.findIndex((m, i) => !done.has(i));
      let checking = false, again = false;
      async function checkMission() {
        if (checking) { again = true; return; } checking = true;
        try {
          for (let guardN = 0; guardN < 3; guardN++) {
            const i = current(); if (i < 0) break; let ok = false; try { ok = await MISSIONS[i][3](state()); } catch {}
            if (!ok) break;
            done.add(i); ran = []; Settings.set('tgMissions', [...done]); x.out(`🎉 Mission ${i + 1} complete: ${MISSIONS[i][0]}`, '#5cf2a8');
            if (current() < 0) { x.out('🏆 You finished every mission. You are a TriShell pro!', '#ffd23d'); Notify.push({ app: 'TermiGuide', icon: Apps.icon('termiguide'), title: '🏆 All missions complete!', body: 'You can now use TriTerminal like a pro.' }); }
            drawMissions();
          }
        } finally { checking = false; }
        if (again) { again = false; return checkMission(); }
      }
      const poll = setInterval(() => { if (!win.el.isConnected) return clearInterval(poll); if (tab === 'playground') { checkMission(); drawFolder(); } }, 2000);
      // live view of the folder you're in
      const folderBox = h('div', { class: 'tg-folder' });
      let lastFolder = '';
      async function drawFolder() {
        const l = (await API.list(x.cwd).catch(() => [])).filter(f => !f.name.startsWith('.')).sort((a, b) => (b.dir - a.dir) || a.name.localeCompare(b.name));
        const sig = x.cwd + '|' + l.map(f => f.name + f.size).join(','); if (sig === lastFolder) return; lastFolder = sig;
        const shown = x.cwd.startsWith(PG()) ? 'playground' + x.cwd.slice(PG().length) : x.cwd.replace(`/Users/${me()}`, 'Home');
        folderBox.innerHTML = '';
        folderBox.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' } }, h('b', { text: '📂 ' + shown, style: { flex: 1, wordBreak: 'break-all' } }), x.cwd !== PG() ? h('button', { class: 'tbb', text: '⬆', title: 'Go up', onclick: () => run('go back') }) : null));
        if (!l.length) folderBox.append(h('div', { class: 'muted small', text: '(empty folder)' }));
        for (const f of l) folderBox.append(h('div', { class: 'tg-fi', title: f.dir ? 'Click to go inside' : 'Click to put its name in the command line', onclick: () => { if (f.dir) run('cd "' + f.name + '"'); else { inp.value = (inp.value ? inp.value.replace(/\s*$/, ' ') : 'read ') + f.name; inp.focus(); } } },
          h('span', { text: f.dir ? '📁' : /\.trish$/i.test(f.name) ? '⚙️' : /\.html?$/i.test(f.name) ? '🌐' : '📄' }), h('span', { text: f.name, style: { flex: 1 } }), h('span', { class: 'muted small', text: f.dir ? '' : Tri.fmtSize(f.size) })));
      }
      function drawMissions() {
        misBox.innerHTML = ''; const i = current();
        misBox.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, h('b', { text: 'Missions', style: { fontSize: '16px', flex: 1 } }), h('span', { class: 'muted small', text: `${done.size}/${MISSIONS.length}` })),
          h('div', { class: 'k-bar tg-bar' }, h('i', { style: { width: (done.size / MISSIONS.length * 100) + '%' } })));
        if (i >= 0) { const [t, task, hint] = MISSIONS[i]; const hintEl = h('div', { class: 'tg-hint', text: hint, style: { display: 'none' } });
          misBox.append(h('div', { class: 'tg-now' }, h('div', { class: 'muted small', text: `Mission ${i + 1}` }), h('b', { text: t, style: { fontSize: '17px' } }), h('div', { text: task, style: { margin: '6px 0 10px', lineHeight: 1.5 } }), hintEl,
            h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn', text: '💡 Hint', onclick: () => hintEl.style.display = 'block' }), h('button', { class: 'btn', text: 'Skip', onclick: () => { done.add(i); ran = []; Settings.set('tgMissions', [...done]); drawMissions(); } })))); }
        else misBox.append(h('div', { class: 'tg-now', html: '<b style="font-size:17px">🏆 All done!</b><div class="muted" style="margin-top:6px">Try the commands list, or open the real TriTerminal.</div>' }));
        const list = h('div', { class: 'tg-mlist' }); MISSIONS.forEach((m, k) => list.append(h('div', { class: 'tg-mi' + (done.has(k) ? ' done' : k === i ? ' on' : ''), html: `<span>${done.has(k) ? '✓' : k + 1}</span>${esc(m[0])}` }))); misBox.append(list);
        misBox.append(h('div', { style: { display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' } },
          h('button', { class: 'btn', text: 'Reset playground', onclick: async () => { if (!(await Tri.confirmBox('Reset the playground?', 'Its files go to the Recycle Bin and fresh practice files are made. Your mission progress is kept.', win.body, 'Reset'))) return; await resetPlayground(); x.cwd = PG(); setPrompt(); x.out('Playground reset.', '#7d869e'); lastFolder = ''; drawFolder(); } }),
          h('button', { class: 'btn', text: 'Restart missions', onclick: () => { done = new Set(); ran = []; Settings.set('tgMissions', []); drawMissions(); } }),
          h('button', { class: 'btn', text: 'Open real TriTerminal', onclick: () => Apps.open('terminal') })));
      }
      // ---- tabs
      const T = [['commands', `Commands (${CMDS.length})`], ['playground', 'Playground & missions'], ['cheats', 'Cheat sheet']];
      function drawTabs() { tabs.innerHTML = ''; tabs.append(h('div', { class: 'st-logo', html: Apps.icon('termiguide') + '<b>Termi<span>Guide</span></b>' })); for (const [k, t] of T) tabs.append(h('button', { class: 'st-tab' + (tab === k ? ' on' : ''), text: t, onclick: () => { tab = k; draw(); } })); }
      function tryIt(c) { tab = 'playground'; draw(); setTimeout(() => { inp.value = c; inp.focus(); }, 50); }
      function copy(c, btn) { navigator.clipboard.writeText(c).then(() => { const o = btn.innerHTML; btn.textContent = '✓ Copied'; setTimeout(() => btn.innerHTML = o, 1200); }); }
      function draw() {
        drawTabs(); main.innerHTML = '';
        if (tab === 'commands') {
          const cats = [...new Set(CMDS.map(c => c[2]))];
          const search = h('input', { class: 'input', placeholder: 'Search commands or what they do…', value: q, style: { width: '280px' }, oninput: Tri.debounce(e => { q = e.target.value.toLowerCase(); list(); }, 150) });
          const chips = h('div', { class: 'tg-chips' }, ['All', ...cats].map(c => h('button', { class: 'ml-chip' + (cat === c ? ' on' : ''), text: c, onclick: () => { cat = c; draw(); } })), h('button', { class: 'ml-chip' + (favOnly ? ' on' : ''), text: '★ Favourites', onclick: () => { favOnly = !favOnly; draw(); } }));
          const grid = h('div', { class: 'tg-grid' });
          main.append(h('div', { class: 'tg-head' }, h('div', {}, h('h2', { text: 'TriShell commands', style: { margin: 0 } }), h('div', { class: 'muted small', text: 'Copy one into TriTerminal, or press Try to practise it safely in the playground.' })), search), chips, grid);
          function list() {
            grid.innerHTML = ''; const lvl = ['', 'Beginner', 'Getting good', 'Expert'];
            const l = CMDS.filter(c => (cat === 'All' || c[2] === cat) && (!favOnly || favs.has(c[0])) && (!q || (c[0] + ' ' + c[1]).toLowerCase().includes(q)));
            if (!l.length) grid.append(h('div', { class: 'muted', text: 'No commands match.' }));
            for (const [c, what, cg, level, real] of l) {
              const cp = h('button', { class: 'tbb', html: I.U.copy + 'Copy', onclick: e => copy(c, e.currentTarget) });
              grid.append(h('div', { class: 'card tg-card' },
                h('div', { class: 'tg-cmd' }, h('code', { text: c }), cp),
                h('div', { class: 'tg-what', text: what }),
                h('div', { class: 'tg-foot' }, h('span', { class: 'tg-lv l' + level, text: lvl[level] }), h('span', { class: 'muted small', text: cg }), h('div', { style: { flex: 1 } }),
                  h('button', { class: 'tbb', title: favs.has(c) ? 'Remove from favourites' : 'Add to favourites', html: favs.has(c) ? '★' : '☆', onclick: e => { favs.has(c) ? favs.delete(c) : favs.add(c); Settings.set('tgFavs', [...favs]); e.currentTarget.innerHTML = favs.has(c) ? '★' : '☆'; } }),
                  real ? h('button', { class: 'tbb', title: 'This does real things — runs in TriTerminal', html: I.A.terminal().replace('<svg', '<svg width="16" height="16"') + 'Terminal', onclick: () => Apps.open('terminal', { type: c }) }) : h('button', { class: 'btn primary tg-try', text: '▶ Try', onclick: () => tryIt(c) }))));
            }
          }
          list();
        } else if (tab === 'playground') {
          main.append(h('div', { class: 'tg-play' }, h('div', { class: 'tg-term' }, pgOut), h('div', { class: 'tg-side' }, folderBox, misBox))); drawMissions(); lastFolder = ''; prep().then(() => { drawFolder(); inp.focus(); });
        } else {
          const S = [['Moving around', [['ls', 'list'], ['cd name', 'go into'], ['cd ..', 'go up'], ['cd ~', 'go home'], ['pwd', 'where am I'], ['tree', 'folder tree']]], ['Files', [['mkdir name', 'new folder'], ['touch f.txt', 'new file'], ['cat f.txt', 'show file'], ['cp f dir', 'copy'], ['mv a b', 'rename / move'], ['rm f', 'to Recycle Bin']]],
            ['Text tricks', [['echo hi > f', 'save (replace)'], ['echo hi >> f', 'save (add)'], ['cmd | grep x', 'keep lines with x'], ['cmd | head 5', 'first 5 lines'], ['cmd | count', 'count lines'], ['a && b', 'a then b']]], ['Apps & library', [['apps', 'list apps'], ['run Name', 'open app'], ['lib', 'library'], ['lib install id', 'install'], ['ps', 'open windows'], ['kill 2', 'close window 2']]],
            ['Just say it', [['show my files', 'list here'], ['go to documents', 'change folder'], ['make a folder called x', 'new folder'], ['read the clouds file', 'show a file'], ['delete the notes file', 'to Recycle Bin'], ['open hail dodge', 'open any app']]], ['Sky & people', [['weather', 'forecast'], ['sky', 'clouds to spot'], ['mail', 'inbox'], ['mail send Tarun "Hi" -- msg', 'send mail'], ['notify Title text', 'notification'], ['say text', 'speak']]], ['Keys', [['↑ / ↓', 'past commands'], ['Tab', 'finish a name'], ['Ctrl+L', 'clear'], ['Ctrl+C', 'cancel the line'], ['help cmd', 'explain a command'], ['click a name', 'open it']]]];
          const g = h('div', { class: 'tg-cheat' }); for (const [t, rows] of S) g.append(h('div', { class: 'card', style: { padding: '14px 16px' } }, h('b', { text: t, style: { display: 'block', marginBottom: '8px', color: 'var(--accent)' } }), ...rows.map(([c, d]) => h('div', { class: 'tg-crow' }, h('code', { text: c }), h('span', { class: 'muted', text: d })))));
          main.append(h('div', { class: 'tg-head' }, h('h2', { text: 'Cheat sheet', style: { margin: 0 } }), h('button', { class: 'btn', text: 'Copy as text', onclick: e => copy(S.map(([t, r]) => t + '\n' + r.map(([c, d]) => `  ${c.padEnd(28)} ${d}`).join('\n')).join('\n\n'), e.target) })), g);
        }
      }
      win.onargs = a => { if (a.tab) { tab = a.tab; draw(); } if (a.try) tryIt(a.try); };
      draw(); if (args.try) tryIt(args.try);
    }
  });
  // "guide" command in TriShell + add TermiGuide to Start once
  if (window.TriShell) TriShell.commands.guide = { help: 'Open TermiGuide — learn TriShell commands', fn: (a) => Apps.open('termiguide', a[0] ? { try: a.join(' ') } : {}), usage: 'guide  or  guide <command> to practise it' };
  setInterval(() => { if (!Settings.user || Settings.data.v16apps) return; Settings.data.v16apps = true; const sp = Settings.get('startPinned'); if (!sp.includes('termiguide')) Settings.set('startPinned', [...sp, 'termiguide']); }, 1500);
})();
