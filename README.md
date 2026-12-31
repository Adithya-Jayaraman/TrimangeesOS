# TrimangeesOS Max

A Windows-11-style desktop with all the Trimangees apps, that lives on the **TRIMANGEES** pendrive.
It runs as a Windows exe, or as its own operating system (ISO) in VirtualBox.

This branch (`trimangeesos-max`) holds TrimangeesOS Max. The `main` branch is the older TrimangeesOS.

| Folder | What it is |
|---|---|
| `system/` | The OS itself: `shell/` (desktop and apps) and `server/` (files, updates, native programs) |
| `host/` | The full-screen Electron window used by the ISO |
| `build/` | Builds the ISO (Ubuntu 24.04): `sudo bash build/build-iso-ubuntu.sh` |
| `build/native-pack/` | The exact packages for Chrome + Wine + sound on the ISO |
| `windows/` | VirtualBox scripts: `Create-VM.bat`, `Start-TrimangeesOS-Max.bat` |
| `tools/` | `make-triupdate.py` and the Stories builder |

## How updates reach the OS
1. Change files in `system/`, raise the version in `system/version.json`, and add a section to `RELEASE_NOTES.md`.
2. Push to this branch. GitHub Actions builds `TrimangeesOS-Max-<version>.triupdate` and publishes it as release `max-v<version>`.
3. TrimangeesOS Max checks GitHub once a day (or *Settings › Update › Check for updates*) and installs it with one click.

The **native pack** release (`native-pack`) is rebuilt whenever `build/native-pack/` changes. The ISO downloads it to install Google Chrome, Wine and PulseAudio offline.
