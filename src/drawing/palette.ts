export interface Palette {
  readonly background: string
  /** Structure and grid. */
  readonly standard: string
  readonly load: string
  /** Distributed loads along the element. */
  readonly loadAlong: string
  readonly label: string
  /** Of objects without a label. */
  readonly name: string
  /** The displaced structure. */
  readonly displacement: string
  readonly stressResultant: string
  /** Lets what is behind it shine through. */
  readonly stressResultantFill: string
  /** Selected objects, and the node that a click would use. */
  readonly selection: string
  /** The line or rectangle shown while a tool waits for its second point. */
  readonly rubberBand: string
}

/** JBeam's colours. */
export const LIGHT_PALETTE: Palette = {
  background: "#ffffff",
  standard: "#000000",
  load: "#ff0000",
  loadAlong: "#00ff00",
  label: "#00b200",
  name: "#71717a",
  displacement: "#0000ff",
  stressResultant: "#ff0000",
  stressResultantFill: "rgb(255 255 0 / 50%)",
  selection: "#0000ff",
  rubberBand: "#ff0000",
}

export const DARK_PALETTE: Palette = {
  background: "#18181b",
  standard: "#e4e4e7",
  load: "#f87171",
  loadAlong: "#22c55e",
  label: "#4ade80",
  name: "#a1a1aa",
  displacement: "#60a5fa",
  stressResultant: "#f87171",
  stressResultantFill: "rgb(250 204 21 / 35%)",
  selection: "#60a5fa",
  rubberBand: "#f87171",
}
