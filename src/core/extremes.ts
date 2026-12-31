// Largest and smallest values along an element, ported from the functions fExtrM
// and fExtrV of JBeam's EBBeam and fDisplaceExtr of its EBSBeam.
import { deflection, deflectionSlope } from "./deflection.ts"
import { moment, shearForce, type ElementResult } from "./element.ts"
import type { Element } from "./model.ts"

export interface ExtremeValue {
  readonly value: number
  /** Relative position from 0 (start) to 1 (end). */
  readonly f: number
}

export interface Extremes {
  readonly min: ExtremeValue
  readonly max: ExtremeValue
}

export function momentExtremes(e: ElementResult): Extremes {
  const { vi, vk } = e.distributedLoad
  const { length: l, Vi } = e
  const positions: number[] = []

  // Where the shear force is zero
  if (Math.abs(vi - vk) > 1e-10) {
    const D = vi * vi * l * l + 2 * Vi * l * vk - 2 * Vi * l * vi
    if (D > 1e-10) {
      positions.push((vi * l + Math.sqrt(D)) / (vi - vk) / l)
      positions.push((vi * l - Math.sqrt(D)) / (vi - vk) / l)
    } else if (Math.abs(D) <= 1e-10) {
      positions.push(vi / (vi - vk))
    }
  } else if (Math.abs(vi) > 1e-10) {
    positions.push(Vi / vi / l)
  }
  return findExtremes((f) => moment(e, f), positions)
}

export function shearForceExtremes(e: ElementResult): Extremes {
  const { vi, vk } = e.distributedLoad
  // Where the load is zero
  const positions = Math.abs(vi - vk) > 1e-10 ? [vi / (vi - vk)] : []
  return findExtremes((f) => shearForce(e, f), positions)
}

/** Number of parts of the element that are searched for a horizontal tangent. */
const INTERVALS = 10

/** Halves an interval until its size is about the precision of numbers. */
const BISECTIONS = 50

export function deflectionExtremes(
  element: Element,
  e: ElementResult
): Extremes {
  const slope = (f: number) => deflectionSlope(element, e, f)
  const positions: number[] = []
  for (let n = 0; n < INTERVALS; ++n) {
    let a = n / INTERVALS
    let b = (n + 1) / INTERVALS
    const slopeA = slope(a)
    if (slopeA * slope(b) > 0) {
      continue
    }
    // JBeam uses the secant method, which can leave the interval and give up
    for (let step = 0; step < BISECTIONS; ++step) {
      const middle = (a + b) / 2
      if (slopeA * slope(middle) > 0) {
        a = middle
      } else {
        b = middle
      }
    }
    positions.push(b)
  }
  positions.push(0.5)
  return findExtremes((f) => deflection(element, e, f), positions)
}

/** Compares the ends and those of the positions that are between them. */
function findExtremes(
  valueAt: (f: number) => number,
  positions: readonly number[]
): Extremes {
  const candidates = [0, 1, ...positions.filter((f) => f > 0 && f < 1)].map(
    (f) => ({ value: valueAt(f), f })
  )
  return {
    min: candidates.reduce((a, b) => (b.value < a.value ? b : a)),
    max: candidates.reduce((a, b) => (b.value > a.value ? b : a)),
  }
}
