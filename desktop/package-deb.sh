#!/usr/bin/env bash
# Build an unsigned .deb from the same audited assets as the normal desktop
# build. Do not copy working or staging directories into the package.
set -euo pipefail
cd -- "$(dirname -- "$0")/.."
umask 022
arch=$(dpkg --print-architecture)
if [[ "$arch" != amd64 || "$(uname -m)" != x86_64 ]]; then
  echo "当前 Linux 包只支持 x86-64 原生构建。" >&2
  exit 1
fi
version=$(node -p "require('./package.json').version")
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo '请使用正式版本号。' >&2; exit 1; }
tauri_version=$(node -p "require('./desktop/tauri.conf.json').version")
if [[ "$version" != "$tauri_version" ]]; then
  echo 'Tauri 与 Web 版本号不符。' >&2
  exit 1
fi
grep -Fxq "version = \"$version\"" desktop/Cargo.toml || { echo 'Rust 与 Web 版本号不符。' >&2; exit 1; }

node build.mjs --desktop
export CARGO_PROFILE_RELEASE_STRIP=symbols
export RUSTFLAGS="${RUSTFLAGS:+$RUSTFLAGS }--remap-path-prefix=$HOME=/builder --remap-path-prefix=$PWD=/src/florafold"
cargo build --release --locked --manifest-path desktop/Cargo.toml
binary="${CARGO_TARGET_DIR:-desktop/target}/release/florafold-desktop"
# Some SDKs embed their build-only pkg-config prefix into x11-dl.
# Refuse to ship worktree or home paths even in an otherwise stripped ELF.
if LC_ALL=C grep -aFq -e "$PWD/" -e "$HOME/" "$binary"; then
  echo '程序含本机构建路径。请检查 Rust 路径映射和 X11 的 pkg-config 运行库目录。' >&2
  exit 1
fi
dest="$PWD/dist/linux"
mkdir -p "$dest"
scratch=$(mktemp -d "$dest/.package-XXXXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
root="$scratch/debian/florafold"
install -Dm755 "$binary" "$root/usr/bin/florafold"
install -Dm644 desktop/florafold.desktop "$root/usr/share/applications/florafold.desktop"
install -Dm644 desktop/icons/icon.png "$root/usr/share/icons/hicolor/128x128/apps/florafold.png"
install -Dm644 desktop/README.md "$root/usr/share/doc/florafold/README.md"
desktop-file-validate "$root/usr/share/applications/florafold.desktop"
cd -- "$scratch"
cat > debian/control <<'CONTROL'
Source: florafold
Section: graphics
Maintainer: FloraFold contributors <noreply@users.noreply.github.com>

Package: florafold
Architecture: amd64
Description: FloraFold offline 3D flower studio
CONTROL
mkdir -m 755 "$root/DEBIAN"
deps=$(dpkg-shlibdeps -O -e"debian/florafold/usr/bin/florafold")
deps=${deps#shlibs:Depends=}
[[ "$deps" == *libwebkit2gtk-4.1-0* && "$deps" == *libgtk-3-* ]] || exit 1
cat > "$root/DEBIAN/control" <<CONTROL
Package: florafold
Version: $version
Section: graphics
Priority: optional
Architecture: $arch
Maintainer: FloraFold contributors <noreply@users.noreply.github.com>
Installed-Size: $(du -sk "$root/usr" | cut -f1)
Depends: $deps
Homepage: https://github.com/CharlesKeeling65/FloraFold
Description: FloraFold offline 3D flower studio
 Arrange flowers, adjust bloom and wrapping, save editable projects and
 export photographs. Requires a graphical desktop with WebGL 2.
CONTROL
deb="florafold_${version}_${arch}.deb"
dpkg-deb --root-owner-group -Zxz -z4 --build "$root" "$dest/$deb"
cd -- "$dest"
sha256sum "$deb" > "$deb.sha256"
echo "$dest/$deb"
