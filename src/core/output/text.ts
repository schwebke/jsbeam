import type { Results } from "../analysis.ts"
import type { Model } from "../model.ts"
import {
  collectContent,
  endValues,
  TEXTS,
  type OutputOptions,
} from "./content.ts"
import { formatNumber } from "./format-number.ts"

/** Results as plain text, the same as JBeam's in English. */
export function formatText(
  model: Model,
  results: Results,
  options: OutputOptions
): string {
  const content = collectContent(model, results, options)
  const lines = [TEXTS.title, "", ""]
  const value = (name: string, number: number) =>
    lines.push(`         ${name.padEnd(2)} = ${formatNumber(number)}`)

  lines.push(`   ${TEXTS.supportReactions}`)
  for (const { name, result } of content.supports) {
    lines.push(`      ${TEXTS.node} ${name}`)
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

  lines.push("", `   ${TEXTS.nodalDisplacements}`)
  for (const { name, result } of content.nodes) {
    lines.push(`      ${TEXTS.node} ${name}`)
    value("dx", result.dx)
    value("dz", result.dz)
    value("dr", result.dr)
  }

  lines.push("", `   ${TEXTS.stressResultants}`)
  for (const { name, isTruss, result } of content.elements) {
    lines.push(`      ${isTruss ? "Truss" : "EB-beam"} ${name}`)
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
