import { de } from "./de.ts"
import { en } from "./en.ts"
import type { Texts } from "./texts.ts"

export type Language = "en" | "de"

/** The names are not translated, so that everybody finds their language. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  en: "English",
  de: "Deutsch",
}

export const TEXTS: Readonly<Record<Language, Texts>> = { en, de }

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "de"
}

/**
 * The language to start with: the one chosen earlier, or else the browser's,
 * which is a tag such as "de-AT". English if it is not supported.
 */
export function initialLanguage(
  stored: string | null,
  browserLanguage: string
): Language {
  if (isLanguage(stored)) {
    return stored
  }
  const language = browserLanguage.toLowerCase().split("-")[0]
  return isLanguage(language) ? language : "en"
}

/** Three decimals and thousands separators, as in JBeam. */
export function createNumberFormatter(
  language: Language
): (value: number) => string {
  const format = new Intl.NumberFormat(language, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
    roundingMode: "halfEven",
  })
  return (value) => format.format(value)
}

/**
 * Four significant digits, as in JBeam's info dialog. Digits after the twelfth
 * decimal are rounding errors.
 */
export function createSignificantFormatter(
  language: Language
): (value: number) => string {
  const format = new Intl.NumberFormat(language, {
    minimumSignificantDigits: 4,
    maximumSignificantDigits: 4,
    signDisplay: "negative",
  })
  return (value) =>
    format.format(Math.abs(value) < 1 ? Number(value.toFixed(12)) : value)
}
