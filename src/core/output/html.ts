import type { Results } from "../analysis.ts"
import type { Model } from "../model.ts"
import {
  collectContent,
  endValues,
  TEXTS,
  type OutputOptions,
} from "./content.ts"
import { formatNumber } from "./format-number.ts"

/**
 * Results as HTML, the same as JBeam's in English, except that special
 * characters in labels are escaped.
 */
export function formatHtml(
  model: Model,
  results: Results,
  options: OutputOptions
): string {
  const content = collectContent(model, results, options)
  const lines = [
    "<html>",
    "<head>",
    "<title>",
    TEXTS.title,
    "</title>",
    "</head>",
    "<body>",
    "",
    `<h1>${TEXTS.title}</h1>`,
  ]

  lines.push(
    heading(TEXTS.supportReactions),
    TABLE,
    `<tr>${rowHeader(TEXTS.node)}${["Fx", "Fz", "M"].map(header).join("")}</tr>`
  )
  for (const { name, result } of content.supports) {
    lines.push("<tr>", nameCell(name))
    for (const reaction of [result.rfx, result.rfz, result.rm]) {
      lines.push(
        reaction === null ? "<td bgcolor=#CCFFCC>-</td>" : valueCell(reaction)
      )
    }
    lines.push("</tr>")
  }
  lines.push("</table>")

  if (model.nodes.length > 0) {
    lines.push(
      heading(TEXTS.nodalDisplacements),
      TABLE,
      `<tr>${rowHeader(TEXTS.node)}${["dx", "dz", "dr"].map(header).join("")}</tr>`
    )
  }
  for (const { name, result } of content.nodes) {
    lines.push(
      "<tr>",
      nameCell(name),
      ...[result.dx, result.dz, result.dr].map(valueCell),
      "</tr>"
    )
  }
  lines.push("</table>")

  // Like JBeam, this closes the tables even if there are none
  if (content.beams.length > 0) {
    lines.push(
      "",
      heading(TEXTS.stressResultants),
      TABLE,
      `<tr>${rowHeader("EB-beam")}`,
      ...["Ni", "Vi", "Mi", "Nk", "Vk"].map(header),
      `${header("Mk")}</tr>`
    )
  }
  for (const { name, result } of content.beams) {
    const cells = Object.values(endValues(result)).map(valueCell)
    lines.push(`<tr>${nameCell(name)}`, ...cells.slice(0, -1))
    lines.push(`${cells.at(-1)}</tr>`)
  }
  lines.push("</table>")

  if (content.trusses.length > 0) {
    lines.push(TABLE, `<tr>${rowHeader("Truss")}${header("N")}</tr>`)
  }
  for (const { name, result } of content.trusses) {
    lines.push(
      `<tr>${nameCell(name)}`,
      `${valueCell(endValues(result).Ni)}</tr>`
    )
  }
  lines.push("</table>", "</body>", "</html>")
  return lines.join("\n") + "\n"
}

const TABLE = "<table cellpadding=5>"

function heading(text: string): string {
  return `<br><br><h2>${text}</h2>`
}

function rowHeader(text: string): string {
  return `<th bgcolor=#FFCCCC>${text}</th>`
}

function header(text: string): string {
  return `<th bgcolor=#CCCCFF>${text}</th>`
}

function nameCell(name: string): string {
  const escaped = name
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
  return `<td bgcolor=#00FFFF>${escaped}</td>`
}

function valueCell(value: number): string {
  return `<td align=right bgcolor=#CCFFCC>${formatNumber(value)}</td>`
}
