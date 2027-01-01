#!/bin/bash
# TrimangeesOS Max 2.3 — developer tools for the Terminal: git, Python, compilers and everyday command-line tools.
# Clean step lines go to stdout (fd 3); everything noisy goes to the detail log.
exec 3>&1
DETAIL=/var/log/tri-native-detail.log
exec >>"$DETAIL" 2>&1
say()  { echo "$*" >&3; echo ">> $*"; }
fail() { say "FAIL $*"; exit 1; }
T=3
NOSYNC="$(cd "$(dirname "$0")" && pwd)/native/nosync.so"
export DEBIAN_FRONTEND=noninteractive
say "STEP 1/$T Getting the list of programs from Ubuntu"
[ -f "$NOSYNC" ] && export LD_PRELOAD="$NOSYNC"
dpkg --configure -a
apt-get update -q || { unset LD_PRELOAD; fail "Could not reach Ubuntu's download server. Check the internet connection and press Install again."; }
say "STEP 2/$T Installing git, Python, compilers, everyday terminal tools and the TrimangeesOS file picker"
PKGS="git wget nano vim-tiny htop zip unzip tree jq less bash-completion python3-pip python3-venv python-is-python3 build-essential openssh-client net-tools dnsutils iputils-ping ca-certificates gnupg software-properties-common npm neofetch xdg-desktop-portal"
apt-get install -y -q --no-install-recommends $PKGS || apt-get install -y -q --no-install-recommends ${PKGS/ neofetch/} || { unset LD_PRELOAD; fail "Installing went wrong. Open 'Show details' and send a photo to Claude."; }
unset LD_PRELOAD; sync
say "STEP 3/$T Finishing"
apt-get clean
say "OK tools"
say "DONE"
