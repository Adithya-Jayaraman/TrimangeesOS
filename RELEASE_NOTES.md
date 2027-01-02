# TrimangeesOS Max — release notes

## 3.3.2 — small features, ready for your test
- **Keyboard shortcuts list (Ctrl+/) brought up to date**: all the shortcuts that really work now, in groups (Everywhere, Windows, Tools, Seeing and hearing, In apps), including Alt+Space for TriAssistant, Win+Shift+R screen recording, emoji, quick note and the magnifier lens.
- **Game mode is now "Full-speed mode"**: same thing (quiet notifications, full speed, scans and backups wait), Ctrl+Alt+G opens the Performance panel. The controller test is gone, as games are no longer part of TrimangeesOS.
- **Checked before you test**: updating straight from 2.9.8 to 3.3.2 with real data works (all 78 apps and 36 Settings pages open with no errors, all 599 system files match), the layout check passes in light and dark, and nothing clashes.

## 3.3.1 — small features
- **Cloud of the day**: every day a different cloud from Cloud Atlas (with its photo) is at the top of Trimangees Sky and under the clock on the lock screen. Click it in Trimangees Sky to open that cloud in Cloud Atlas.
- **Fix: lock-screen storm chip** — the storm outlook chip added in 3.0.3 never actually showed up on the lock screen. It does now.

## 3.3.0 — small features
- **Word colours kept**: coloured words in a .docx now keep their colour (and size) when TriWrite opens the file, so saving it again doesn't turn them black.
- **Ask TriAssistant from Start**: type anything in Start search and there's an "Ask TriAssistant" row, which opens TriAssistant with what you typed (sums, units, settings, Gemini).
- **Pick the sound output in Quick settings** (PC edition): when there's more than one speaker/headphone, a drop-down under the volume slider switches where sound plays.

## 3.2.9.1 — the ultimate final sweep
- **Tested the two ways you'll get 3.x**: a brand-new pendrive (first sign-in makes the accounts and folders) and updating straight from **2.9.8** with real files and apps. In both, all 78 apps and 36 Settings pages open without errors, and after the update every system file matches its fingerprint.
- **Search index kept small**: each file keeps at most 100,000 characters of its text in the index and the whole index stays under about 80 MB, so a pendrive with lots of big documents can't fill up with it.
- **Welcome to TrimangeesOS Max 3**: the first time each account signs in on 3.x, a short window shows the new things (Settings groups, TriAssistant, Trimangees Sky, Office files, PDF Tools, search inside files, App Maker, the photo quiz) — click one to try it.

## 3.2.9 — the big sweep
A check of the whole OS, like the one before 3.0, plus clean-up:
- **Every app and Settings page** opened in dark and light, normal and maximised, checked for things sticking out of windows, cut-off buttons and stray scrollbars, and looked over in screenshots — nothing wrong found apart from the fix below.
- **TriAssistant** now closes by itself when a window opens or comes to the front, so it can't stay on top of other apps by mistake.
- **Old code removed**: the 1.x TriTerminal and 1.x Snip, which had been replaced long ago by the real Linux terminal and the Snipping Tool (they were still loaded, just never used). The pre-release check no longer needs to allow for them.
- Tested again: all 78 apps and 36 Settings pages open without errors, and the clash check finds nothing.

## 3.2.0 — charts and clearer Settings
- **TriGrid charts**: click a cell in a column of numbers → ⋯ → **Chart this column…** → bars, line or pie, with the names from column A (total rows are left out). **Save as picture** puts a PNG next to the spreadsheet.
- **Settings group pages** now say what each page is for ("Speakers, headphones, microphone and app volume", "Check and repair system files" …).

## 3.1.0 — clouds everywhere
- **Cloud Atlas → Photo quiz**: 10 photos from your cloud chart; pick which cloud it is, see what it is after each answer, and beat your best score.
- **Trimangeepedia → Clouds** now has all 39 clouds from the Cloud Atlas with their photos, and its Clouds quiz asks "Which cloud is this?" with a photo. (Update it from the notice, or Settings → Apps → App updates & permissions.)

## 3.0.4 — tidy-up
- **PC games removed** from TrimangeesStore → PC programs (SuperTuxKart, Minetest, 0 A.D.). The cloud games (Cloud Climb, Hail Sweep, Cloud Quiz and the library games) stay.
- **TriMeet removed.** Calls happen in Google Meet in Chrome: the 📞 button in ChatTrimangees now starts a Google Meet and tells the chat. TriMeet is taken off your taskbar and Start by itself.

