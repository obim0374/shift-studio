#!/bin/zsh
cd -- "$(dirname -- "$0")"
if ! command -v node >/dev/null; then
  echo "Install Node.js first from https://nodejs.org/"
  read -r "?Press Enter to close."
  exit 1
fi
node server.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null' EXIT INT TERM
for i in {1..25}; do
  if curl -fsS http://127.0.0.1:8765/ >/dev/null 2>&1; then
    open http://127.0.0.1:8765/
    break
  fi
  sleep .2
done
wait "$pid"
