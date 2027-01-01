#!/bin/bash
# Builds TrimangeesOS-Max-<version>.iso on top of Ubuntu 24.04 (noble), without live-build.
# Needs root on an Ubuntu machine: debootstrap squashfs-tools xorriso grub-pc-bin grub-efi-amd64-bin mtools.
# Output: dist/TrimangeesOS-Max-<version>.iso — boots in VirtualBox (BIOS or EFI) and on PCs from a USB stick.
set -euo pipefail
SRC=$(cd "$(dirname "$0")/.." && pwd)
VERSION=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$SRC/system/version.json")
ELECTRON_ZIP=${ELECTRON_ZIP:-/tmp/isodl/electron-linux.zip}
MIRROR=${MIRROR:-http://archive.ubuntu.com/ubuntu}
W=${WORK:-/tmp/triiso}; CH=$W/chroot; IMG=$W/image
echo ">>> TrimangeesOS Max $VERSION — Ubuntu noble base"

umount_all() { for m in dev/pts dev proc sys run; do umount -lf "$CH/$m" 2>/dev/null || true; done; }
trap umount_all EXIT
umount_all
REUSE=${REUSE:-0}
if [ "$REUSE" = 1 ] && [ -x "$CH/usr/bin/node" ]; then echo ">>> reusing the existing base system"; rm -rf "$IMG"; mkdir -p "$IMG/live" "$IMG/boot/grub"; for m in dev dev/pts proc sys run; do mount --bind "/$m" "$CH/$m"; done; else
rm -rf "$W"; mkdir -p "$CH" "$IMG/live" "$IMG/boot/grub"

# 1. a small Ubuntu
debootstrap --variant=minbase --components=main,universe noble "$CH" "$MIRROR"
cat > "$CH/etc/apt/sources.list" <<EOF
deb $MIRROR noble main universe restricted multiverse
deb $MIRROR noble-updates main universe restricted multiverse
deb $MIRROR noble-security main universe restricted multiverse
EOF
for m in dev dev/pts proc sys run; do mkdir -p "$CH/$m"; mount --bind "/$m" "$CH/$m"; done
echo trimangees > "$CH/etc/hostname"
printf 'path-exclude=/usr/share/doc/*\npath-exclude=/usr/share/man/*\npath-exclude=/usr/share/info/*\npath-exclude=/usr/share/locale/*\npath-include=/usr/share/locale/en*\n' > "$CH/etc/dpkg/dpkg.cfg.d/01-trimangees-small"

# 2. kernel (without the huge firmware bundle), live boot, X, Node, Electron libraries, fonts
cat > "$CH/tmp/inst.sh" <<'EOF'
set -e
export DEBIAN_FRONTEND=noninteractive LANG=C.UTF-8
apt-get update
KVER=$(apt-cache depends linux-image-generic | awk '/Depends: linux-image-[0-9]/{print $2; exit}' | sed 's/linux-image-//')
echo "kernel $KVER"
apt-get install -y --no-install-recommends \
  linux-image-$KVER linux-modules-$KVER linux-modules-extra-$KVER initramfs-tools zstd \
  live-boot live-boot-initramfs-tools live-config live-config-systemd \
  systemd-sysv sudo dbus kmod util-linux tzdata ca-certificates locales console-setup \
  nodejs tar gzip curl unzip \
  network-manager iproute2 iputils-ping \
  xserver-xorg-core xserver-xorg-legacy xserver-xorg-video-vmware xserver-xorg-video-fbdev xserver-xorg-video-vesa xserver-xorg-video-qxl \
  xserver-xorg-input-libinput xinit xauth x11-xserver-utils dbus-x11 \
  libgtk-3-0t64 libnss3 libgbm1 libasound2t64 libxss1 libxtst6 libatk-bridge2.0-0t64 libatspi2.0-0t64 libdrm2 libcups2t64 libsecret-1-0 libxkbfile1 \
  pulseaudio alsa-utils \
  fonts-dejavu-core fonts-noto-core fonts-noto-color-emoji fontconfig \
  speech-dispatcher espeak-ng
locale-gen en_US.UTF-8 >/dev/null; update-locale LANG=en_US.UTF-8
ln -sf /usr/share/zoneinfo/Asia/Kolkata /etc/localtime
apt-get clean; rm -rf /var/lib/apt/lists/*
EOF
chroot "$CH" /bin/bash /tmp/inst.sh
fi

# 2b. (always) window manager for native programs, disk tools, and slimming
cat > "$CH/tmp/extra.sh" <<'EOF2'
set -e
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q --no-install-recommends openbox wmctrl xdotool x11-utils parted e2fsprogs gdisk xdg-utils
# sound goes straight through ALSA; this drops PulseAudio's ~70 MB of video codecs
apt-get purge -y -q pulseaudio libasound2-plugins || true
apt-get autoremove -y -q --purge || true
sed -i 's/^#\? *AudioOutputMethod .*/AudioOutputMethod "alsa"/' /etc/speech-dispatcher/speechd.conf 2>/dev/null || true
apt-get clean; rm -rf /var/lib/apt/lists/*
EOF2
chroot "$CH" /bin/bash /tmp/extra.sh

# 3. TrimangeesOS Max itself
cp -r "$SRC/build/rootfs/." "$CH/"
mkdir -p "$CH/opt/trimangees"
rm -rf "$CH/opt/trimangees/system" "$CH/opt/trimangees/host"
cp -r "$SRC/system" "$CH/opt/trimangees/system"; cp -r "$SRC/host" "$CH/opt/trimangees/host"
rm -rf "$CH/opt/trimangees/electron"; mkdir -p "$CH/opt/trimangees/electron"; unzip -q "$ELECTRON_ZIP" -d "$CH/opt/trimangees/electron"
cp "$SRC/build/hooks/0900-trimangees.hook.chroot" "$CH/tmp/hook.sh"
chroot "$CH" /bin/sh /tmp/hook.sh
# the user "tri" is made here (Ubuntu has no live user-setup), and only our own .bash_profile starts X
cat > "$CH/tmp/user.sh" <<'EOF2'
set -e
for g in vboxsf netdev input render; do getent group $g >/dev/null || groupadd -f $g; done
id tri >/dev/null 2>&1 || useradd -m -u 1000 -s /bin/bash -c Trimangees -G audio,cdrom,dip,video,plugdev,netdev,sudo,vboxsf,input,render tri
passwd -d tri >/dev/null
echo 'tri ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/trimangees; chmod 440 /etc/sudoers.d/trimangees
printf '#!/bin/sh\nexec /opt/trimangees/session.sh\n' > /etc/skel/.xsession; chmod +x /etc/skel/.xsession
cp /etc/skel/.bash_profile /etc/skel/.xsession /home/tri/; cp -r /etc/skel/.config /home/tri/; chown -R tri:tri /home/tri
systemctl enable tri-datadisk.service
# live-config: keep hostname/locale/timezone, but not its user, sudo or startx parts
rm -f /lib/live/config/*user-setup* /lib/live/config/*sudo* /lib/live/config/*xinit* /lib/live/config/*login* /etc/profile.d/zz-live-config_xinit.sh
echo Asia/Kolkata > /etc/timezone
# let NetworkManager look after every network card (Ubuntu leaves them 'unmanaged' without netplan)
mkdir -p /etc/netplan /etc/NetworkManager/conf.d
printf 'network:\n  version: 2\n  renderer: NetworkManager\n' > /etc/netplan/01-network-manager-all.yaml; chmod 600 /etc/netplan/01-network-manager-all.yaml
: > /etc/NetworkManager/conf.d/10-globally-managed-devices.conf
printf '[main]\nplugins=keyfile\n[ifupdown]\nmanaged=true\n[device]\nwifi.scan-rand-mac-address=no\n' > /etc/NetworkManager/conf.d/20-trimangees.conf
systemctl enable NetworkManager >/dev/null 2>&1 || true
rm -f /usr/lib/systemd/system-generators/live-config-getty-generator /lib/systemd/system-generators/live-config-getty-generator
mkdir -p /etc/live/config.conf.d; printf 'LIVE_USERNAME="tri"\nLIVE_USER_FULLNAME="Trimangees"\nLIVE_HOSTNAME="trimangees"\n' > /etc/live/config.conf.d/trimangees.conf
EOF2
chroot "$CH" /bin/bash /tmp/user.sh
# quieter boot: no cursor blinking text, tidy issue file
echo 'kernel.printk = 3 3 3 3' > "$CH/etc/sysctl.d/20-quiet.conf"
chroot "$CH" update-initramfs -u -k all
# keep it small (the ISO must stay under 500 MB): English-only Electron, no huge font pack,
# and no GPU/TV/data-centre drivers that need firmware this ISO does not carry anyway
find "$CH/opt/trimangees/electron/locales" -name '*.pak' ! -name 'en-US.pak' ! -name 'en-GB.pak' -delete
rm -f "$CH/opt/trimangees/electron/LICENSES.chromium.html"
chroot "$CH" /bin/sh -c 'DEBIAN_FRONTEND=noninteractive apt-get purge -y -q fonts-noto-core >/dev/null 2>&1; apt-get autoremove -y -q >/dev/null 2>&1; fc-cache -f >/dev/null 2>&1' || true
# files nothing here uses: Ghostscript (pulled in by Openbox's image library), extra icon themes,
# the C preprocessor's 30 MB compiler part, and non-English locale sources
rm -rf "$CH"/usr/lib/x86_64-linux-gnu/libgs.so.10* "$CH"/usr/share/ghostscript "$CH"/usr/share/fonts/type1/urw-base35 "$CH"/usr/share/fonts/opentype/urw-base35 \
       "$CH"/usr/share/icons/Humanity "$CH"/usr/share/icons/Humanity-Dark "$CH"/usr/share/icons/ubuntu-mono-dark "$CH"/usr/share/icons/ubuntu-mono-light \
       "$CH"/usr/lib/gcc/x86_64-linux-gnu/13/cc1
find "$CH/usr/share/i18n/locales" -type f ! -name 'en_*' ! -name 'C' ! -name 'i18n*' ! -name 'iso14651_t1*' ! -name 'translit_*' ! -name 'POSIX' -delete 2>/dev/null || true
chroot "$CH" fc-cache -f >/dev/null 2>&1 || true
for KD in "$CH"/lib/modules/*; do
  rm -rf "$KD"/kernel/drivers/net/wireless "$KD"/kernel/net/wireless "$KD"/kernel/net/mac80211 "$KD"/kernel/drivers/bluetooth "$KD"/kernel/net/bluetooth \
         "$KD"/kernel/sound/soc "$KD"/kernel/drivers/hwmon "$KD"/kernel/drivers/mtd "$KD"/kernel/drivers/comedi "$KD"/kernel/zfs "$KD"/kernel/drivers/nfc "$KD"/kernel/net/nfc \
         "$KD"/kernel/drivers/thunderbolt "$KD"/kernel/drivers/fpga "$KD"/kernel/drivers/w1 "$KD"/kernel/drivers/leds "$KD"/kernel/drivers/net/wwan "$KD"/kernel/drivers/net/usb \
         "$KD"/kernel/drivers/net/ieee802154 "$KD"/kernel/net/ieee802154 "$KD"/kernel/drivers/media "$KD"/kernel/drivers/gpu/drm/i915
  # wired network: keep Intel (VirtualBox's default), AMD PCnet, Realtek and virtio; drop the rest
  find "$KD/kernel/drivers/net/ethernet" -mindepth 1 -maxdepth 1 -type d ! -name intel ! -name amd ! -name realtek -exec rm -rf {} + 2>/dev/null || true
done
for KD in "$CH"/lib/modules/*; do
  rm -rf "$KD"/kernel/drivers/gpu/drm/amd "$KD"/kernel/drivers/gpu/drm/nouveau "$KD"/kernel/drivers/gpu/drm/radeon "$KD"/kernel/drivers/gpu/drm/xe \
         "$KD"/kernel/drivers/media "$KD"/kernel/drivers/infiniband "$KD"/kernel/drivers/net/ethernet/mellanox "$KD"/kernel/drivers/scsi/qla2xxx "$KD"/kernel/drivers/scsi/lpfc \
         "$KD"/kernel/drivers/staging "$KD"/kernel/drivers/isdn "$KD"/kernel/drivers/net/can "$KD"/kernel/drivers/iio
  chroot "$CH" depmod -a "$(basename "$KD")"
done
chroot "$CH" update-initramfs -u -k all
rm -f "$CH/tmp/"*.sh

# 4. the live image
cp "$(ls "$CH"/boot/vmlinuz-* | head -1)" "$IMG/live/vmlinuz"
cp "$(ls "$CH"/boot/initrd.img-* | head -1)" "$IMG/live/initrd.img"
umount_all
# resolv.conf-fix: never ship the build machine's DNS servers; NetworkManager writes the real one
rm -f "$CH/etc/resolv.conf"; ln -s /run/NetworkManager/resolv.conf "$CH/etc/resolv.conf"
mkdir -p "$CH/etc/NetworkManager/conf.d"; printf '[main]\ndns=default\nrc-manager=symlink\n' > "$CH/etc/NetworkManager/conf.d/90-trimangees-dns.conf"
mksquashfs "$CH" "$IMG/live/filesystem.squashfs" -comp xz -Xbcj x86 -b 1M -noappend -e boot -wildcards -e 'var/cache/apt/*' -e 'tmp/*'
cat > "$IMG/boot/grub/grub.cfg" <<EOF
set timeout=3
set default=0
insmod all_video
set gfxpayload=keep
menuentry "TrimangeesOS Max $VERSION" {
  linux /live/vmlinuz boot=live components persistence quiet splash loglevel=3 live-config.hostname=trimangees live-config.timezone=Asia/Kolkata live-config.locales=en_US.UTF-8
  initrd /live/initrd.img
}
menuentry "TrimangeesOS Max $VERSION (safe graphics)" {
  linux /live/vmlinuz boot=live components persistence nomodeset live-config.hostname=trimangees live-config.timezone=Asia/Kolkata
  initrd /live/initrd.img
}
EOF
mkdir -p "$SRC/dist"
OUT="$SRC/dist/TrimangeesOS-Max-$VERSION.iso"
grub-mkrescue -o "$OUT" "$IMG" -- -volid TRIMANGEESOS_MAX
ls -lh "$OUT"
