#!/bin/bash
# Builds the PC edition: TrimangeesOS-Max-<version>-PC.iso — for booting real computers from a USB stick (Rufus).
# Differences from the VirtualBox ISO:
#   - newest Ubuntu 24.04 kernel (HWE) with every driver: Intel/AMD/NVIDIA graphics, Wi-Fi, Bluetooth, laptop sound
#   - firmware for home PCs (data-centre / phone firmware left out), Intel SOF sound firmware, PulseAudio
#   - Secure Boot: Ubuntu's Microsoft-signed shim + signed GRUB, signed kernel
#   - BIOS and UEFI boot, works as a Rufus "ISO image mode" stick with a persistent partition
# Usage (root, Ubuntu): REUSE=1 build/build-iso-ubuntu.sh first (makes the base), then this script.
set -euo pipefail
SRC=$(cd "$(dirname "$0")/.." && pwd)
VERSION=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$SRC/system/version.json")
BASE=${BASE:-/tmp/triiso/chroot}          # the VirtualBox build's system
W=${WORK:-/tmp/tripc}; CH=$W/chroot; IMG=$W/image
echo ">>> TrimangeesOS Max $VERSION — PC edition"
umount_all() { for m in dev/pts dev proc sys run; do umount -lf "$CH/$m" 2>/dev/null || true; done; }
trap umount_all EXIT
umount_all

# 1. start from a copy of the VirtualBox system (unless a PC system was already prepared)
if [ ! -f "$CH/.tri-pc" ]; then
  rm -rf "$CH"; mkdir -p "$W"; cp -a "$BASE" "$CH"
fi
for m in dev dev/pts proc sys run; do mount --bind "/$m" "$CH/$m"; done
cp /etc/resolv.conf "$CH/etc/resolv.conf" 2>/dev/null || true

# 2. kernel, drivers, firmware, sound, Wi-Fi, Secure Boot parts
if [ ! -f "$CH/.tri-pc" ]; then
cat > "$CH/tmp/pc.sh" <<'EOF'
set -e
export DEBIAN_FRONTEND=noninteractive LANG=C.UTF-8
apt-get update -q
HWE=$(apt-cache depends linux-image-generic-hwe-24.04 | awk '/Depends: linux-image-[0-9]/{print $2; exit}' | sed 's/linux-image-//')
EXTRA=$(apt-cache show linux-modules-extra-$HWE >/dev/null 2>&1 && echo linux-modules-extra-$HWE || true)
apt-get install -y -q --no-install-recommends $EXTRA linux-image-$HWE linux-modules-$HWE linux-firmware \
  firmware-sof-signed alsa-ucm-conf pulseaudio libasound2-plugins wpasupplicant wireless-regdb iw rfkill \
  shim-signed grub-efi-amd64-signed grub-pc-bin grub-efi-amd64-bin libgl1-mesa-dri libegl-mesa0 brightnessctl acpid upower
