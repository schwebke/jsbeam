import { describe, expect, it } from "vitest"
import {
  createNumberFormatter,
  initialLanguage,
  TEXTS,
} from "../../src/i18n/language.ts"

describe("initialLanguage", () => {
  it("uses the browser's language", () => {
    expect(initialLanguage(null, "de")).toBe("de")
    expect(initialLanguage(null, "de-AT")).toBe("de")
    expect(initialLanguage(null, "en-GB")).toBe("en")
  })

  it("falls back to English", () => {
    expect(initialLanguage(null, "fr")).toBe("en")
    expect(initialLanguage("xx", "fr")).toBe("en")
  })

  it("prefers the language chosen earlier", () => {
    expect(initialLanguage("en", "de")).toBe("en")
  })
})

describe("createNumberFormatter", () => {
  it("follows the language", () => {
    expect(createNumberFormatter("en")(-1234.5)).toBe("-1,234.500")
    expect(createNumberFormatter("de")(-1234.5)).toBe("-1.234,500")
  })

  it("rounds halves to the even digit, as Java does", () => {
    expect(createNumberFormatter("en")(11.0625)).toBe("11.062")
  })
})

describe("German messages", () => {
  it("name what is wrong", () => {
    const { message } = TEXTS.de
    expect(
      message({ code: "invalid-value", path: "File", expected: "object" })
    ).toBe("Die Datei muss ein Objekt sein")
    expect(
      message({
        code: "kinematic",
        movements: [
          { node: "node-1", nodeId: "n", direction: "r" },
          { node: "'A' (node-2)", nodeId: "n", direction: "x" },
        ],
      })
    ).toBe(
      "Das System ist kinematisch: node-1 kann sich frei drehen, 'A' (node-2) kann sich in x-Richtung frei verschieben"
    )
    expect(
      message({
        code: "kinematic",
        movements: [],
      })
    ).toBe(
      "Das System ist kinematisch: es kann sich bewegen, ohne sich zu verformen"
    )
  })
})
