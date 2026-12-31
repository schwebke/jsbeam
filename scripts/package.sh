#!/bin/bash
# Packs dist/ into release/jsbeam-<version>.tar.xz and .zip. Run by "npm run package".
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
name="jsbeam-$(node -p 'require("./package.json").version')"

rm -rf release
mkdir -p "release/$name"
cp -r dist/. "release/$name"
cp LICENSE "release/$name/LICENSE.txt"
cp node_modules/@fontsource-variable/inter/LICENSE "release/$name/LICENSE-Inter.txt"

cd release
# The same source gives the same archive, whoever builds it
time=$(git log -1 --format=%ct)
find "$name" -exec touch -h -d "@$time" {} +
chmod -R u=rwX,go=rX "$name"
tar --sort=name --owner=0 --group=0 --numeric-owner -cJf "$name.tar.xz" "$name"
find "$name" | LC_ALL=C sort | TZ=UTC zip -qX "$name.zip" -@
rm -r "$name"
ls -l
