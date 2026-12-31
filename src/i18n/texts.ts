import type { Command } from "../app/commands.ts"
import type { FileProblem } from "../app/read-model-file.ts"
import type { Status, Tool } from "../app/state.ts"
import type { Message } from "../core/messages.ts"

export type Menu =
  "file" | "edit" | "preferences" | "node" | "element" | "results" | "help"

/** The commands that have a button. */
export type ToolbarCommand = Extract<
  Command,
  | "new"
  | "open"
  | "upload"
  | "save"
  | "download-json"
  | "undo"
  | "redo"
  | "select"
  | "select-window"
  | "properties"
  | "move"
  | "delete"
  | "info"
  | "zoom-in"
  | "zoom-out"
  | "pan"
  | "zoom-window"
  | "show-all"
  | "node-free"
  | "node-r"
  | "truss"
  | "ebbeam"
  | "ebsbeam"
>

/** All texts of the user interface. Every language provides all of them. */
export interface Texts {
  readonly menus: Readonly<Record<Menu, string>>
  readonly menuItems: Readonly<Record<Command, string>>
  /** Tooltips of the buttons, and the name of the toolbar. */
  readonly toolbar: Readonly<Record<ToolbarCommand | "label", string>>
  readonly language: string
  readonly theme: string
  readonly themes: Readonly<Record<"light" | "dark" | "system", string>>
  /** Describes the drawing area to screen readers. */
  readonly drawing: string
  readonly tool: (tool: Tool) => string
  readonly status: (status: Status) => string
  readonly ok: string
  readonly warnings: { readonly title: string; readonly description: string }
  readonly fileProblem: {
    readonly title: (fileName: string) => string
    readonly description: (problem: FileProblem) => string
  }
  readonly about: {
    readonly title: string
    readonly version: (version: string) => string
    readonly description: string
    readonly license: string
    readonly source: string
  }
  /** Errors and warnings of the calculation core. */
  readonly message: (message: Message) => string
}
