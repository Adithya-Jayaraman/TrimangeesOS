#!/bin/bash
# TrimangeesOS Max graphical session (runs as user "tri" inside X)
xset s off -dpms s noblank 2>/dev/null

# wait for the system server (it also mounts the pendrive)
for i in $(seq 1 120); do curl -s -o /dev/null http://127.0.0.1:7777/api/status && break; sleep 0.5; done

# screen size: the one chosen in Settings, otherwise the biggest common one that works
OUT=$(xrandr | awk '/ connected/{print $1; exit}')
SAVED=$(sed -n 's/.*"resolution": *"\([0-9]*x[0-9]*\)".*/\1/p' /mnt/trimangees/TrimangeesOS-Max/.machine.json 2>/dev/null)
for m in $SAVED 1920x1080 1600x900 1366x768 1280x800 1280x720; do
  xrandr --output "$OUT" --mode "$m" 2>/dev/null && break
done

# a small window manager for Chrome and Windows programs (the TrimangeesOS desktop stays underneath)
[ -f "$HOME/.config/openbox/rc.xml" ] || { mkdir -p "$HOME/.config/openbox"; cp /etc/skel/.config/openbox/rc.xml "$HOME/.config/openbox/"; }
openbox --config-file "$HOME/.config/openbox/rc.xml" &
sleep 1

# the desktop; if it ever closes or crashes it comes straight back
while true; do
  /opt/trimangees/electron/electron --no-sandbox --class=trimangeesos-max-host /opt/trimangees/host
  sleep 1
done
