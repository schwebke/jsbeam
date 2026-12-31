import { describe, expect, it, test } from "vitest"
import { calculateStatic } from "../../src/core/analysis.ts"
import {
  deflection,
  deflectionSlope,
  relativeDeflection,
} from "../../src/core/deflection.ts"
import { moment, shearForce } from "../../src/core/element.ts"
import {
  deflectionExtremes,
  momentExtremes,
  shearForceExtremes,
} from "../../src/core/extremes.ts"
import type { Model } from "../../src/core/model.ts"
import { ebBeam, ebsBeam, node, referenceModel } from "./helpers.ts"

const POSITIONS = Array.from({ length: 101 }, (_, i) => i / 100)

/** Every hinge and distributed load, for both types of beams. */
describe.each([
  "ebbeam-distributed-loads",
  "ebbeam-hinges",
  "ebsbeam-distributed-loads",
  "ebsbeam-hinges",
  "mixed-frame-loaded",
])("%s", (name) => {
  const model = referenceModel(name)
  const { elements } = calculateStatic(model)
  const largest = Math.max(
    ...elements.flatMap((e, i) =>
      POSITIONS.map((f) => Math.abs(deflection(model.elements[i], e, f)))
    )
  )

  it("has deflections that fit the displacements of the ends", () => {
    elements.forEach((e, i) => {
      const element = model.elements[i]
      const tolerance = 1e-9 * largest
      const [, w1, , , w2] = e.endDisplacements
      expect(Math.abs(deflection(element, e, 0) - w1)).toBeLessThan(tolerance)
      expect(Math.abs(deflection(element, e, 1) - w2)).toBeLessThan(tolerance)
    })
  })

  it("has slopes that are the derivatives of the deflections", () => {
    const h = 1e-4
    elements.forEach((e, i) => {
      const element = model.elements[i]
      for (const f of [0.1, 0.35, 0.8]) {
        const slope =
          (deflection(element, e, f + h) - deflection(element, e, f - h)) /
          (2 * h * e.length)
        expect(
          Math.abs(deflectionSlope(element, e, f) - slope) * e.length
        ).toBeLessThan(1e-6 * largest)
      }
    })
  })

  it("has no values beyond the extreme ones", () => {
    elements.forEach((e, i) => {
      const element = model.elements[i]
      for (const [{ min, max }, valueAt] of [
        [momentExtremes(e), (f: number) => moment(e, f)],
        [shearForceExtremes(e), (f: number) => shearForce(e, f)],
        [
          deflectionExtremes(element, e),
          (f: number) => deflection(element, e, f),
        ],
      ] as const) {
        const values = POSITIONS.map(valueAt)
        const tolerance = 1e-9 * Math.max(...values.map(Math.abs))
        expect(min.value).toBeLessThanOrEqual(Math.min(...values) + tolerance)
        expect(max.value).toBeGreaterThanOrEqual(
          Math.max(...values) - tolerance
        )
        expect(valueAt(min.f)).toBe(min.value)
        expect(valueAt(max.f)).toBe(max.value)
      }
    })
  })
})

test("a simply supported beam has the deflection and moment of the textbook", () => {
  const [q, l, EI, GAs] = [3, 8, 1e4, 5e3]
  const distributedLoad = { vi: q, vk: q, ni: 0, nk: 0 }
  const model = (element: Model["elements"][number]): Model => ({
    nodes: [node("a", 0, 0, "xz"), node("b", l, 0, "z")],
    elements: [element],
  })
  const bending = (5 * q * l ** 4) / (384 * EI)
  const shear = (q * l ** 2) / (8 * GAs)
  for (const [element, expected] of [
    [ebBeam("a", "b", { distributedLoad }), bending],
    [ebsBeam("a", "b", { distributedLoad }), bending + shear],
  ] as const) {
    const [e] = calculateStatic(model(element)).elements
    const { max } = deflectionExtremes(element, e)
    expect(max.value).toBeCloseTo(expected, 12)
    expect(max.f).toBeCloseTo(0.5, 6)
    expect(momentExtremes(e).max.value).toBeCloseTo((q * l * l) / 8, 9)
    expect(momentExtremes(e).max.f).toBeCloseTo(0.5, 9)
  }
})

test("a hinge moves the end of the element away from the node", () => {
  const hinges = { ...ebBeam("a", "b").hinges, Vi: true }
  const element = ebBeam("a", "b", {
    hinges,
    distributedLoad: { vi: 1, vk: 1, ni: 0, nk: 0 },
  })
  const model: Model = {
    nodes: [node("a", 0, 0, "xzr"), node("b", 5, 0, "xzr"), node("c", 9, 0)],
    elements: [element, ebBeam("b", "c")],
  }
  const [e] = calculateStatic(model).elements
  expect(e.nodeDisplacements[1]).toBe(0)
  expect(relativeDeflection(element, e, 0)).toBeGreaterThan(1e-3)
  expect(relativeDeflection(element, e, 1)).toBeCloseTo(0, 12)
})

test("a beam without bending stiffness is drawn straight", () => {
  const element = ebBeam("a", "b", { sectionalValues: { EA: 1e5, EI: 0 } })
  const e = {
    ...calculateStatic({
      nodes: [node("a", 0, 0, "xzr"), node("b", 5, 0, "", { fz: 1 })],
      elements: [ebBeam("a", "b")],
    }).elements[0],
  }
  expect(relativeDeflection(element, e, 0.5)).toBeCloseTo(0, 15)
  expect(deflectionExtremes(element, e).max.f).toBe(1)
})
