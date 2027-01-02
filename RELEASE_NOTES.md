# TrimangeesOS Max — release notes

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
