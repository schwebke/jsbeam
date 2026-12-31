import type { Results } from "../analysis.ts"
import type { Model } from "../model.ts"
import {
  collectContent,
  endValues,
  type Localization,
  type OutputOptions,
} from "./content.ts"
import { escapeHtml } from "./escape-html.ts"

/** `system` is light or dark, as set in the reader's system. */
export type HtmlTheme = "light" | "system"

export interface HtmlOptions extends OutputOptions {
  /** Written below the title. */
  readonly subtitle?: string
  readonly localization: Localization
  readonly theme: HtmlTheme
  /** HTML of a picture of the model, shown above the tables. */
  readonly drawing?: string
}

/**
 * Colours, font and sizes of the application's index.css. The file has to look
 * right on its own, so it uses a font of the system if Inter is not installed.
 */
export function htmlStyle(theme: HtmlTheme): string {
  return `<style>
:root {
  color-scheme: ${theme === "system" ? "light dark" : "light"};
  --background: oklch(1 0 0);
  --foreground: oklch(0.141 0.005 285.823);
  --muted: oklch(0.967 0.001 286.375);
  --muted-foreground: oklch(0.552 0.016 285.938);
  --border: oklch(0.92 0.004 286.32);
}${theme === "system" ? DARK_COLORS : ""}
body {
  max-width: 56rem;
  margin: 0 auto;
  padding: 1.5rem;
  background: var(--background);
  color: var(--foreground);
  font: 0.9rem/1.6 "Inter Variable", Inter, system-ui, sans-serif;
}
h1 { margin: 0; font-size: 1.35rem; font-weight: 600; }
h2 { margin: 2rem 0 0.5rem; font-size: 1.05rem; font-weight: 600; }
h1 + p { margin: 0.25rem 0 0; color: var(--muted-foreground); }
svg { display: block; max-width: 100%; height: auto; margin: 1.5rem auto; break-inside: avoid; }
table { width: 100%; table-layout: fixed; margin-bottom: 1.5rem; border-collapse: collapse; }
th, td {
  padding: 0.35rem 0.6rem;
  border-bottom: 1px solid var(--border);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
thead th { color: var(--muted-foreground); font-weight: 500; }
tbody th { font-weight: 400; overflow-wrap: anywhere; }
tr > :first-child { width: 28%; text-align: left; }
tbody tr:hover { background: var(--muted); }
tr { break-inside: avoid; }
@media print { body { max-width: none; padding: 0; } }
</style>`
}

const DARK_COLORS = `
@media screen and (prefers-color-scheme: dark) {
  :root {
    --background: oklch(0.141 0.005 285.823);
    --foreground: oklch(0.985 0 0);
    --muted: oklch(0.274 0.006 286.033);
    --muted-foreground: oklch(0.705 0.015 286.067);
    --border: oklch(1 0 0 / 10%);
  }
}`

/** Results as an HTML file in the style of the application. */
export function formatHtml(
  model: Model,
  results: Results,
  options: HtmlOptions
): string {
  const { subtitle, drawing, theme } = options
  const { language, texts, formatNumber } = options.localization
  const { supports, nodes, beams, trusses } = collectContent(
    model,
    results,
    options
  )

  const table = (
    head: readonly string[],
    rows: readonly {
      readonly name: string
      readonly values: readonly (number | null)[]
    }[]
  ) =>
    rows.length === 0
      ? []
      : [
          "<table>",
          `<thead><tr>${head.map((text) => `<th scope="col">${escapeHtml(text)}</th>`).join("")}</tr></thead>`,
          "<tbody>",
          ...rows.map(
            ({ name, values }) =>
              `<tr><th scope="row">${escapeHtml(name)}</th>${values
                .map((v) => `<td>${v === null ? "–" : formatNumber(v)}</td>`)
                .join("")}</tr>`
          ),
          "</tbody>",
          "</table>",
        ]
  const section = (title: string, ...tables: readonly string[][]) => {
    const content = tables.flat()
    return content.length === 0
      ? []
      : [`<h2>${escapeHtml(title)}</h2>`, ...content]
  }

  return (
    [
      "<!doctype html>",
      `<html lang="${language}">`,
      "<head>",
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width">',
      `<title>${escapeHtml(texts.title)}</title>`,
      htmlStyle(theme),
      "</head>",
      "<body>",
      `<h1>${escapeHtml(texts.title)}</h1>`,
      ...(subtitle === undefined ? [] : [`<p>${escapeHtml(subtitle)}</p>`]),
      ...(drawing === undefined ? [] : [drawing]),
      ...section(
        texts.supportReactions,
        table(
          [texts.node, "Fx", "Fz", "M"],
          supports.map(({ name, result: { rfx, rfz, rm } }) => ({
            name,
            values: [rfx, rfz, rm],
          }))
        )
      ),
      ...section(
        texts.nodalDisplacements,
        table(
          [texts.node, "dx", "dz", "dr"],
          nodes.map(({ name, result: { dx, dz, dr } }) => ({
            name,
            values: [dx, dz, dr],
          }))
        )
      ),
      ...section(
        texts.stressResultants,
        table(
          [texts.beam, "Ni", "Vi", "Mi", "Nk", "Vk", "Mk"],
          beams.map(({ name, result }) => {
            const { Ni, Vi, Mi, Nk, Vk, Mk } = endValues(result)
            return { name, values: [Ni, Vi, Mi, Nk, Vk, Mk] }
          })
        ),
        table(
          [texts.truss, "N"],
          trusses.map(({ name, result }) => ({
            name,
            values: [endValues(result).Ni],
          }))
        )
      ),
      "</body>",
      "</html>",
    ].join("\n") + "\n"
  )
}
