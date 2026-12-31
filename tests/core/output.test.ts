import { expect, test } from "vitest"
import { calculateStatic, type Results } from "../../src/core/analysis.ts"
import type { Model } from "../../src/core/model.ts"
import { CLI_TEXTS, type OutputOptions } from "../../src/core/output/content.ts"
import { formatNumber } from "../../src/core/output/format-number.ts"
import { formatClassicHtml } from "../../src/core/output/html-classic.ts"
import { formatHtml } from "../../src/core/output/html.ts"
import { ebBeam, node } from "./helpers.ts"

// Expected values as written by Java's DecimalFormat("0.000")
test.each([
  [0, "0.000"],
  [-0, "-0.000"],
  [-1e-9, "-0.000"],
  [11.0625, "11.062"],
  [11.1875, "11.188"],
  [-0.0625, "-0.062"],
  [0.0005, "0.001"],
  [2.0015, "2.002"],
  [1234567.891, "1234567.891"],
  [1e21, "1000000000000000000000.000"],
])("%d is written as %s", (value, text) => {
  expect(formatNumber(value)).toBe(text)
})

const formatPage = (model: Model, results: Results, options: OutputOptions) =>
  formatHtml(model, results, {
    ...options,
    localization: { language: "en", texts: CLI_TEXTS, formatNumber },
    theme: "light",
  })

test.each([formatPage, formatClassicHtml])(
  "labels cannot break the output of %o",
  (format) => {
    const model = {
      nodes: [{ ...node("a", 0, 0, "xzr"), label: "<b>A&B" }, node("b", 1, 0)],
      elements: [ebBeam("a", "b")],
    }
    const html = format(model, calculateStatic(model), { showAll: false })
    expect(html).toContain("'&lt;b&gt;A&amp;B' (node-1)")
    expect(html).not.toContain("<b>")
  }
)
