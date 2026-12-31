import type { Localization } from "../core/output/content.ts"
import { formatHtml, type HtmlTheme } from "../core/output/html.ts"
import { formatText } from "../core/output/text.ts"
import type { Model } from "../core/model.ts"
import { hasLabel } from "../core/names.ts"
import type { SceneResults } from "../drawing/draw-model.ts"
import { sceneSvg } from "../drawing/scene-svg.ts"
import { resultsOf, type Calculated } from "./calculation.ts"

/** What HTML has in addition to text. */
export interface PageOptions {
  readonly theme: HtmlTheme
  /** The results that the drawing shows. With null, it shows the loads. */
  readonly results: SceneResults | null
  readonly showNames: boolean
  readonly baseSize: number
  /** Tells what the drawing is to those who cannot see it. */
  readonly label: string
}

export interface ExportOptions {
  readonly localization: Localization
  /** Number and frequency, for an eigenmode. */
  readonly subtitle: string | undefined
  /** Includes objects without a label, even if others have one. */
  readonly showAll: boolean
  readonly page: PageOptions
}

/**
 * The results that are shown, for the application and the CLI. Labelled objects
 * only, unless none has a label. HTML has a drawing, which names all objects of the
 * tables.
 */
export function exportResults(
  format: "text" | "html",
  model: Model,
  calculated: Calculated,
  { localization, subtitle, page, ...rest }: ExportOptions
): string {
  const showAll =
    rest.showAll || ![...model.nodes, ...model.elements].some(hasLabel)
  const results = resultsOf(calculated)
  const options = { showAll, subtitle, localization }
  if (format === "text") {
    return formatText(model, results, options)
  }
  const drawing = sceneSvg(
    {
      model,
      results: page.results,
      showNames: showAll || page.showNames,
      selectedNodeIds: new Set(),
      selectedElementIds: new Set(),
      baseSize: page.baseSize,
      formatNumber: localization.formatNumber,
    },
    page.label,
    page.theme
  )
  return formatHtml(model, results, { ...options, theme: page.theme, drawing })
}
