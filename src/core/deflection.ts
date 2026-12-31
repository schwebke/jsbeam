// Ported from the functions displace, ddisplace and w of JBeam's EBBeam and
// EBSBeam. The slope of the EB beam is new, JBeam only has the other one.
import type { ElementResult } from "./element.ts"
import type { Element } from "./model.ts"

/**
 * Displacement across the element at the relative position f, from 0 (start) to
 * 1 (end). Starts from the element's own ends, which move differently than the
 * nodes if there are hinges.
 */
export function deflection(
  element: Element,
  e: ElementResult,
  f: number
): number {
  const w0 = e.endDisplacements[1]
  const b0 = e.endDisplacements[2]
  if (!isBending(element)) {
    return (1 - f) * w0 + f * e.endDisplacements[4]
  }
  const { vi, vk } = e.distributedLoad
  const { EI } = element.sectionalValues
  const { length: l, Vi: Q0, Mi: M0 } = e
  const x = f * l

  if (element.type === "ebbeam") {
    return (
      ((((((vk - vi) * x + 5 * vi * l) * x - 20 * Q0 * l) * x - 60 * M0 * l) *
        x -
        120 * b0 * l * EI) *
        x +
        120 * w0 * EI * l) /
      (120 * l * EI)
    )
  }
  const { GAs } = element.sectionalValues
  return (
    ((((((-GAs * vi + vk * GAs) * x + 5 * GAs * vi * l) * x -
      20 * vk * EI +
      20 * EI * vi -
      20 * Q0 * GAs * l) *
      x -
      60 * vi * l * EI -
      60 * M0 * GAs * l) *
      x -
      120 * b0 * GAs * l * EI +
      120 * Q0 * l * EI) *
      x +
      120 * GAs * w0 * EI * l) /
    (120 * GAs * l * EI)
  )
}

/** Derivative of the deflection along the element. */
export function deflectionSlope(
  element: Element,
  e: ElementResult,
  f: number
): number {
  if (!isBending(element)) {
    return (e.endDisplacements[4] - e.endDisplacements[1]) / e.length
  }
  const b0 = e.endDisplacements[2]
  const { vi, vk } = e.distributedLoad
  const { EI } = element.sectionalValues
  const { length: l, Vi, Mi } = e
  const x = f * l

  if (element.type === "ebbeam") {
    return (
      (((((vk - vi) * x + 4 * vi * l) * x - 12 * Vi * l) * x - 24 * Mi * l) *
        x -
        24 * b0 * l * EI) /
      (24 * l * EI)
    )
  }
  const { GAs } = element.sectionalValues
  return (
    (((((-GAs * vi + vk * GAs) * x + 4 * vi * GAs * l) * x -
      12 * Vi * GAs * l +
      12 * EI * vi -
      12 * vk * EI) *
      x -
      24 * vi * l * EI -
      24 * Mi * GAs * l) *
      x -
      24 * b0 * GAs * l * EI +
      24 * Vi * l * EI) /
    (24 * GAs * l * EI)
  )
}

/** Deflection relative to the straight line between the displaced nodes. */
export function relativeDeflection(
  element: Element,
  e: ElementResult,
  f: number
): number {
  const w1 = e.nodeDisplacements[1]
  const w2 = e.nodeDisplacements[4]
  return deflection(element, e, f) - (w1 + f * (w2 - w1))
}

/**
 * False for trusses, which stay straight, and for beams without stiffness, whose
 * shape is unknown. They are drawn straight, too.
 */
function isBending(
  element: Element
): element is Exclude<Element, { type: "truss" }> {
  switch (element.type) {
    case "truss":
      return false
    case "ebbeam":
      return element.sectionalValues.EI !== 0
    case "ebsbeam":
      return (
        element.sectionalValues.EI !== 0 && element.sectionalValues.GAs !== 0
      )
  }
}
