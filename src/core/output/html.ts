import type { Results } from "../analysis.ts"
import type { Model } from "../model.ts"
import {
  collectContent,
  endValues,
  textsAndFormat,
  type OutputOptions,
} from "./content.ts"

/**
 * Results as HTML, by default the same as JBeam's in English, except that special
 * characters in labels are escaped.
 */
export function formatHtml(
  model: Model,
  results: Results,
  options: OutputOptions
): string {
  const content = collectContent(model, results, options)
  const { localization, subtitle } = options
  const { texts, formatNumber } = textsAndFormat(options)
  const valueCell = (value: number) =>
    `<td align=right bgcolor=#CCFFCC>${formatNumber(value)}</td>`

  const lines = [
    ...(localization
      ? [`<html lang="${localization.language}">`, "<head>", CHARSET]
      : ["<html>", "<head>"]),
    "<title>",
    texts.title,
    "</title>",
    "</head>",
    "<body>",
    "",
    `<h1>${texts.title}</h1>`,
  ]
  if (subtitle !== undefined) {
    lines.push(`<p>${escapeHtml(subtitle)}</p>`)
  }

  lines.push(
    heading(texts.supportReactions),
    TABLE,
    `<tr>${rowHeader(texts.node)}${["Fx", "Fz", "M"].map(header).join("")}</tr>`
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
      heading(texts.nodalDisplacements),
      TABLE,
      `<tr>${rowHeader(texts.node)}${["dx", "dz", "dr"].map(header).join("")}</tr>`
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
      heading(texts.stressResultants),
      TABLE,
      `<tr>${rowHeader(texts.beam)}`,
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
    lines.push(TABLE, `<tr>${rowHeader(texts.truss)}${header("N")}</tr>`)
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

// JBeam's output does not have it, and needs none as long as it is in English
const CHARSET = '<meta charset="utf-8">'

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
  return `<td bgcolor=#00FFFF>${escapeHtml(name)}</td>`
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}
