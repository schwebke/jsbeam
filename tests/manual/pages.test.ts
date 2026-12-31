import { describe, expect, it } from "vitest"

import { modalFrame } from "../../manual/build/figures.ts"
import {
  manualLanguages,
  pageAt,
  PAGES,
  renderPage,
} from "../../manual/build/pages.ts"
import { calculateModal } from "../../src/core/analysis.ts"

describe.each(manualLanguages())("manual in %s", (language) => {
  // Fails for broken links, missing images and unknown icons or menu items
  it.each(PAGES)("has the page %s", (page) => {
    const html = renderPage(language, page)
    expect(html).toContain(`<html lang="${language}">`)
    expect(html).not.toMatch(/\{\w+:/)
  })
})

describe("references", () => {
  const html = renderPage("en", "example")

  it("uses the names of the menu", () => {
    expect(html).toContain("Results › calculate static")
  })

  it("uses the icons of the toolbar", () => {
    expect(html).toMatch(/aria-label="save current model"[^>]*><svg/)
  })
})

describe("pageAt", () => {
  it("finds pages by their path", () => {
    expect(pageAt("manual/en/nodes.html")).toEqual({
      language: "en",
      page: "nodes",
    })
    expect(pageAt("manual/en/")).toEqual({ language: "en", page: "index" })
  })

  it("leaves everything else to the application", () => {
    for (const path of ["", "index.html", "manual/en/no.html", "manual/fr/"]) {
      expect(pageAt(path)).toBeNull()
    }
  })
})

it("shows the frequencies of the frame that the text mentions", () => {
  const frequencyOf = (elementLength: number) =>
    calculateModal(modalFrame(elementLength)).eigenmodes[0].frequency
  expect(frequencyOf(2)).toBeCloseTo(2.24, 2)
  expect(frequencyOf(1)).toBeCloseTo(2.26, 2)
})
