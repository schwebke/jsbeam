import type { Menu } from "../i18n/texts.ts"
import type { Command } from "./commands.ts"

/** The commands of each menu, in groups divided by separators. */
export const MENUS: readonly (readonly [
  Menu,
  readonly (readonly Command[])[],
])[] = [
  [
    "file",
    [
      ["new", "open", "save", "save-as"],
      ["upload", "download-json", "download-json-gz"],
    ],
  ],
  [
    "edit",
    [
      ["undo", "redo"],
      ["select", "info", "select-window", "properties", "move", "delete"],
    ],
  ],
  [
    "preferences",
    [
      ["sectional-values", "snap-and-grid", "view"],
      ["zoom-in", "zoom-out", "pan", "zoom-window", "show-all"],
      ["show-names"],
    ],
  ],
  [
    "node",
    [
      ["node-free", "node-x", "node-z", "node-xz"],
      ["node-r", "node-rx", "node-rz", "node-rxz"],
    ],
  ],
  ["element", [["truss", "ebbeam", "ebsbeam"]]],
  [
    "results",
    [
      ["calculate-static", "calculate-modal"],
      [
        "show-displacement",
        "show-moment",
        "show-normal-force",
        "show-shear-force",
      ],
      ["next-mode", "previous-mode", "animate-mode"],
      ["write-text", "write-html"],
    ],
  ],
  ["help", [["manual", "about"]]],
]
