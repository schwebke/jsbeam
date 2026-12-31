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

/** The others are shown, but disabled until they are implemented. */
const IMPLEMENTED: ReadonlySet<Command> = new Set<Command>([
  "upload",
  "select",
  "zoom-in",
  "zoom-out",
  "pan",
  "zoom-window",
  "show-all",
  "about",
])

export function isEnabled(command: Command): boolean {
  return IMPLEMENTED.has(command)
}
