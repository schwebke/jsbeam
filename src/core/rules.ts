/**
 * What values a model may have, shared by files and dialogs. Coordinates, loads
 * and masses can be any number.
 */

/** Other stiffnesses are errors. */
export function isAllowedStiffness(value: number): boolean {
  return value >= 0
}

/** Worth a warning, including the ones that are not allowed. */
export function isNonPositiveStiffness(value: number): boolean {
  return value <= 0
}
