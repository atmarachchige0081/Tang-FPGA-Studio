#!/usr/bin/env bash
set -euo pipefail

image=$(realpath "$1")
echo "Starting offline smoke for $(basename "$image") at $(date -u +%T) UTC" >&2
if ldconfig -p | grep -q 'libwebkit2gtk-4.1.so.0'; then
  echo 'Smoke host unexpectedly has WebKitGTK 4.1 installed' >&2
  exit 1
fi

scratch=$(mktemp -d)
cd "$scratch"
echo 'Extracting AppImage to inspect bundled runtime...' >&2
timeout 120 "$image" --appimage-extract >/dev/null
echo 'AppImage extraction completed.' >&2
appdir="$scratch/squashfs-root"
for name in libwebkit2gtk-4.1.so.0 libjavascriptcoregtk-4.1.so.0 WebKitNetworkProcess WebKitWebProcess libwebkit2gtkinjectedbundle.so; do
  if ! find "$appdir/usr" -name "$name" -print -quit | grep -q .; then
    echo "Missing bundled WebKit runtime component: $name" >&2
    exit 1
  fi
done
echo 'Bundled WebKit runtime components are present.' >&2

echo "Smoke host: $(lsb_release -ds 2>/dev/null || echo 'Ubuntu 22.04'), $(ldd --version | head -n 1)"
echo 'WebKitGTK 4.1: absent on host; bundled in AppImage'
Xvfb :99 -screen 0 1600x1200x24 -nolisten tcp >"$scratch/xvfb.log" 2>&1 &
xvfb_pid=$!
export DISPLAY=:99
sleep 2
if ! kill -0 "$xvfb_pid" 2>/dev/null; then
  echo 'Virtual display did not start:' >&2
  tail -n 100 "$scratch/xvfb.log" >&2
  exit 1
fi
echo 'Virtual display started.' >&2
export APPIMAGE_EXTRACT_AND_RUN=1
export LIBGL_ALWAYS_SOFTWARE=1
export WEBKIT_DISABLE_DMABUF_RENDERER=1
dbus-run-session -- "$image" >"$scratch/app.log" 2>&1 &
app_pid=$!
echo "Launched AppImage process $app_pid; waiting for main window..." >&2
trap 'kill "$app_pid" "$xvfb_pid" 2>/dev/null || true' EXIT

for ((attempt=0; attempt<90; attempt++)); do
  if ! kill -0 "$app_pid" 2>/dev/null; then
    echo 'AppImage exited before its main window appeared:' >&2
    tail -n 100 "$scratch/app.log" >&2
    exit 1
  fi
  while read -r window; do
    [[ -n "$window" ]] || continue
    geometry=$(xdotool getwindowgeometry --shell "$window" 2>/dev/null || true)
    width=$(sed -n 's/^WIDTH=//p' <<<"$geometry")
    height=$(sed -n 's/^HEIGHT=//p' <<<"$geometry")
    if [[ "$width" =~ ^[0-9]+$ && "$height" =~ ^[0-9]+$ ]] && (( width >= 900 && height >= 620 )); then
      echo "PASS: offline AppImage main window ${width}x${height} is visible"
      exit 0
    fi
  done < <(xdotool search --onlyvisible --name 'Tang FPGA Studio' 2>/dev/null || true)
  sleep 1
done
echo 'AppImage main window did not appear within 90 seconds:' >&2
tail -n 100 "$scratch/app.log" >&2
exit 1
