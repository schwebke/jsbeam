import type { Command, ShortcutCommand } from "../app/commands.ts"
import type { FieldProblem } from "../app/form.ts"
import type { InfoSectionId } from "../app/info.ts"
import type { ObjectGroup, PropertyId } from "../app/properties.ts"
import type { FileProblem } from "../app/read-model-file.ts"
import type { SettingId, SettingsDialog } from "../app/settings.ts"
import type { Status, Tool } from "../app/state.ts"
import type { Message } from "../core/messages.ts"
import type { OutputTexts } from "../core/output/content.ts"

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
  readonly shortcuts: Readonly<Record<ShortcutCommand, string>>
  readonly language: string
  readonly theme: string
  readonly themes: Readonly<Record<"light" | "dark" | "system", string>>
  /** Describes the drawing area to screen readers. */
  readonly drawing: string
  readonly tool: (tool: Tool) => string
  readonly status: (status: Status) => string
  /** Shown in the status line during a calculation. */
  readonly calculating: string
  readonly cancelCalculation: string
  /** Number and frequency of an eigenmode. */
  readonly eigenmode: (index: number, frequency: string) => string
  readonly ok: string
  readonly cancel: string
  /** The name of a model that has none. */
  readonly untitled: string
  readonly unsavedChanges: string
  readonly fields: Readonly<Record<PropertyId | SettingId, string>>
  /** Shown in a field if the edited objects have different values. */
  readonly various: string
  readonly fieldProblem: (problem: FieldProblem) => string
  readonly zeroStiffness: string
  readonly settings: Readonly<Record<SettingsDialog, string>>
  readonly properties: {
    readonly title: (type: ObjectGroup["type"]) => string
    /** For more than one object. `first` is the name of the first one. */
    readonly description: (
      type: ObjectGroup["type"],
      count: number,
      first: string
    ) => string
  }
  readonly info: {
    readonly title: (type: ObjectGroup["type"], name: string) => string
    readonly noResults: string
    readonly sections: Readonly<Record<InfoSectionId, string>>
    /** Of the values that are not just a symbol. */
    readonly names: Readonly<Record<"maxDeflection" | "minDeflection", string>>
    /** Between a value and its distance from the start of the element. */
    readonly at: string
  }
  /** Results written to files. */
  readonly output: OutputTexts
  /** The button on the page that shows them. */
  readonly downloadResults: string
  readonly calculationFailed: {
    readonly title: string
    readonly description: string
    /** If there is no other explanation. */
    readonly unknown: string
  }
  readonly discard: {
    readonly title: string
    readonly description: string
    readonly confirm: string
  }
  readonly replace: {
    readonly title: (name: string) => string
    readonly description: string
    readonly confirm: string
  }
  readonly saveAs: {
    readonly title: string
    readonly name: string
    readonly save: string
  }
  readonly open: {
    readonly title: string
    readonly description: string
    readonly empty: string
    readonly open: (name: string) => string
    readonly rename: (name: string) => string
    readonly newName: string
    readonly nameInUse: string
    readonly delete: (name: string) => string
    readonly confirmDelete: (name: string) => string
    readonly deleteNow: string
    readonly saveAs: string
    readonly downloadAll: string
    readonly close: string
  }
  readonly storageFull: { readonly title: string; readonly description: string }
  readonly workDamaged: { readonly title: string; readonly description: string }
  readonly outdated: {
    readonly title: string
    readonly description: string
    readonly load: string
    readonly keep: string
  }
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
