#!/bin/bash
# Creates the reference results with JBeam. See README.md in this directory.
set -euo pipefail

if [ $# -ne 1 ]; then
    echo "Usage: $0 JBEAM_DIRECTORY" >&2
    exit 1
fi

jbeam_cli="$1/jbeam-cli"
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
if [[ "$jbeam_cli" != /* ]]; then
    jbeam_cli="$OLDPWD/$jbeam_cli"
fi

# Models for modal analysis. README.md explains why the others are left out.
modal_models=(coinciding-frequencies example-frame mixed-frame truss)

mkdir -p results
rm -f results/*.json

for model in models/*.json; do
    name=$(basename "$model" .json)
    "$jbeam_cli" -f json -a static -o "results/$name.static.json" "$model" > /dev/null
done

for name in "${modal_models[@]}"; do
    "$jbeam_cli" -f json -a modal -o "results/$name.modal.json" "models/$name.json" > /dev/null
done
