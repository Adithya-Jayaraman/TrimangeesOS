#!/bin/bash
# TrimangeesOS Max 2.0.2: installs Google Chrome, Windows program support (Wine) and the better sound system.
# Runs as root on the ISO. It downloads ONE ready-made pack from GitHub (built by GitHub Actions) and installs it
# offline with dpkg — no Ubuntu or Google servers needed. If the pack can't be reached, it falls back to apt.
# Clean status lines go to stdout (shown in TrimangeesOS); everything noisy goes to the detail log.
DETAIL=/var/log/tri-native-detail.log
exec 3>&1 >>"$DETAIL" 2>&1
echo "===== $(date) setup $* ====="
export DEBIAN_FRONTEND=noninteractive
[ -f /etc/trimangees/proxy.env ] && set -a && . /etc/trimangees/proxy.env && set +a
REPO="${TRI_REPO:-Adithya-Jayaraman/TrimangeesOS}"
PACK_URL="${TRI_PACK_URL:-https://github.com/$REPO/releases/download/native-pack}"
WORK=/var/cache/tri-native
T=6; N=0
say()  { echo "$*" >&3; echo ">> $*"; }
step() { N=$((N+1)); say "STEP $N/$T $*"; }
fail() { say "FAIL $*"; exit 1; }

# ---- 1. checks
step "Checking the data disk and free space"
if ! grep -q '/run/live/persistence' /proc/mounts && [ "$TRI_FORCE" != 1 ]; then
  fail "There is no data disk, so anything installed would vanish at shutdown. Shut down, run Start-TrimangeesOS-Max.bat once (it adds the disk), and start again."
fi
FREE=$(df -Pm / | awk 'NR==2{print $4}')
[ "${FREE:-0}" -gt 3500 ] || fail "Not enough free space: ${FREE} MB free, about 3500 MB needed."

mkdir -p "$WORK"; cd "$WORK" || fail "Could not make a work folder."

# ---- 2. download the pack (resumes if it was interrupted)
step "Downloading Chrome, Windows app support and sound from GitHub (about 500 MB)"
if curl -fsSL --retry 3 --connect-timeout 20 -o pack.json "$PACK_URL/pack.json"; then
  SIZE=$(sed -n 's/.*"size": *\([0-9]*\).*/\1/p' pack.json); SHA=$(sed -n 's/.*"sha256": *"\([0-9a-f]*\)".*/\1/p' pack.json)
  ( curl -fsSL --retry 5 --retry-delay 3 --connect-timeout 20 -C - -o pack.tar "$PACK_URL/trimangees-native-pack.tar"; echo $? > curl.rc ) &
  CP=$!
  while kill -0 $CP 2>/dev/null; do
    S=$(stat -c %s pack.tar 2>/dev/null || echo 0); [ -n "$SIZE" ] && [ "$SIZE" -gt 0 ] && say "PROGRESS $((S * 100 / SIZE)) $((S / 1048576)) $((SIZE / 1048576))"
    sleep 2
  done
  [ "$(cat curl.rc 2>/dev/null)" = 0 ] || { rm -f pack.tar; fail "The download stopped. Check the internet and press Install again — it continues where it stopped."; }
  if [ -n "$SHA" ] && [ "$(sha256sum pack.tar | cut -c1-64)" != "$SHA" ]; then rm -f pack.tar; fail "The download was damaged. Press Install again to download it fresh."; fi
  MODE=pack
else
  say "NOTE The ready-made pack is not on GitHub yet, so downloading from Ubuntu and Google instead."
  MODE=online
fi

# ---- 3. unpack
step "Unpacking"
rm -rf debs; mkdir debs
if [ "$MODE" = pack ]; then tar -xf pack.tar -C debs || fail "Could not unpack the download. Press Install again."; fi

# ---- 4. install
step "Installing — this takes a few minutes, please wait"
dpkg --add-architecture i386
# finish or undo anything a stopped install left behind
dpkg --configure -a --force-confdef --force-confold || true
apt-get -f install -y --no-download -o Dpkg::Options::=--force-confold >/dev/null 2>&1 || true
if [ "$MODE" = pack ]; then
  # everything except Chrome first (Wine, sound, and the parts Chrome needs), then Chrome on its own
  ls debs/*.deb | grep -v google-chrome > debs.list
  dpkg -i --force-confdef --force-confold $(cat debs.list) || apt-get -f install -y --no-download -o Dpkg::Options::=--force-confold || fail "Installing went wrong. Open 'Show details' and send a photo to Claude."
  if ls debs/google-chrome*.deb >/dev/null 2>&1; then
    dpkg -i --force-confdef --force-confold debs/google-chrome*.deb || { apt-get -f install -y -o Dpkg::Options::=--force-confold || say "NOTE Chrome would not install, but Windows apps and sound are ready."; }
  fi
else
  sed -i 's#^deb http://archive#deb https://archive#; s#^deb http://security#deb https://security#' /etc/apt/sources.list 2>/dev/null
  apt-get update -q || fail "Could not reach Ubuntu's servers. Is the internet working?"
  apt-get install -y -q --install-recommends wine wine64 wine32:i386 fonts-wine pulseaudio fonts-liberation libvulkan1 wget || fail "Wine would not install."
  if curl -fsSL --retry 3 -o debs/google-chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb; then
    apt-get install -y -q ./debs/google-chrome.deb || say "NOTE Chrome would not install, but Windows apps are ready."
  else say "NOTE Could not download Chrome from Google, but Windows apps are ready."; fi
fi

# ---- 5. set things up
step "Setting up sound, Chrome and your Windows C: drive"
# sound: PulseAudio without timer scheduling stops the crackling/lag on VirtualBox's sound card
if [ -f /etc/pulse/default.pa ]; then
  sed -i 's/^load-module module-udev-detect$/load-module module-udev-detect tsched=0/' /etc/pulse/default.pa
  mkdir -p /etc/pulse/daemon.conf.d; printf 'default-fragments = 3\ndefault-fragment-size-msec = 15\nresample-method = speex-float-1\n' > /etc/pulse/daemon.conf.d/90-trimangees.conf
fi
sed -i 's/^#\? *AudioOutputMethod .*/AudioOutputMethod "pulse"/' /etc/speech-dispatcher/speechd.conf 2>/dev/null
if command -v wine >/dev/null; then
  runuser -u tri -- env HOME=/home/tri DISPLAY=:0 XAUTHORITY=/home/tri/.Xauthority WINEDEBUG=-all WINEDLLOVERRIDES="mscoree,mshtml=" wineboot -i
  runuser -u tri -- env HOME=/home/tri wineserver -w
  [ -d /mnt/trimangees ] && runuser -u tri -- ln -sfn /mnt/trimangees /home/tri/.wine/dosdevices/t:
fi

# ---- 6. tidy up
step "Cleaning up"
cd /; rm -rf "$WORK"; apt-get clean
command -v google-chrome-stable >/dev/null && say "OK chrome"
command -v wine >/dev/null && say "OK wine"
command -v pulseaudio >/dev/null && say "OK sound"
command -v wine >/dev/null || fail "Windows app support did not install."
say "DONE"
