import type { Language } from "../i18n/language.ts"

const NUMBER = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i

/**
 * Reads a number with a point or a comma as decimal separator, whatever the
 * language. There are no thousands separators: `1.000` is 1. Null if the text is
 * not a number.
 */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim()
  if (!NUMBER.test(trimmed)) {
    return null
  }
  const value = Number(trimmed.replace(",", "."))
  return Number.isFinite(value) ? value : null
}

/** All digits, so that nothing is lost when the number is read again. */
export function numberToInput(value: number, language: Language): string {
  const text =
    Math.abs(value) >= 1e15
      ? value.toExponential().replace("+", "")
      : String(value)
  return language === "de" ? text.replace(".", ",") : text
}
