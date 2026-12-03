#!/bin/bash
set -euo pipefail

if [[ $(uname -s) != Darwin || $(uname -m) != arm64 ]]; then
  echo 'This setup has been tested on Apple Silicon macOS.' >&2
  exit 1
fi

patch_dir=$(cd "$(dirname "$0")" && pwd)
base="${1:-$HOME/.local/share/orca-csharp/netcoredbg}"
dest="$HOME/.local/share/orca-csharp/netcoredbg-hotreload"
if [[ ! -x "$base/netcoredbg" ]] || ! "$base/netcoredbg" --version | grep -q '9744e1f'; then
  echo 'Supply the directory containing the official NetCoreDbg 3.2.0-1092 macOS ARM64 release.' >&2
  exit 1
fi
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git clone --quiet --depth 1 --branch 3.2.0-1092 https://github.com/Samsung/netcoredbg.git "$work/debugger"
git clone --quiet --depth 1 --filter=blob:none --sparse --branch v10.0.11 https://github.com/dotnet/runtime.git "$work/runtime"
[[ $(git -C "$work/debugger" rev-parse HEAD) == 9744e1f051866215611b8440c638042aa2aa2f72 ]]
[[ $(git -C "$work/runtime" rev-parse HEAD) == 79d0c463f1b55624c874a11585f7e47731e8d675 ]]
git -C "$work/runtime" sparse-checkout set eng src/coreclr/inc src/coreclr/pal src/coreclr/debug/inc src/coreclr/hosts src/native/minipal
git -C "$work/debugger" apply "$patch_dir/hot-reload.patch"

cmake -S "$work/debugger" -B "$work/build" -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_POLICY_VERSION_MINIMUM=3.5 -DBUILD_MANAGED=OFF \
  -DCORECLR_DIR="$work/runtime/src/coreclr" -DDBGSHIM_DIR="$base" \
  -DNCDB_DOTNET_STARTUP_HOOK="$dest/ncdbhook.dll"
cmake --build "$work/build" --parallel "$(sysctl -n hw.activecpu)"
dotnet publish "$work/debugger/src/ncdbhook/ncdbhook.csproj" -c Debug \
  -p:NCDB_HOOK_TargetFramework=net10.0 -o "$work/hook"

mkdir -p "$dest"
cp "$work/debugger/LICENSE" "$dest/NetCoreDbg-LICENSE"
cp "$base/"*.dll "$base/libdbgshim.dylib" "$work/hook/ncdbhook.dll" "$work/hook/ncdbhook.pdb" "$dest/"
install -m 755 "$work/build/src/netcoredbg" "$dest/netcoredbg.new"
mv "$dest/netcoredbg.new" "$dest/netcoredbg"
echo "Installed $dest/netcoredbg"
