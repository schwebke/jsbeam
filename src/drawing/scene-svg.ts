import type { HtmlTheme } from "../core/output/html.ts"
import { drawModel, type ModelScene } from "./draw-model.ts"
import { DARK_PALETTE, LIGHT_PALETTE, type Palette } from "./palette.ts"
import { SvgContext } from "./svg-context.ts"
import { DEFAULT_VIEWPORT, pan, showAll, type Size } from "./viewport.ts"

/** Fits into the page of the results. */
const SIZE: Size = { width: 840, height: 560 }

/** The whole model as an SVG element for an HTML page. Always light on paper. */
export function sceneSvg(
  scene: Omit<ModelScene, "viewport" | "palette">,
  /** Tells what it is to those who cannot see it. */
  label: string,
  theme: HtmlTheme
): string {
  const { model, baseSize } = scene
  const fitted = showAll(DEFAULT_VIEWPORT, SIZE, model, baseSize)
  // The middle of the model is at 0, 0
  const viewport = pan(fitted, -SIZE.width / 2, -SIZE.height / 2)
  const context = new SvgContext()
  drawModel(context, { ...scene, viewport, palette: VARIABLES }, 1)
  const dark = `
@media screen and (prefers-color-scheme: dark) {
  .drawing { ${declarations(DARK_PALETTE)} }
}`
  return `<style>
.drawing { ${declarations(LIGHT_PALETTE)} }${theme === "system" ? dark : ""}
</style>
${context.toSvg(`class="drawing" role="img" aria-label="${label}"`, SIZE.width)}`
}

const COLORS = Object.keys(LIGHT_PALETTE) as (keyof Palette)[]

const VARIABLES = Object.fromEntries(
  COLORS.map((color) => [color, `var(--drawing-${color})`])
) as unknown as Palette

function declarations(palette: Palette): string {
  return COLORS.map((color) => `--drawing-${color}: ${palette[color]};`).join(
    " "
  )
}
