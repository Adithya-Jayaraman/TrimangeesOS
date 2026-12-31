# TrimangeesOS Max — release notes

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
