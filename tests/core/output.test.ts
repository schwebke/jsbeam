import { expect, test } from "vitest"
import { calculateStatic } from "../../src/core/analysis.ts"
import { formatNumber } from "../../src/core/output/format-number.ts"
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

test("labels cannot break the HTML output", () => {
  const model = {
    nodes: [{ ...node("a", 0, 0, "xzr"), label: "<b>A&B" }, node("b", 1, 0)],
    elements: [ebBeam("a", "b")],
  }
  const html = formatHtml(model, calculateStatic(model), { showAll: false })
  expect(html).toContain("'&lt;b&gt;A&amp;B' (node-1)")
  expect(html).not.toContain("<b>")
})