## 3.0.3 — sound, PC programs, lock screen
- **Settings → System → Sound** (PC edition): choose what plays the sound (speakers, headphones, HDMI, Bluetooth) and which microphone is used, with a volume slider for each; **volume for each app** (TrimangeesOS, Chrome, VLC …) with Mute; and **"Switch to Bluetooth headphones when they connect"** (on by itself).
- **PC programs in "Open with"**: every installed PC program appears for the file types it says it opens — for example GIMP for pictures, VLC for videos and music, KiCad for its projects.
- **Lock screen**: softer shading so the clock and hints are easy to read on any wallpaper, a clear "Click or press any key to sign in" pill, and the weather and storm outlook under the date (when the forecast has loaded).
- Lid, sleep and screen-off choices are in Settings → System → Power & battery (they were already there).

## 3.0.2 — Trimangees Sky
- **Trimangees Sky** (pinned to Start): one home for the sky — the temperature and cloud now, the 24-hour **storm outlook** with its best window, **rain in the next 2 hours**, your latest **sightings**, **clouds to look for**, and every sky app one click away (Weather, Cloud Atlas, Sky ID, StormWatch, The Cloud Book, Night Sky, Sky Journal, Sky Events, Cloud Quiz, CBLab).
- **Storm Chase mode** (the ⚡ button): a full-screen dark map with the moving **radar**, **where you are** (from your city, or GPS / Wi-Fi when the PC allows it), the storm score and window, a clock, and **one-tap sighting logs** (anvil, shelf cloud, mammatus, congestus, hail, lightning, virga, rainbow). Esc leaves.
- TriAssistant's weather answer now includes the storm outlook.
- CBLab is unchanged (it comes in GOOGOL).

## 3.0.1 — TriAssistant
- **TriAssistant**: press **Alt+Space** anywhere (or open it from Start). One box that:
  - finds **apps**, **settings** and **files** — including words inside Word, Excel, PowerPoint and PDF files;
  - answers **sums** (24*7+3), **units** (30 km, 25 c, 10 lb) and **the weather** from the forecast TrimangeesOS already has;
  - **does things in plain English** with Ctrl+Enter — "turn on dark mode", "make a folder called storms", "send Tarun a mail saying look up" — and asks first before anything risky;
  - **asks Gemini** with Tab, and keeps the conversation for follow-up questions (Copy or Save to TriKeep).
- **Gemini** needs your own free API key from Google AI Studio: Settings → Apps → **TriAssistant & Gemini** → paste it → Save key. TrimangeesOS checks the key with Google, lists the models your key can use and picks a Flash model (you can choose another). Only the questions you send to Gemini leave the PC.

## 3.0.0 — the biggest update yet
**New look**
- **Settings in groups**, like Windows 11: System, Personalisation, Apps, Accounts & family, Time & language, Network & devices, Storage & files, Privacy & security, Accessibility, Sky & TriHub, Update & recovery. Each group opens a page of its settings, with a "Group › Page" path at the top.
- **Find a setting** now finds single settings inside pages too (for example "transparency" or "magnifier"), opens the page and flashes the setting.
- **Start → Recommended** shows the apps you opened lately next to your recent files.
- Clearer keyboard focus rings everywhere; text boxes light up in your accent colour.

**Office files that stay Office files**
- **TriWrite opens and saves Word (.docx) files** directly: headings, bold/italic/underline/strike, colours, text sizes, highlight, alignment, bullet and numbered lists, tables, pictures and links. "Save as Word (.docx)…" makes a Word file from any document.
- **TriGrid opens and saves Excel (.xlsx) workbooks**: switch sheets from the toolbar, formulas are kept, and every other sheet is saved back untouched. "Save as Excel (.xlsx)…" too.
- **TriSlides opens and saves PowerPoint (.pptx)**: text boxes, pictures and where they sit on each slide. "Save as .pptx" too.
- The first time you save over a file that came from Word, Excel or PowerPoint, the original is kept next to it as "Name (original).docx", because TriWrite, TriGrid and TriSlides don't know every Office feature (comments, tracked changes, charts, animations, page layout).
- **LibreOffice** (from TrimangeesStore → PC programs) appears in "Open with" for Office files — it keeps every detail. PC programs like LibreOffice and VLC now start even without Windows app support installed (they used to ask for it by mistake).
- **PDF Tools**: merge, split / extract pages, rotate, fill in PDF forms, and sign (draw your signature) or type text onto a page.
- **Print preview** for Word, Excel, PowerPoint, TriWrite and web pages, then the printer window (or Save as PDF).

