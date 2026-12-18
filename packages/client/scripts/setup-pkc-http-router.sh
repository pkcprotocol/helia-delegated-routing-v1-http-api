#!/usr/bin/env bash
# Fetches pkc-http-router at the commit the interop test is pinned to and builds it in .tmp/pkc-http-router.
# Bump PKC_HTTP_ROUTER_COMMIT to test against a newer router. pkc-http-router needs Node 24.
set -euo pipefail
PKC_HTTP_ROUTER_COMMIT="925af8be56fcb41c9e9856018e93e69eac79cf9a"
dir="$(cd "$(dirname "$0")/.." && pwd)/.tmp/pkc-http-router"
if [ ! -d "$dir/.git" ]; then
  git clone --quiet https://github.com/pkcprotocol/pkc-http-router.git "$dir"
fi
cd "$dir"
if [ "$(git rev-parse HEAD)" != "$PKC_HTTP_ROUTER_COMMIT" ]; then
  git fetch --quiet origin
  git checkout --quiet "$PKC_HTTP_ROUTER_COMMIT"
fi
if [ ! -f dist/bin/www.js ] || [ "$(cat .built-commit 2>/dev/null)" != "$PKC_HTTP_ROUTER_COMMIT" ]; then
  npm ci --no-audit --no-fund --ignore-scripts
  npm run build
  echo "$PKC_HTTP_ROUTER_COMMIT" > .built-commit
fi
echo "pkc-http-router $PKC_HTTP_ROUTER_COMMIT built in $dir"
