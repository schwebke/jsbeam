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

# Models for the text and HTML output
output_models=(ebbeam-hinges example-tutorial1 mixed-frame-loaded truss)

mkdir -p results
rm -f results/*.json results/*.txt results/*.html

# Numbers in text and HTML follow the system language
export JAVA_TOOL_OPTIONS="-Duser.language=en -Duser.country=US"

# Prints the arguments of one JBeam call per line
calls() {
    for model in models/*.json; do
        name=$(basename "$model" .json)
        echo "-f json -a static -o results/$name.static.json $model"
    done
    for name in "${modal_models[@]}"; do
        echo "-f json -a modal -o results/$name.modal.json models/$name.json"
    done
    for name in "${output_models[@]}"; do
        echo "-f text -o results/$name.labeled.txt models/$name.json"
        echo "-f text --show-all -o results/$name.all.txt models/$name.json"
        echo "-f html -o results/$name.labeled.html models/$name.json"
        echo "-f html --show-all -o results/$name.all.html models/$name.json"
    done
}

# Four calls at a time. Fails if one of them does.
calls | xargs -P 4 -L 1 "$jbeam_cli" > /dev/null
