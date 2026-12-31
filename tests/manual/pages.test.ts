import { describe, expect, it } from "vitest"

import { modalFrame } from "../../manual/build/figures.ts"
import {
  CHAPTERS,
  manualLanguages,
  pageAt,
  PAGES,
  renderPage,
} from "../../manual/build/pages.ts"
import { calculateModal } from "../../src/core/analysis.ts"
import { TEXTS, type Language } from "../../src/i18n/language.ts"

describe.each(manualLanguages())("manual in %s", (language) => {
  // Fails for broken links, missing images and unknown icons or menu items
  it.each(PAGES)("has the page %s", (page) => {
    const html = renderPage(language, page)
    expect(html).toContain(`<html lang="${language}">`)
    expect(html).not.toMatch(/\{\w+:/)
  })
})

it("exists in all languages of the application", () => {
  expect(manualLanguages()).toEqual(Object.keys(TEXTS))
})

// So that a section is not forgotten in one of them
it.each(CHAPTERS)("has the same outline in all languages: %s", (chapter) => {
  const outlineOf = (language: Language) => {
    const html = renderPage(language, chapter)
    return {
      headings: html.match(/<h\d/g),
      drawings: html.match(/<svg class="drawing"/g)?.length,
      screenshots: html.match(/<img class="screenshot/g)?.length,
    }
  }
  expect(outlineOf("de")).toEqual(outlineOf("en"))
})

describe("references", () => {
  const html = renderPage("en", "example")

  it("uses the names of the menu", () => {
    expect(html).toContain("Results › calculate static")
  })

  it("uses the names of the menu in the language of the page", () => {
    expect(renderPage("de", "example")).toContain(
      "Ergebnis › Statische Berechnung"
    )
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
