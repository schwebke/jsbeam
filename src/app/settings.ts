// The dialogs for view settings and the values of new elements, ported from
// JBeam's DlgSectionalVals, DlgGrid and DlgView.
import { DEFAULT_RESULT_SCALES, type ResultScales } from "../drawing/results.ts"
import type { ElementDefaults } from "./edit.ts"
import type { Changes, Entries, Field, NumberRule } from "./form.ts"

/** Belong to the Current Work, but are not written to files. */
export interface ViewSettings extends ResultScales {
  /** Spacing of the visible grid. */
  readonly grid: number
  /** Spacing of the points a position is snapped to. */
  readonly snapGrid: number
  /** How far a click may be away from an object, in pixels. */
  readonly checkRadius: number
  /** Size of symbols in pixels per base unit. */
  readonly baseSize: number
  /** Names objects without a label as in the results, such as `node-1`. */
  readonly showNames: boolean
  /** The scales of results follow the results, see `automaticScales`. */
  readonly automaticScales: boolean
  readonly defaultEA: ElementDefaults["EA"]
  readonly defaultEI: ElementDefaults["EI"]
  readonly defaultGAs: ElementDefaults["GAs"]
  readonly defaultMass: ElementDefaults["mass"]
}

/** The settings that are changed in dialogs. */
export type SettingId = Exclude<keyof ViewSettings, "showNames">

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  grid: 2,
  snapGrid: 1,
  checkRadius: 5,
  // JBeam's 4, enlarged by 20 % like the user interface
  baseSize: 4.8,
  showNames: false,
  automaticScales: true,
  ...DEFAULT_RESULT_SCALES,
  defaultEA: 1e5,
  defaultEI: 1e4,
  defaultGAs: 1e15,
  defaultMass: 1,
}

type NumberSettingId = Exclude<SettingId, "automaticScales">

const RULES: Readonly<Record<NumberSettingId, NumberRule>> = {
  grid: "non-negative",
  snapGrid: "non-negative",
  checkRadius: "non-negative",
  baseSize: "positive",
  displacementScale: "any",
  momentScale: "any",
  normalForceScale: "any",
  shearForceScale: "any",
  defaultEA: "stiffness",
  defaultEI: "stiffness",
  defaultGAs: "stiffness",
  defaultMass: "any",
}

export type SettingsDialog = "sectional-values" | "snap-and-grid" | "view"

const DIALOGS: Readonly<Record<SettingsDialog, readonly SettingId[]>> = {
  "sectional-values": ["defaultEA", "defaultEI", "defaultGAs", "defaultMass"],
  "snap-and-grid": ["grid", "snapGrid", "checkRadius"],
  view: [
    "automaticScales",
    "baseSize",
    "displacementScale",
    "momentScale",
    "normalForceScale",
    "shearForceScale",
  ],
}

const SCALES = Object.keys(DEFAULT_RESULT_SCALES)

export function settingFields(
  dialog: SettingsDialog,
  settings: ViewSettings
): readonly Field<SettingId>[] {
  return DIALOGS[dialog].map((id) =>
    id === "automaticScales"
      ? { id, type: "switch", value: settings[id] }
      : { id, type: "number", rule: RULES[id], value: settings[id] }
  )
}

/**
 * Entering a scale switches the automatic scales off. Switching them on again
 * drops the scales that have been entered.
 */
export function adjustEntries(entries: Entries, changedId: string): Entries {
  if (SCALES.includes(changedId)) {
    return { ...entries, automaticScales: false }
  }
  return changedId === "automaticScales" && entries.automaticScales === true
    ? Object.fromEntries(
        Object.entries(entries).filter(([id]) => !SCALES.includes(id))
      )
    : entries
}

export function changeSettings(
  settings: ViewSettings,
  changes: Changes
): ViewSettings {
  return { ...settings, ...changes }
}

export function elementDefaults(settings: ViewSettings): ElementDefaults {
  return {
    EA: settings.defaultEA,
    EI: settings.defaultEI,
    GAs: settings.defaultGAs,
    mass: settings.defaultMass,
  }
}
