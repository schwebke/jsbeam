/** Everything the menu and the toolbar offer. */
export type Command =
  // File
  | "new"
  | "open"
  | "upload"
  | "save"
  | "save-as"
  | "download-json"
  | "download-json-gz"
  // Edit
  | "undo"
  | "redo"
  | "select"
  | "info"
  | "select-window"
  | "properties"
  | "move"
  | "delete"
  // Preferences
  | "sectional-values"
  | "snap-and-grid"
  | "view"
  | "zoom-in"
  | "zoom-out"
  | "pan"
  | "zoom-window"
  | "show-all"
  | "show-names"
  // Node
  | "node-free"
  | "node-x"
  | "node-z"
  | "node-xz"
  | "node-r"
  | "node-rx"
  | "node-rz"
  | "node-rxz"
  // Element
  | "truss"
  | "ebbeam"
  | "ebsbeam"
  // Results
  | "calculate-static"
  | "calculate-modal"
  | "show-displacement"
  | "show-moment"
  | "show-normal-force"
  | "show-shear-force"
  | "next-mode"
  | "previous-mode"
  | "animate-mode"
  | "write-text"
  | "write-html"
  // Help
  | "manual"
  | "about"

/** Shown, but disabled until they are implemented. */
const NOT_IMPLEMENTED: ReadonlySet<Command> = new Set<Command>(["manual"])

/** What decides if a command makes sense at the moment. */
export interface Availability {
  readonly canUndo: boolean
  readonly canRedo: boolean
  /** For the current model. */
  readonly hasResults: boolean
  readonly hasEigenmodes: boolean
}

export function isEnabled(
  command: Command,
  { canUndo, canRedo, hasResults, hasEigenmodes }: Availability
): boolean {
  switch (command) {
    case "undo":
      return canUndo
    case "redo":
      return canRedo
    case "next-mode":
    case "previous-mode":
      return hasEigenmodes
    case "animate-mode":
    case "write-text":
    case "write-html":
      return hasResults
    default:
      return !NOT_IMPLEMENTED.has(command)
  }
}

/** Commands with a keyboard shortcut. */
export type ShortcutCommand = "undo" | "redo" | "delete" | "save"

type KeyPress = Pick<
  KeyboardEvent,
  "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey"
>

/** On a Mac, the command key works like Ctrl. */
export function commandOfKey({
  key,
  ctrlKey,
  metaKey,
  altKey,
  shiftKey,
}: KeyPress): ShortcutCommand | null {
  if (altKey) {
    return null
  }
  if (!ctrlKey && !metaKey) {
    return key === "Delete" && !shiftKey ? "delete" : null
  }
  switch (key.toLowerCase()) {
    case "z":
      return shiftKey ? "redo" : "undo"
    case "y":
      return shiftKey ? null : "redo"
    case "s":
      return shiftKey ? null : "save"
    default:
      return null
  }
}
