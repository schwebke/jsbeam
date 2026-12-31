import type { Results } from "../analysis.ts"
import type { Model } from "../model.ts"
import {
  CLI_TEXTS,
  collectContent,
  endValues,
  type Localization,
  type OutputOptions,
} from "./content.ts"
import { formatNumber } from "./format-number.ts"

export interface TextOptions extends OutputOptions {
  /** Written below the title. */
  readonly subtitle?: string
  /** The output is the same as that of JBeam's CLI if missing. */
  readonly localization?: Localization
}

const JBEAM = { texts: CLI_TEXTS, formatNumber }

/** Results as plain text, by default the same as JBeam's in English. */
export function formatText(
  model: Model,
  results: Results,
  options: TextOptions
): string {
  const content = collectContent(model, results, options)
  const { texts, formatNumber } = options.localization ?? JBEAM
  const lines = [texts.title, "", ""]
  if (options.subtitle !== undefined) {
    lines.push(`   ${options.subtitle}`, "")
  }
  const value = (name: string, number: number) =>
    lines.push(`         ${name.padEnd(2)} = ${formatNumber(number)}`)

  lines.push(`   ${texts.supportReactions}`)
  for (const { name, result } of content.supports) {
    lines.push(`      ${texts.node} ${name}`)
    if (result.rfx !== null) {
      value("Fx", result.rfx)
    }
    if (result.rfz !== null) {
      value("Fz", result.rfz)
    }
    if (result.rm !== null) {
      value("M", result.rm)
    }
  }

  lines.push("", `   ${texts.nodalDisplacements}`)
  for (const { name, result } of content.nodes) {
    lines.push(`      ${texts.node} ${name}`)
    value("dx", result.dx)
    value("dz", result.dz)
    value("dr", result.dr)
  }

  lines.push("", `   ${texts.stressResultants}`)
  for (const { name, isTruss, result } of content.elements) {
    lines.push(`      ${isTruss ? texts.truss : texts.beam} ${name}`)
    if (isTruss) {
      value("N", endValues(result).Ni)
    } else {
      for (const [resultant, number] of Object.entries(endValues(result))) {
        value(resultant, number)
      }
    }
  }
  return lines.join("\n") + "\n"
}