for k in $(ls /lib/modules | grep -v "$HWE" || true); do apt-get purge -y -q linux-image-$k linux-modules-$k linux-modules-extra-$k || true; rm -rf /lib/modules/$k; done
sed -i 's/^#\? *AudioOutputMethod .*/AudioOutputMethod "pulse"/' /etc/speech-dispatcher/speechd.conf 2>/dev/null || true
apt-get clean; rm -rf /var/lib/apt/lists/*
EOF
chroot "$CH" /bin/bash /tmp/pc.sh
# firmware nobody has at home: data-centre network cards, phone chips; and old Intel Wi-Fi versions the kernel never loads
F="$CH/lib/firmware"
rm -rf "$F"/mellanox "$F"/mrvl/prestera "$F"/qcom "$F"/qed "$F"/netronome "$F"/dpaa2 "$F"/cxgb4 "$F"/bnx2x "$F"/liquidio "$F"/asihpi "$F"/vxge "$F"/phanfw.bin.zst
python3 - "$F/intel/iwlwifi" <<'EOF'
import os,re,sys,collections
d=sys.argv[1]; g=collections.defaultdict(list)
for f in os.listdir(d):
    m=re.match(r'(.+)-c?(\d+)\.ucode(\.zst)?$',f)
    if m: g[m.group(1)].append((int(m.group(2)),f))
for v in g.values():
    v.sort(reverse=True)
    for _,f in v[2:]: os.remove(os.path.join(d,f))
EOF
find "$F" -xtype l -delete
touch "$CH/.tri-pc"
fi

# 3. the small start-up image only needs what finds the USB stick; graphics, Wi-Fi and sound load afterwards
cat > "$CH/etc/initramfs-tools/hooks/zz-trimangees-small" <<'EOF'
#!/bin/sh
[ "$1" = prereqs ] && exit 0
rm -rf "${DESTDIR}/usr/lib/firmware" "${DESTDIR}/lib/firmware"
for k in "${DESTDIR}"/usr/lib/modules/* "${DESTDIR}"/lib/modules/*; do
  [ -d "$k/kernel" ] || continue
  rm -rf "$k/kernel/drivers/gpu/drm/amd" "$k/kernel/drivers/gpu/drm/i915" "$k/kernel/drivers/gpu/drm/xe" "$k/kernel/drivers/gpu/drm/nouveau" \
         "$k/kernel/drivers/gpu/drm/radeon" "$k/kernel/drivers/net/wireless" "$k/kernel/sound" "$k/kernel/drivers/media" "$k/kernel/drivers/bluetooth" \
         "$k/kernel/drivers/infiniband" "$k/kernel/drivers/net/ethernet"
done
EOF
chmod +x "$CH/etc/initramfs-tools/hooks/zz-trimangees-small"

# 4. TrimangeesOS itself (newest), and PC settings
rm -rf "$CH/opt/trimangees/system" "$CH/opt/trimangees/host"
cp -r "$SRC/system" "$CH/opt/trimangees/system"; cp -r "$SRC/host" "$CH/opt/trimangees/host"
cp -r "$SRC/build/rootfs/." "$CH/"
cp /etc/skel/.bash_profile /dev/null 2>&1 || true
chroot "$CH" /bin/sh -c 'cp /etc/skel/.bash_profile /home/tri/ 2>/dev/null; cp -r /etc/skel/.config /home/tri/ 2>/dev/null; chown -R tri:tri /home/tri'
echo "TrimangeesOS Max $VERSION PC edition" > "$CH/etc/trimangees-edition"
# write the newest desktop start-up script and sound settings now (the same thing an update does at first start)
chroot "$CH" /usr/bin/env TRI_BUILD=1 /usr/bin/node -e "require('/opt/trimangees/system/server/isotweaks.js')()" || true
# lid closed = sleep, power button = shut down
mkdir -p "$CH/etc/systemd/logind.conf.d"; printf '[Login]\nHandleLidSwitch=suspend\nHandlePowerKey=poweroff\n' > "$CH/etc/systemd/logind.conf.d/trimangees.conf"
for KD in "$CH"/lib/modules/*; do
  rm -rf "$KD"/kernel/drivers/infiniband "$KD"/kernel/drivers/net/ethernet/mellanox "$KD"/kernel/drivers/scsi/qla2xxx "$KD"/kernel/drivers/scsi/lpfc "$KD"/kernel/drivers/isdn
  chroot "$CH" depmod -a "$(basename "$KD")"
done
chroot "$CH" update-initramfs -c -k all 2>/dev/null || chroot "$CH" update-initramfs -u -k all
rm -f "$CH/tmp/"*.sh "$CH"/boot/initrd.img.old "$CH"/boot/vmlinuz.old

# 5. the live image
if [ "${ASSEMBLE_ONLY:-0}" != 1 ]; then
rm -rf "$IMG"; mkdir -p "$IMG/live" "$IMG/boot/grub/i386-pc" "$IMG/EFI/BOOT" "$IMG/.disk"
cp "$(ls "$CH"/boot/vmlinuz-* | head -1)" "$IMG/live/vmlinuz"
cp "$(ls "$CH"/boot/initrd.img-* | head -1)" "$IMG/live/initrd.img"
umount_all
# resolv.conf-fix: never ship the build machine's DNS servers; NetworkManager writes the real one
rm -f "$CH/etc/resolv.conf"; ln -s /run/NetworkManager/resolv.conf "$CH/etc/resolv.conf"
mkdir -p "$CH/etc/NetworkManager/conf.d"; printf '[main]\ndns=default\nrc-manager=symlink\n' > "$CH/etc/NetworkManager/conf.d/90-trimangees-dns.conf"
mksquashfs "$CH" "$IMG/live/filesystem.squashfs" -comp xz -Xbcj x86 -b 1M -noappend -e boot -wildcards -e 'var/cache/apt/*' -e 'tmp/*' -e '.tri-pc'
fi
echo "TrimangeesOS Max $VERSION PC edition" > "$IMG/.disk/info"
cat > "$IMG/boot/grub/grub.cfg" <<EOF
set timeout=4
set default=0
menuentry "TrimangeesOS Max $VERSION" {
  linux /live/vmlinuz boot=live components persistence quiet splash loglevel=3 live-config.hostname=trimangees live-config.timezone=Asia/Kolkata live-config.locales=en_US.UTF-8
  initrd /live/initrd.img
}
menuentry "TrimangeesOS Max $VERSION (safe graphics)" {
  linux /live/vmlinuz boot=live components persistence nomodeset live-config.hostname=trimangees live-config.timezone=Asia/Kolkata
  initrd /live/initrd.img
}
menuentry "TrimangeesOS Max $VERSION (fresh start, nothing saved)" {
  linux /live/vmlinuz boot=live components quiet splash loglevel=3 live-config.hostname=trimangees live-config.timezone=Asia/Kolkata
  initrd /live/initrd.img
}
EOF
cp "$IMG/boot/grub/grub.cfg" "$IMG/EFI/BOOT/grub.cfg"
# UEFI + Secure Boot: shim (signed by Microsoft) -> GRUB (signed by Canonical) -> kernel (signed)
SHIM="$CH/usr/lib/shim/shimx64.efi.signed.latest"; [ -f "$SHIM" ] || SHIM="$CH/usr/lib/shim/shimx64.efi.dualsigned"
cp "$SHIM" "$IMG/EFI/BOOT/BOOTX64.EFI"
cp "$CH/usr/lib/grub/x86_64-efi-signed/gcdx64.efi.signed" "$IMG/EFI/BOOT/grubx64.efi"
cp "$CH/usr/lib/shim/mmx64.efi" "$IMG/EFI/BOOT/mmx64.efi"
EFIIMG=$W/efi.img; rm -f "$EFIIMG"
mkfs.msdos -C "$EFIIMG" 8192 >/dev/null
mmd -i "$EFIIMG" ::/EFI ::/EFI/BOOT
mcopy -i "$EFIIMG" "$IMG/EFI/BOOT/BOOTX64.EFI" "$IMG/EFI/BOOT/grubx64.efi" "$IMG/EFI/BOOT/mmx64.efi" "$IMG/EFI/BOOT/grub.cfg" ::/EFI/BOOT/
# BIOS: GRUB from El Torito (CD) and from the hybrid MBR (USB written in DD mode)
cp "$CH"/usr/lib/grub/i386-pc/*.mod "$CH"/usr/lib/grub/i386-pc/*.lst "$IMG/boot/grub/i386-pc/"
grub-mkimage -d "$CH/usr/lib/grub/i386-pc" -O i386-pc-eltorito -o "$IMG/boot/grub/i386-pc/eltorito.img" -p /boot/grub \
  biosdisk iso9660 part_msdos part_gpt fat normal configfile linux search search_label search_fs_file echo test all_video gfxterm
mkdir -p "$SRC/dist"; OUT="$SRC/dist/TrimangeesOS-Max-$VERSION-PC.iso"
xorriso -as mkisofs -r -V TRIMANGEESOS_MAX -J -joliet-long -l -iso-level 3 \
  --grub2-mbr "$CH/usr/lib/grub/i386-pc/boot_hybrid.img" -partition_offset 16 --mbr-force-bootable \
  -append_partition 2 0xEF "$EFIIMG" -appended_part_as_gpt \
  -c boot/boot.cat -b boot/grub/i386-pc/eltorito.img -no-emul-boot -boot-load-size 4 -boot-info-table --grub2-boot-info \
  -eltorito-alt-boot -e '--interval:appended_partition_2:all::' -no-emul-boot \
  -o "$OUT" "$IMG"
ls -lh "$OUT"