**Files 2.0**
- **Search inside files** uses a new index and finds words inside Word, Excel, PowerPoint, OpenDocument and PDF files as well as text files — in Files, Start search and everywhere search is used.
- **Copying and moving** shows a progress card with Pause and Cancel, and when a name is already taken asks: Replace, Skip or Keep both (with "do this for every clash").
- **Gallery view** (View → Gallery): pictures and videos grouped by month.
- **New previews**: PowerPoint slides and a sound waveform with a player.

**Apps**
- **App updates**: apps from the Trimangees collection get updates with TrimangeesOS — a notice offers "Update all", and Settings → Apps → App updates & permissions lists them.
- **App permissions**: installed apps ask once before using the camera, microphone or your location; change it in Settings → Apps → App updates & permissions. (Installed apps can still use files and the internet — this covers devices.)
- **App Maker** (SDK 2): start your own app from a template — Blank, List keeper, Quiz, Sky widget or Drawing pad — then edit it in TriCode Studio or install it straight away.

**Reliability**
- **Check & repair system files** (Settings → Update & recovery): every update now carries a list of its files and their fingerprints; TrimangeesOS compares itself with it and can put damaged files back.
- The pre-release check now also catches two Settings pages with the same name.
- **GParted is no longer offered** in PC programs: it can change any drive, including C: and D:.

**Not in 3.0.0 (coming in 3.0.x):** the new lock, sign-in and boot screens; smaller (partial) updates. Going back to the previous version by itself after a failed update needs the new ISO, so until 3.3.3 it stays safe mode plus one-click Roll back.

## 2.9.9.2 — new Cloud Atlas, CBLab
- **Cloud Atlas** now uses your cloud chart: 39 clouds, each with its own photo cut from the chart, grouped like the chart — Cirrus, Cirrocumulus, Cirrostratus, Altocumulus, Altostratus, Nimbostratus, Stratus, Stratocumulus, Cumulus, Cumulonimbus, Mammatus, Lenticular, Anvil, Fog and Mist, Contrails, Accessory Clouds (pileus, virga), Other Special Forms (Kelvin-Helmholtz waves, undulatus asperatus) and Clouds at Sunset. Each has what it looks like, its height, rain and a spotter tip.
- The photos also show in "Clouds to look for" (weather and TriHub) and on your sightings. Older sightings and forecast links ("Cumulus", "Asperitas" …) open the matching cloud.
- **CBLab** is back (it was RoboDash, removed in 2.9.9.1). If RoboDash was pinned to the taskbar, CBLab takes its place.

