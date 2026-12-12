#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

pnpm types
pnpm check
pnpm lint
pnpm build
glib-compile-schemas --strict --dry-run dist/share/glib-2.0/schemas

if ! command -v nix >/dev/null 2>&1; then
  exit 0
fi

nix build .# -L

if [ "${SHADE_SKIP_VM:-0}" = "1" ]; then
  echo "SHADE_SKIP_VM=1: skipping the NixOS VM smoke test" >&2
  exit 0
fi

system="${SHADE_SYSTEM:-x86_64-linux}"
nix build ".#checks.${system}.shade-vm" -L --keep-failed
