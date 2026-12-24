#!/usr/bin/env bash
# Place beside the FloraFold binary, or run in a development checkout.
set -euo pipefail
here="$(cd -- "$(dirname -- "$0")" && pwd)"
binary="$here/FloraFold"
if [[ ! -x "$binary" ]]; then
  binary="${CARGO_TARGET_DIR:-$here/target}/debug/florafold-desktop"
fi
if [[ ! -x "$binary" ]]; then
  echo '未找到工作室。请将 FloraFold 可执行文件与此脚本放在一起，或先执行 npm run build:desktop。' >&2
  exit 1
fi
if [[ -z "${DISPLAY:-}" && -z "${WAYLAND_DISPLAY:-}" ]]; then
  echo '请在 Linux 图形桌面中启动工作室。' >&2
  exit 1
fi
if [[ "${1:-}" == --software ]]; then
  export WEBKIT_DISABLE_DMABUF_RENDERER=1 LIBGL_ALWAYS_SOFTWARE=1
  shift
fi
exec "$binary" "$@"
