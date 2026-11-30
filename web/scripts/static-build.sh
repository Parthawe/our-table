#!/usr/bin/env bash
# Static export for GitHub Pages: web/out/, served under /our-table.
#
# A static export can't contain route handlers that read requests, the proxy,
# or pages that need Claude, the MoMA token or local files. This moves those
# aside for the build and always puts them back, so it is safe to run locally too.
set -euo pipefail
cd "$(dirname "$0")/.."

server_only=(src/proxy.ts src/app/api src/app/live src/app/table-mode src/app/operator)
aside="$(mktemp -d "${TMPDIR:-/tmp}/our-table-static.XXXXXX")"

restore() {
  for path in "${server_only[@]}"; do
    if [ -e "$aside/$path" ]; then mkdir -p "$(dirname "$path")"; mv "$aside/$path" "$path"; fi
  done
  rmdir "$aside/src/app" "$aside/src" "$aside" 2>/dev/null || true
}
trap restore EXIT

for path in "${server_only[@]}"; do
  mkdir -p "$aside/$(dirname "$path")"
  mv "$path" "$aside/$path"
done

rm -rf out
OUR_TABLE_STATIC=1 NEXT_TELEMETRY_DISABLED=1 npx next build
