#!/bin/sh
# Takes the manual's screenshots in one language, light and dark. Needs agent-browser
# (https://github.com/vercel-labs/agent-browser) and a running `npm run dev`.
#
#   manual/screenshots.sh en [http://localhost:5173/]
set -eu
language=${1:?language is missing}
url=${2:-http://localhost:5173/}
folder=$(cd "$(dirname "$0")" && pwd)
images=$folder/$language/images
mkdir -p "$images"

case $language in
  de) example=Beispiel others="'Dachbinder', 'Rahmen'" ;;
  *) example=example others="'frame', 'roof truss'" ;;
esac

export AGENT_BROWSER_DEFAULT_TIMEOUT=5000

browser() {
  agent-browser --session jsbeam-manual "$@" >/dev/null
}
trap 'browser close' EXIT

# Commands are chosen by their position, as their names depend on the language
menu_item() {
  browser click "[role=menubar] > :nth-child($1)"
  browser wait "[role=menu]"
  browser eval "[...document.querySelectorAll('[role=menu] [role^=menuitem]')][$2].click()"
  browser wait 300
}

take_all() {
  theme=$1
  suffix=$2
  browser set viewport 1040 600 2
  browser open "$url"
  # The example, as if it had been stored before
  browser eval "
    const model = JSON.stringify($(cat "$folder/models/example.json"))
    const savedAt = new Date(2026, 11, 31, 12).toISOString()
    localStorage.clear()
    localStorage.setItem('language', '$language')
    localStorage.setItem('theme', '$theme')
    for (const name of ['$example', $others]) {
      localStorage.setItem('stored-model:' + name, JSON.stringify({ savedAt, model }))
    }
    localStorage.setItem('current-work', JSON.stringify(
      { modelName: '$example', isStored: true, hasUnsavedChanges: false, model }))
  "
  browser reload
  browser wait canvas

  menu_item 3 7 # show all, which puts the beam in the middle
  menu_item 6 0 # calculate static
  browser wait 500
  menu_item 6 2 # hide displacement
  menu_item 6 3 # show moment
  browser mouse move 700 400
  browser wait 300
  browser screenshot "$images/app$suffix.png"

  browser click "[role=toolbar] button[aria-label]:has(.lucide-info)"
  browser set viewport 1040 900 2
  menu_item 3 7
  browser click canvas
  browser wait "[role=dialog]"
  # It would show at the edges of the dialog
  browser eval "document.querySelector('canvas').style.visibility = 'hidden'"
  browser wait 300
  browser screenshot "[role=dialog]" "$images/info$suffix.png"
  browser press Escape

  menu_item 1 1 # open
  browser wait "[role=dialog]"
  browser wait 300
  browser screenshot "[role=dialog]" "$images/stored-models$suffix.png"
}

take_all light ''
take_all dark -dark
