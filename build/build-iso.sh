#!/bin/bash
# Builds TrimangeesOS-Max.iso. Runs inside a Debian 12 (bookworm) container as root —
# the GitHub workflow does this for you. Output: dist/TrimangeesOS-Max-<version>.iso
set -euo pipefail
SRC=$(cd "$(dirname "$0")/.." && pwd)
ELECTRON_VERSION=${ELECTRON_VERSION:-45.8.2}
VERSION=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$SRC/system/version.json")
echo ">>> Building TrimangeesOS Max $VERSION (Electron $ELECTRON_VERSION)"

apt-get update
apt-get install -y --no-install-recommends live-build debootstrap squashfs-tools xorriso isolinux syslinux-common \
  grub-pc-bin grub-efi-amd64-bin mtools dosfstools curl unzip ca-certificates cpio

WORK=/tmp/lb; rm -rf "$WORK"; mkdir -p "$WORK"; cd "$WORK"
lb config \
  --distribution bookworm \
  --archive-areas "main contrib non-free non-free-firmware" \
  --binary-images iso-hybrid \
  --debian-installer none \
  --apt-recommends false \
  --memtest none \
  --iso-application "TrimangeesOS Max" \
  --iso-publisher "Trimangees" \
  --iso-volume "TRIMANGEESOS_MAX" \
  --bootappend-live "boot=live components quiet splash live-config.username=tri live-config.user-fullname=Trimangees live-config.hostname=trimangees live-config.timezone=Asia/Kolkata"

cp "$SRC/build/packages.list" config/package-lists/trimangees.list.chroot
cp -r "$SRC/build/rootfs/." config/includes.chroot/
mkdir -p config/includes.chroot/opt/trimangees
cp -r "$SRC/system" config/includes.chroot/opt/trimangees/system
cp -r "$SRC/host" config/includes.chroot/opt/trimangees/host

# Electron (the browser engine that shows the desktop and powers TriBrowse)
curl -fL -o /tmp/electron.zip "https://github.com/electron/electron/releases/download/v${ELECTRON_VERSION}/electron-v${ELECTRON_VERSION}-linux-x64.zip"
mkdir -p config/includes.chroot/opt/trimangees/electron
unzip -q /tmp/electron.zip -d config/includes.chroot/opt/trimangees/electron

cp "$SRC/build/hooks/"*.hook.chroot config/hooks/normal/
cp "$SRC/build/hooks/"*.hook.binary config/hooks/normal/
chmod +x config/hooks/normal/*.hook.* config/includes.chroot/opt/trimangees/session.sh

lb build 2>&1 | tee /tmp/lb-build.log
ISO=$(ls "$WORK"/*.iso | head -1)
mkdir -p "$SRC/dist"
cp "$ISO" "$SRC/dist/TrimangeesOS-Max-$VERSION.iso"
ls -lh "$SRC/dist"
