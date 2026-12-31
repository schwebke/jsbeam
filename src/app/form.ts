import { isAllowedStiffness, isNonPositiveStiffness } from "../core/rules.ts"
import type { Language } from "../i18n/language.ts"
import { numberToInput, parseNumber } from "./number-input.ts"

/** Which numbers a field accepts. */
export type NumberRule = "any" | "stiffness" | "non-negative" | "positive"

export type Value = number | boolean | string

/** `value` is null if it differs between the objects that are edited. */
export type Field<Id extends string = string> =
  | {
      readonly id: Id
      readonly type: "number"
      readonly rule: NumberRule
      readonly value: number | null
    }
  | {
      readonly id: Id
      readonly type: "switch"
      readonly value: boolean | null
    }
  | { readonly id: Id; readonly type: "text"; readonly value: string }

/** What the user has entered, by field. Fields not touched are missing. */
export type Entries = Readonly<Record<string, string | boolean>>

/** The new values of the fields that have been changed. */
export type Changes = Readonly<Record<string, Value>>

export type FieldProblem =
  "not-a-number" | "negative-stiffness" | "negative" | "not-positive"

/** The text a number field starts with. */
export function initialText(value: number | null, language: Language): string {
  return value === null ? "" : numberToInput(value, language)
}

/** Null if the text is fine, or has not been changed. */
export function findProblem(
  field: Field,
  entry: string | boolean | undefined,
  language: Language
): FieldProblem | null {
  const text = changedText(field, entry, language)
  if (field.type !== "number" || text === null) {
    return null
  }
  const value = parseNumber(text)
  if (value === null) {
    return "not-a-number"
  }
  switch (field.rule) {
    case "any":
      return null
    case "stiffness":
      return isAllowedStiffness(value) ? null : "negative-stiffness"
    case "non-negative":
      return value >= 0 ? null : "negative"
    case "positive":
      return value > 0 ? null : "not-positive"
  }
}

/** True for a stiffness of zero, which is allowed, but rarely intended. */
export function isZeroStiffness(
  field: Field,
  entry: string | boolean | undefined
): boolean {
  if (field.type !== "number" || field.rule !== "stiffness") {
    return false
  }
  const value = typeof entry === "string" ? parseNumber(entry) : field.value
  return (
    value !== null && isAllowedStiffness(value) && isNonPositiveStiffness(value)
  )
}

/** Null if there is a problem with one of the fields. */
export function readChanges(
  fields: readonly Field[],
  entries: Entries,
  language: Language
): Changes | null {
  const changes: Record<string, Value> = {}
  for (const field of fields) {
    const entry = entries[field.id]
    if (findProblem(field, entry, language) !== null) {
      return null
    }
    if (field.type === "number") {
      const text = changedText(field, entry, language)
      const value = text === null ? null : parseNumber(text)
      if (value !== null) {
        changes[field.id] = value
      }
    } else if (entry !== undefined && entry !== field.value) {
      changes[field.id] = entry
    }
  }
  return changes
}

/** Compares the text, as that is what the user sees. Null if it is the same. */
function changedText(
  field: Field,
  entry: string | boolean | undefined,
  language: Language
): string | null {
  return field.type === "number" &&
    typeof entry === "string" &&
    entry.trim() !== initialText(field.value, language)
    ? entry
    : null
}
