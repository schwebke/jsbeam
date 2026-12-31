import * as React from "react"

import { commandOfKey, type Command } from "@/app/commands"

/** They stay in the document for a moment while they fade out. */
const OPEN_OVERLAYS =
  ":is([role=dialog], [role=alertdialog], [role=menu])[data-open]"

/** Escape and the keyboard shortcuts, except while a dialog or menu is open. */
export function useShortcuts(
  onCommand: (command: Command) => void,
  onEscape: () => void
): void {
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const command = commandOfKey(event)
      if (command === "save") {
        // Otherwise the browser saves the page, also from within a dialog
        event.preventDefault()
      }
      if (document.querySelector(OPEN_OVERLAYS) !== null) {
        return
      }
      if (command !== null) {
        event.preventDefault()
        onCommand(command)
      } else if (event.key === "Escape") {
        onEscape()
      }
    }
    // Before the dialog or menu handles the key, and is gone
    window.addEventListener("keydown", handleKeyDown, { capture: true })
    return () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true })
  }, [onCommand, onEscape])
}
