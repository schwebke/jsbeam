import { escapeHtml } from "../core/output/escape-html.ts"
import type { HtmlTheme } from "../core/output/html.ts"
import { drawModel, type ModelScene } from "./draw-model.ts"
import { DARK_PALETTE, LIGHT_PALETTE, type Palette } from "./palette.ts"
import { SvgContext } from "./svg-context.ts"
import { DEFAULT_VIEWPORT, pan, showAll, type Size } from "./viewport.ts"

/** Fits into the page of the results. */
const SIZE: Size = { width: 840, height: 560 }

/** What is drawn in an SVG element, which chooses the rest itself. */
export type SvgScene = Omit<ModelScene, "viewport" | "palette">

/** The whole model as an SVG element for an HTML page. Always light on paper. */
export function sceneSvg(
  scene: SvgScene,
  /** Tells what it is to those who cannot see it. */
  label: string,
  theme: HtmlTheme
): string {
  const dark = `
@media screen and (prefers-color-scheme: dark) {
  .drawing { ${DARK_COLORS} }
}`
  return `<style>
.drawing { ${LIGHT_COLORS} }${theme === "system" ? dark : ""}
</style>
${drawingSvg(scene, label)}`
}

/** The drawing alone. Its page has to define the colours. */
export function drawingSvg(
  scene: SvgScene,
  label: string,
  size: Size = SIZE
): string {
  const { model, baseSize } = scene
  const fitted = showAll(DEFAULT_VIEWPORT, size, model, baseSize)
  // The middle of the model is at 0, 0
  const viewport = pan(fitted, -size.width / 2, -size.height / 2)
  const context = new SvgContext()
  drawModel(context, { ...scene, viewport, palette: VARIABLES }, 1)
  return context.toSvg(
    `class="drawing" role="img" aria-label="${escapeHtml(label)}"`,
    size.width
  )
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

/** Declarations of the colours that the drawing uses. */
export const LIGHT_COLORS = declarations(LIGHT_PALETTE)
export const DARK_COLORS = declarations(DARK_PALETTE)
