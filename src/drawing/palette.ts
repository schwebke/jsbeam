export interface Palette {
  readonly background: string
  /** Structure and grid. */
  readonly standard: string
  readonly load: string
  /** Distributed loads along the element. */
  readonly loadAlong: string
  readonly label: string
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
  rubberBand: "#ff0000",
}

export const DARK_PALETTE: Palette = {
  background: "#18181b",
  standard: "#e4e4e7",
  load: "#f87171",
  loadAlong: "#22c55e",
  label: "#4ade80",
  rubberBand: "#f87171",
}
