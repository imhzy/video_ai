#!/usr/bin/env bash
# Idempotent Linux setup for this video workspace.
# Installs ffmpeg, a Python venv, and the HyperFrames CLI onto the default PATH.
set -euo pipefail

cd "$(dirname "$0")/.."

export DEBIAN_FRONTEND=noninteractive
if [ "$(id -u)" -eq 0 ]; then
  SUDO=""
else
  SUDO="sudo"
fi

if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
  $SUDO apt-get update
  $SUDO apt-get install -y ffmpeg
fi

if ! python3 -c 'import ensurepip' >/dev/null 2>&1; then
  $SUDO apt-get update
  $SUDO apt-get install -y python3-venv python3-pip
fi

if ! command -v hyperframes >/dev/null 2>&1; then
  $SUDO env "PATH=$PATH" npm install -g --allow-scripts=esbuild hyperframes
fi

if [ ! -x .venv/bin/python ]; then
  rm -rf .venv
  python3 -m venv .venv
fi
.venv/bin/pip install -r requirements.txt

printf 'export HYPERFRAMES_PYTHON="%s"\n' "$(pwd)/.venv/bin/python" | $SUDO tee /etc/profile.d/hyperframes-python.sh >/dev/null

HF_BIN="$(command -v hyperframes)"
if [ -n "$HF_BIN" ] && [ ! -e /usr/local/bin/hyperframes ]; then
  $SUDO ln -sfn "$HF_BIN" /usr/local/bin/hyperframes
fi

hyperframes browser ensure || true
hyperframes doctor --json | node -e 'const s=require("fs").readFileSync(0,"utf8"); const d=JSON.parse(s.slice(s.indexOf("{"))); if(!d.ok){console.error(s); process.exit(1)}'
