#!/bin/bash
# TrimangeesOS Max: installs Google Chrome and/or Windows program support (Wine).
# Runs as root, started from Settings > Chrome & Windows apps. Needs the internet.
# It prints "STEP n/total text" lines that TrimangeesOS shows as a progress bar.
export DEBIAN_FRONTEND=noninteractive
[ -f /etc/trimangees/proxy.env ] && set -a && . /etc/trimangees/proxy.env && set +a
T=0; N=0
for w in "$@"; do case $w in chrome) T=$((T+3));; wine) T=$((T+4));; esac; done
step() { N=$((N+1)); echo "STEP $N/$T $*"; }
fail() { echo "FAIL $*"; exit 1; }
APT="apt-get -o Dpkg::Use-Pty=0 -o APT::Color=0 -q"
for w in "$@"; do
  if [ "$w" = chrome ]; then
    step "Downloading Google Chrome from Google"
    curl -fL --retry 3 --connect-timeout 20 -o /tmp/google-chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb || fail "Could not download Chrome. Is the internet working?"
    step "Getting the parts Chrome needs"
    $APT update || fail "Could not reach Ubuntu's servers. Is the internet working?"
    step "Installing Google Chrome"
    $APT install -y /tmp/google-chrome.deb || fail "Chrome would not install."
    rm -f /tmp/google-chrome.deb
    echo "OK chrome"
  fi
  if [ "$w" = wine ]; then
    step "Turning on 32-bit support (most Windows installers need it)"
    dpkg --add-architecture i386
    $APT update || fail "Could not reach Ubuntu's servers. Is the internet working?"
    step "Downloading and installing Wine — the biggest part, it can take 10 minutes"
    $APT install -y --install-recommends wine wine64 wine32:i386 fonts-wine || fail "Wine would not install."
    step "Making your Windows C: drive"
    runuser -u tri -- env HOME=/home/tri DISPLAY=:0 XAUTHORITY=/home/tri/.Xauthority WINEDEBUG=-all WINEDLLOVERRIDES="mscoree,mshtml=" wineboot -i
    runuser -u tri -- env HOME=/home/tri wineserver -w
    step "Connecting Windows programs to TrimangeesOS"
    # the pendrive appears as drive T: inside Windows programs
    [ -d /mnt/trimangees ] && runuser -u tri -- ln -sfn /mnt/trimangees /home/tri/.wine/dosdevices/t:
    echo "OK wine"
  fi
done
$APT clean >/dev/null 2>&1
echo "DONE"
