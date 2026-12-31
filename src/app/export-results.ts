import type { Localization } from "../core/output/content.ts"
import { formatHtml } from "../core/output/html.ts"
import { formatText } from "../core/output/text.ts"
import type { Model } from "../core/model.ts"
import { hasLabel } from "../core/names.ts"
import { resultsOf, type Calculated } from "./calculation.ts"

/** Labelled objects only, but all of them if none has a label. */
export function exportResults(
  format: "text" | "html",
  model: Model,
  calculated: Calculated,
  localization: Localization,
  /** Number and frequency, for an eigenmode. */
  subtitle: string | undefined
): string {
  const showAll = ![...model.nodes, ...model.elements].some(hasLabel)
  const results = resultsOf(calculated)
  const options = { showAll, subtitle, localization }
  return format === "html"
    ? formatHtml(model, results, { ...options, theme: "system" })
    : formatText(model, results, options)
}
