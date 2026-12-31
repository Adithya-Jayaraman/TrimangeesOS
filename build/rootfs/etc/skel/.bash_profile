# Start the TrimangeesOS Max desktop on the first screen
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  exec startx /opt/trimangees/session.sh -- -nolisten tcp vt1 > /tmp/trimangees-x.log 2>&1
fi