## 2.9.9.1 — the sweep before 3.0
A check of the whole OS before 3.0: every app and Settings page opened in dark and light, normal and maximised, looked at, and tested for things sticking out of windows, cut-off buttons and stray scrollbars; every keyboard shortcut and setting checked for clashes; speed and memory measured.
- **Restore points were hidden.** The 2.9.6 Backup page used the same name inside Settings as Restore points, so clicking Restore points opened Backup. Both open properly now, and the pre-release check now catches two Settings pages with the same name.
- **Update history** (Settings) was stuck at 2.0.0. It now shows the real release notes for every version, and stays up to date by itself because the notes come with each update.
- **Ctrl+/** in a text box (for example commenting a line in TriCode) no longer also opens the shortcuts list.
- **New Settings → More options** page: switches for things that had no off switch — Snap assist, reopening Files tabs, the daily "new version on GitHub" notice (it only tells you, never installs), setting up PC extras by themselves, reading stories aloud page after page, hard-word explanations in stories, and the evening TriHub recap.
- **ChatTrimangees** no longer sits on "Loading…": it says to pick a chat, or that the chat server can't be reached and messages will wait.
- **TriMaps** says "The map needs the internet" instead of showing an empty grey map when offline.
- The unfinished **RoboDash** placeholder ("IN PROGRESS") is removed.
- The Task Manager shortcut was set up twice; now once.
- Measured: the desktop is ready about 0.6 s after the page loads, the background timers use about 0.1% of one core when idle, and opening and closing every app twice left no growing memory or leftover windows.

Still not checked here (please try on the Nitro 5): real USB sticks, scanner, battery, gamepad, Wi-Fi, Bluetooth, printers and sleep.

## 2.9.9 — your apps, system tools, final 2.x polish
**Your apps, in the Store (not pre-installed).** TrimangeesStore → Trimangees collection now has an **Install** button for eight of them. They come inside the update, so installing needs no internet, and each saves its own data in your account:
- **TriNote** — notebooks › sections › pages; click anywhere to type, draw and highlight, paste pictures, to-do boxes, lined/grid paper, search.
- **Trimangees Drift** — flowing story pages from cards (headings, text, quotes, pictures, grids, big numbers), 6 themes, play it full screen, save it as a web page.
- **TriGlissent** — turn a table (or a CSV) into a phone app with a live preview, then "Make it a real app" installs it.
- **TrimangeeLang IDE** — the no-brackets beginner language: say, ask, repeat, if, draw, buttons and your own words, with 12 lessons, examples, plain-English errors ("did you mean say?") and export to a web page.
- **TriMind** — a real 784→16→10 neural network you train live and test by drawing digits, with the glowing network view. (It learns from computer-drawn digits; teach it your own handwriting with the number buttons.)
- **TRiKNOW** — notes with [[links]], #tags and - [ ] tasks, backlinks, a home dashboard with the daily journal, and a link map.
- **Trimangeepedia** — astronomy, clouds, flights, rocks, coding, lasers, robots and the full periodic table of 118 elements, with search, favourites and quizzes. All offline.
- **TriDB** — your Firebase database browser (needs the internet, like before).

**System tools**
- **Task Manager**, rebuilt: the real programs running on the PC (CPU, memory, threads; end or force-end — system parts are locked), Performance graphs for CPU (every core), memory, disk and network, temperature and up time, and **Startup apps** (pick apps that open when you sign in; safe start skips them). Ctrl+Shift+Esc opens it.
- **Battery health** (Settings): how much the battery holds now compared with new, charge cycles, power draw and a 7-day chart.
- **Disk Cleanup**: finds duplicate files (keeps the oldest copy), big files, old downloads and empty folders. Only what you tick is moved — to the Recycle Bin, so you can get it back.
- **7-Zip**: open and extract 7z, rar, tar, gz, iso and more, and compress to 7z (with an optional password that also hides the file names), zip or tar. Right-click in Files, or open the 7-Zip Archives app. 7-Zip downloads once (about 2 MB) the first time.
- **USB Formatter**: erase a USB stick as exFAT, FAT32, NTFS or ext4. Only removable USB drives are listed — never C:, D:, the TrimangeesOS stick or your data drive — and you type FORMAT to confirm.
- **Scanner**: scan from USB or network scanners to Pictures › Scans, then copy the text out. Scanner support downloads once.
- **Saved snap layouts**: hover the maximise button → "Save this layout…", and bring the same windows back in the same places later.
- **Lens magnifier** (Ctrl+Alt+L) beside the pointer, and an **on-screen keyboard** (Ctrl+Alt+K) that types into any text box (and into PC programs). Settings → Magnifier & keyboard.
- **Game mode and Game Bar** (Ctrl+Alt+G): FPS, CPU, memory and temperature, quiet notifications, best performance, and scheduled scans, backups and updates wait until you finish. Also a controller tester, screenshot and record.

**Fixes**
- Some apps made their folder again every time ("Cloud (2)", "Screenshots (3)", "Videos (4)" …). Fixed at the root, and 2.9.9 removes those extra folders once — only empty copies whose original is still there.
- ZIP files with folders inside could extract into an extra "Name (2)" folder. Fixed.

Tested here: all 72 apps and 31 Settings pages open without errors; the store apps install and work; real 7-Zip, formatting (on a test disk image) and the scanner setup ran in a copy of the PC system. Not testable here: real USB sticks, a real scanner or battery, gamepads, and PC programs with the on-screen keyboard.

## 2.9.8 — fixes
- **TriHub Home was blank** since 2.9.5. The new storm data replaced an older helper that TriHub (and the first storm alerts) used, instead of adding to it. Fixed: both now live side by side.
- **Storm alerts** no longer come twice for the same storm or rain: the older and newer alerts share one log. The new alerts have their own setting and obey the main storm-alert switch.
- **Files with tabs:** the minimise, maximise and close buttons are at the right edge again (they had moved next to the tabs).
- Window buttons no longer keep keyboard focus after a click, so no stray outline is left on them.
- The **TriHub bubble** steps aside while a window is maximised or full screen on that desktop (TriHub is still on the taskbar), so it no longer covers things like the search box.
- Updates now understand four-part versions (for quick fixes like 2.9.9.1).
- New checks before every update, to catch this kind of problem before release: a scan for parts of the OS that replace another part's helpers, apps or settings by accident (the build stops if it finds one), and a test that opens all 68 apps, every TriHub / Weather / TriGuard page and all 29 Settings pages looking for errors or blank screens. They lower the risk; they cannot rule out every bug.

## 2.9.7 — Key-Max Security
- **Key-Max folders** open only while your key drive (any USB drive) is plugged in. Pull the key out and they lock within seconds.
- Real encryption: the files — and their names — are stored AES-256 encrypted on the stick. The secret that opens them lives only on the key drive (and in your head, if you add a password: key AND password). Reading the stick on another computer shows nothing useful.
- While open, the readable files live only in memory, never on the stick. Changes are encrypted back every few seconds and when you lock.
- A recovery code, shown once when you make a folder, opens it if the key is ever lost and moves it to a new key. Add a spare key drive at any time.
- Make one in the new **Key-Max Security** app, or right-click any folder in Files → **Lock with Key-Max…** (its files are encrypted and the readable copy removed).
- No leaks: files deleted inside a Key-Max folder are gone for good (no Recycle Bin), no version-history copies are kept, and backups only ever copy the encrypted version.
- PC and VirtualBox editions. Settings → Security shows your Key-Max folders.

## 2.9.6 — safety and sharing
- **Protected folders** (TriGuard): if any program starts changing lots of files in Documents, Pictures, Desktop, Music or Videos at once — what ransomware does — TriGuard freezes it within about a second and asks: Stop it, allow it, or let it continue. Changes made with TrimangeesOS apps never count. Add more folders in TriGuard → Protected folders.
- **Web protection** (TriGuard): known malware and phishing sites are blocked for every browser and program, from the malware-filter lists (URLhaus and OpenPhish/IPThreat/PhishTank), updated daily. Check any site, and allow one if it is blocked by mistake.
- **Scheduled scan** (TriGuard): a quick scan every week (or every day) at the time you choose; if the PC was off, it runs next time.
- **Automatic backups** (Settings → Backup): your Users folder and installed apps are copied to a USB drive whenever it is plugged in and a backup is due — only what changed — and old versions of changed or deleted files are kept for 30 days. Restore everything with one button, or copy single files back in Files.
- **Password check** (TriKeys → Check passwords): finds passwords that appear in data leaks (Have I Been Pwned; your passwords never leave the PC — only 5 characters of a scrambled copy), weak ones and ones used for more than one site.
- **Copy text from pictures**: in the Snipping Tool, Photos, and Files (right-click a picture). Installs text recognition (about 10 MB) the first time.
- **Phone link**: scan a QR code with your phone to send photos and files to the PC (Downloads › From phone) and download files the PC sends. Works on the same Wi-Fi while the window is open.
- **Nearby share**: send files to another TrimangeesOS PC on the same Wi-Fi (Files → right-click → Send to a nearby PC). The other PC always asks first.
- Settings → Security shows web protection, protected folders and backups too.

## 2.9.5 — weather and sky
- **Trimangees Weather** (the Weather app, renamed) now has five views:
  - **Forecast** — as before.
  - **Storm** — a storm score out of 100, the next storm window, hail chance, and the storm ingredients: CAPE, lifted index, K-index, Total Totals, 0–6 km wind shear, freezing level, cloud base, dew point, gusts and cloud layers. Click any of the next 48 hours.
  - **Sky profile** — a sounding chart (temperature, dew point and a rising air parcel through the atmosphere), for any of the next 48 hours.
  - **Radar** — animated RainViewer rain radar, with a button to open Zoom Earth.
  - **Next 2 hours** — rain in 15-minute steps.
- **Alerts:** a notification up to 3 hours before a storm window, and when rain is about to start. Switch them off in the Storm view.
- **Sky ID** — "what's above me": answer a few questions and it names the cloud (24 types, including mammatus, shelf clouds, wall clouds and asperitas), then saves it to Sky Journal with an optional photo. Works offline.
- **The Cloud Book** — a reader that finds The Cloud Book (.docx) in Documents by itself, with chapters, search, bookmarks, text size, dark/light/sepia and your place remembered. Opens any .docx, Markdown, HTML or text book.
- **StormWatch** — a live storm dashboard (storm score, pressure trend, gusts, CAPE, rain in the next 2 hours) and a storm log (hail size, wind, duration, photos, the forecast's numbers at that time), with stats, CSV export and sharing to ChatTrimangees.
- **Live weather** wallpaper: the sky outside drawn from the real weather — sun and clouds, overcast, stars at night, fog, rain on glass, a distant storm or snow.
- New widgets (Win+W): storm outlook, rain in the next 2 hours, TriGuard.
- Storm numbers are worked out from forecast models as a guide for storm spotting, not official warnings.

## 2.9.2 — TriGuard antivirus
- **TriGuard**, a new antivirus app for the PC and VirtualBox editions, built on the free ClamAV scanner. Open it and press **Set up TriGuard** (needs the internet once).
- **Lite mode by default:** about 60 MB of virus definitions (fingerprints of known viruses) with the newest and most common threats. Full mode (about 230 MB, every known threat) is one click away in TriGuard → Settings.
- Quick, full, custom (any folder) and USB-drive scans, with a progress bar and a Stop button.
- Automatic protection: new downloads are checked within seconds, USB drives get a "scan it?" prompt when plugged in, and Windows .exe / .msi programs are checked before they run.
- Quarantine: threats are scrambled and locked away. Restore, "Restore and allow", or delete them.
- History of every scan and update. Definitions update every day by themselves when the internet is on (or weekly, or only when you press Update).
- Right-click any file or folder in Files → **Scan with TriGuard**.
- New **Settings → Security** page: virus protection, firewall, camera and mic, TriVault, updates, passwords and recovery in one place.
- The file picker can now choose folders.
- TriGuard only ever looks at your TrimangeesOS files and at USB drives, never the PC's own drives (C:, D:).

## 2.9.1 — personal and team projects taken out
- Removed the apps for personal and team projects, which aren't part of Trimangees as a whole: the RoboHolics dashboard, Parts Inventory, Flight Logs, TriPiCar and Colour Lock Lab.
- ChatTrimangees no longer creates a team room on a new chat server, and its examples no longer name team projects.
- The "RoboHolics" theme pack is now called "Neon Circuit".
- Circuit Sketcher and STL Viewer stay: they are general tools.

## 2.9.0 — everything from 2.6 to 2.9 in one update
**Fixed:** the black box on the taskbar clock. ChatTrimangees' styling leaked onto the clock after the chat had been opened; it no longer does. Files dropped from the PC onto a window no longer also land on the desktop.

**Desktop and windows (2.6)**
- Virtual desktops: names, a background for each, Chrome and Windows programs move with them, drag windows between desktops in Task View, live previews, Win+Ctrl+F4 closes a desktop.
- Snap assist: after snapping, the other windows are offered for the free space (Chrome too). Win+arrows snap Chrome and Windows programs on the PC edition. Right-click their taskbar button → Snap / Move to desktop.
- Jump lists (pinned and recent files when you right-click a taskbar button), drag a file onto a taskbar button to open it there, drag apps from Start to pin them.
- Desktop icons: large / medium / small, sort by, auto-arrange, and icons stay where you drag them.
- Open with: every app that can open a file, "Choose another app", "Always use this app", Settings → Default apps.
- Screen Recorder (Win+Shift+R): full screen, one window or an area, with your voice. Videos go to Videos › Screen recordings.
- Files: tabs (Ctrl+T, Ctrl+W, Ctrl+Shift+T), dual pane (F3), previews for Markdown, code, CSV, fonts, PDF, Word and Excel, batch rename (F2 with several files), colour tags, version history, search inside files with filters.

**Finishing touches (2.6.5)**
- Night light and Do Not Disturb schedules (sunset to sunrise, or set hours), lock-screen widgets (next event, tasks, notifications, battery), Storage Sense (by hand or automatic), cloud sync of a Cloud folder (locked with your cloud key), Sleep in the power menu, and a new Snipping Tool (Win+Shift+S or Print Screen) with pen, highlighter, arrows, boxes, text, blur and crop.

**The real PC (2.7)**
- PC extras install by themselves in the background: Bluetooth (pair headphones, mice, speakers), printers (find, add, print, cancel), touchpad settings and 3/4-finger gestures, firewall, disk tools.
- Fn keys for brightness, volume, mic, airplane mode and touchpad, with an on-screen display. Sleep, the lid, screen-off and idle sleep settings; locks when it wakes.
- Camera and microphone settings and tests, on/off switches, and a light on the taskbar while they are in use.
- Make another TrimangeesOS stick (USB drives only — never the PC's own drives). PC Health Check with problem reports.

**Safety and personalisation (2.7.5)**
- Restore points before every update (the newest 3), recovery choices in the start-up menu, full backup to a USB drive.
- TriVault encrypted folders, Family & focus (time limits, switched-off apps, bedtime, focus sessions, family PIN).
- Themes: 7 theme packs, icon packs, mouse pointers, sound schemes, fonts (install .ttf/.otf), dynamic background through the day, lock-screen slideshow. Accessibility: colour filters, Narrator (Win+Ctrl+Enter), strong focus outline, reading spacing, flash for notifications.

**Apps (2.8, 2.8.5)**
- TrimangeesStore → PC programs: VLC, LibreOffice, GIMP, Inkscape, Krita, Audacity, OBS, Kdenlive, Shotcut, VS Code, Thonny, Geany, Arduino IDE, Fritzing, KiCad, OpenSCAD, PrusaSlicer, Blender, Stellarium, KStars, Marble, SuperTuxKart, Minetest, 0 A.D., FileZilla, PuTTY, GParted.
- New: TriCode Studio, TriLab notebooks, TriArduino (Arduino / ESP32 / XIAO / Pico upload), TriPDF, TriSlides (+ PowerPoint text), Word and Excel files open in TriWrite / TriGrid, TriKeys passwords, TriGraph, TriMaps (with rain radar and directions), TriRadio (radio and podcasts), TriMusic, TriCut video editor, TriPix image editor with layers.
- TriSerial now opens real USB boards on the PC edition, and can log to CSV.
- Circuit Sketcher and STL Viewer.

**ChatTrimangees (2.9)**
- Pictures, files and voice messages; search (this room or all rooms, Ctrl+F); threads; pins; the full emoji picker; calls with TriMeet; messages wait and send by themselves when the internet comes back; per-room notifications; $sudo poll / announce / slowmode; TrimBot (!help, !weather, !remind, !quiz, !define, !wiki).

## 2.5.1 — no more black boxes
- Dropdown lists (like display resolution), date and time pickers, colour pickers and hover tooltips could show up as black boxes on the PC and VirtualBox editions. TrimangeesOS now draws all of them itself, in its own style, so they always look right. Keyboard works too: Alt+Down or Space opens, arrows move, Enter picks, Esc closes.

## 2.5.0 — Windows-style file picker, adapts to any storage
- Chrome, Windows programs and every other app now use the TrimangeesOS file picker when you upload, open or save a file — Quick access, your own Desktop/Documents/Downloads/Pictures/Music/Videos, back/forward/up, search, sortable columns, new folder and file types, like Windows. Works after this update plus one restart.
- Windows programs' Desktop, Documents, Downloads, Pictures, Music and Videos folders point to your TrimangeesOS folders.
- Adapts to whatever storage a family member has (PC edition ISO 2.5.0): a TRIMANGEES stick, any USB stick or drive with a TrimangeesOS-Max folder, the stick it booted from whatever its name, or the computer's own space. Everything shared between people goes through Firebase.
- Alt+Tab with live window previews, including Chrome and Windows programs. Taskbar thumbnails on hover.
- Clipboard history (Win+V) and an emoji picker (Win+. or Ctrl+Alt+.).
- Battery on the taskbar with time left, low-battery warnings at 20% and 10%, and battery saver. Power modes: Battery saver, Balanced, Best performance (Settings → Power & battery).
- Recycle Bin empties items older than 30 days by itself (change or turn off in Settings → Recycle Bin).
- "Send in ChatTrimangees" in the Share menu.

## 2.4.0 — reliability
- Nothing duplicates itself any more: desktop icons, desktop sticky notes, the file list in Files, widgets, Quick Settings, notifications and 15 other screens could be drawn twice on top of each other when two refreshes happened at once. Each screen now draws one at a time.
- Icons no longer draw blank or black: icons that use colour gradients shared internal names, so hiding one broke the others.
- The same notification within a minute is shown once.
- Safe saving, like Windows: files are written to a temporary file, flushed to the stick and then swapped in, so a power cut or a pulled stick cannot leave a half-written file. Settings and other .json files keep a hidden backup of the last good copy, which is used automatically if a file is ever broken.
- Crash guard: an app that fails shows "… ran into a problem" with Restart app and Close, instead of a broken window. Errors are kept in Users/<you>/.tri/errors.log for fixing.
- Windows that end up off screen after a screen change (external monitor, resolution) come back into view.
- Fixed listeners that piled up every time Settings or ChatTrimangees was opened. Hidden helper windows of Chrome and Wine no longer get taskbar buttons.

## 2.3.0
- ChatTrimangees 2, pinned on the taskbar: Element-style chat for the family and team. Rooms and direct messages, live sync through the Trimangees Firebase database, online/away/offline, "is typing", Seen receipts, reactions, replies, edits (press Up), @mentions with notifications, **bold** *italic* `code` and links.
  - /commands: /me /shrug /tableflip /unflip /topic /roll /flip /8ball /storm /clear /help
  - $sudo admin commands: delete last message, delete last N messages, delete message from <name>, delete all messages, ban/unban, mute/unmute, highlight/unhighlight, rename room to, set topic to, promote/demote, lock/unlock room, status, self-destruct <time>, cancel self-destruct, matrix, whoami, help
- Developer tools for the Terminal install by themselves once online: git, Python with pip and venv, gcc/g++, make, npm, nano, vim, htop, jq, tree, zip, ssh, dig and neofetch. Also in Settings > Chrome & Windows apps.

## 2.2.1
Fixes "no internet" inside apps, the browser and Terminal while Wi-Fi shows connected: the ISO contained the build machine's DNS servers, so no website name could be looked up. Name lookups now come from NetworkManager (your router's DNS).

## 2.2.0
- New Terminal: a real Linux terminal (bash) with colours, progress bars, nano and top. Install programs with `sudo apt update` (once), then `sudo apt install <name>`. Copy with Ctrl+Shift+C, paste with Ctrl+Shift+V or right-click.
- The friendly talk-to-it terminal (TriTerminal) is now called TriShell. On the Windows exe, Terminal opens TriShell.
- Chrome / Windows apps install: waits until Wi-Fi or a cable is connected, and says what is really wrong (no internet, wrong date and time) instead of "the pack is not on GitHub". Earlier failed tries are forgotten once, so it starts again by itself.
- The laptop clock is right: Windows keeps the hardware clock in local time, and TrimangeesOS now reads it the same way (and corrects the time from the internet).

## 2.1.1
- External monitors now work on laptops with two graphics chips (Acer Nitro 5 and most gaming laptops), where the HDMI port is wired to the NVIDIA chip: TrimangeesOS joins the two chips like Windows does.
- New Settings > Display & pointer: choose Duplicate, External monitor only or Laptop screen only. A monitor is picked up within a few seconds of plugging it in.
- Mouse pointer size: Normal, Large, Larger, Huge, Giant.

## 2.1.0
TrimangeesOS Max can now run on a real PC from a USB stick (PC edition ISO):
- Wi-Fi: Settings > Wi-Fi lists nearby networks, asks for the password, remembers networks, hidden networks too. Offers to connect on first start.
- Real laptop screen brightness from Quick Settings, real volume through the sound service.
- One-stick setup: the OS and your TrimangeesOS-Max folder can live on the same TRIMANGEES stick (made with Rufus).
- PC edition: newest Ubuntu 24.04 kernel with Intel/AMD/NVIDIA graphics, Wi-Fi and laptop sound drivers and firmware, Secure Boot, BIOS and UEFI.

## 2.0.7
Fixes "update failed" when TriUpdate renamed System to System.old: the Chrome/Windows apps installer now runs from a copy in memory (it kept a file in System open, and Windows will not rename a folder with an open file), a running install is stopped before the swap, and if Windows still refuses, the update is written in place. Includes everything from 2.0.6.

## 2.0.6
Much smoother in VirtualBox:
- The desktop was redrawing the whole screen non-stop (the TriHub button's glow under an invisible night-light layer), keeping almost 2 CPU cores busy even when you did nothing. Now it rests at about a tenth of one core.
- No more forced GPU mode: without real 3D graphics it made everything about 30% slower. Chromium now picks the fastest way by itself. (Takes effect after one restart.)
- Windows are moved at most once per screen frame while dragging.
- Chrome, Windows apps and sound install far faster: the installer no longer forces every file to the pendrive one by one (18,000 forced writes down to 10), skips manuals and translations, unpacks in memory when there is room, and shows a progress bar while installing.

## 2.0.5
TriUpdate checks GitHub only when you press Check now (no automatic check when it opens).

## 2.0.4
TriUpdate checked GitHub when opened. The VirtualBox start script no longer changes any machine settings.

## 2.0.3
Everything in 2.0.2, plus: the Chrome / Windows apps / sound installer now repairs a stopped or broken earlier install before it starts.

## 2.0.2
Updates now come straight from GitHub. On the ISO, Google Chrome, Windows programs (.exe) and a better sound system install by themselves from one ready-made pack — no more long error lists. Light mode switches itself on when VirtualBox has no 3D graphics, and the desktop now uses the graphics card when VirtualBox offers one. Clearer setup messages with a real download progress bar.
