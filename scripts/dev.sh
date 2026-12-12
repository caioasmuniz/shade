#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f dist/share/glib-2.0/schemas/gschemas.compiled ]; then
  pnpm build
fi

export GSETTINGS_SCHEMA_DIR="$PWD/dist/share/glib-2.0/schemas"
export XDG_DATA_DIRS="$PWD/dist/share:${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"

if [ -z "${LD_PRELOAD:-}" ] && pkg-config --exists gtk4-layer-shell-0; then
  export LD_PRELOAD="$(pkg-config --variable=libdir gtk4-layer-shell-0)/libgtk4-layer-shell.so"
fi

if command -v gdbus >/dev/null 2>&1; then
  if gdbus call --session \
    --dest org.freedesktop.DBus \
    --object-path /org/freedesktop/DBus \
    --method org.freedesktop.DBus.NameHasOwner \
    com.caioasmuniz.shade_shell 2>/dev/null | grep -q true; then
    echo "warning: the installed shade-shell is running; stop it before pnpm dev" >&2
  fi
fi

exec gnim dev src/main.tsx "$@"
