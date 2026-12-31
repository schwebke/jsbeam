// The dialogs for view settings and the values of new elements, ported from
// JBeam's DlgSectionalVals, DlgGrid and DlgView.
import type { ElementDefaults } from "./edit.ts"
import type { Changes, Field, NumberRule } from "./form.ts"

/** Belong to the Current Work, but are not written to files. */
export interface ViewSettings {
  /** Spacing of the visible grid. */
  readonly grid: number
  /** Spacing of the points a position is snapped to. */
  readonly snapGrid: number
  /** How far a click may be away from an object, in pixels. */
  readonly checkRadius: number
  /** Size of symbols in pixels per base unit. */
  readonly baseSize: number
  readonly displacementScale: number
  readonly momentScale: number
  readonly normalForceScale: number
  readonly shearForceScale: number
  readonly defaultEA: ElementDefaults["EA"]
  readonly defaultEI: ElementDefaults["EI"]
  readonly defaultGAs: ElementDefaults["GAs"]
  readonly defaultMass: ElementDefaults["mass"]
}

export type SettingId = keyof ViewSettings

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  grid: 2,
  snapGrid: 1,
  checkRadius: 5,
  // JBeam's 4, enlarged by 20 % like the user interface
  baseSize: 4.8,
  displacementScale: 100,
  momentScale: 1,
  normalForceScale: 1,
  shearForceScale: 1,
  defaultEA: 1e5,
  defaultEI: 1e4,
  defaultGAs: 1e15,
  defaultMass: 1,
}

const RULES: Readonly<Record<SettingId, NumberRule>> = {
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
    "baseSize",
    "displacementScale",
    "momentScale",
    "normalForceScale",
    "shearForceScale",
  ],
}

export function settingFields(
  dialog: SettingsDialog,
  settings: ViewSettings
): readonly Field<SettingId>[] {
  return DIALOGS[dialog].map((id) => ({
    id,
    type: "number",
    rule: RULES[id],
    value: settings[id],
  }))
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
