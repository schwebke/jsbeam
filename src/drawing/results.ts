// What a drawing shows of the results, and at which size.
import type { Results } from "../core/analysis.ts"
import { relativeDeflection } from "../core/deflection.ts"
import {
  moment,
  normalForce,
  shearForce,
  type ElementResult,
} from "../core/element.ts"
import type { Element, Model, Node } from "../core/model.ts"

export type ResultKind =
  "displacement" | "moment" | "normal-force" | "shear-force"

/** Units of length in the drawing per unit of the result. */
export interface ResultScales {
  readonly displacementScale: number
  readonly momentScale: number
  readonly normalForceScale: number
  readonly shearForceScale: number
}

/** JBeam's scales, for results that are zero everywhere. */
export const DEFAULT_RESULT_SCALES: ResultScales = {
  displacementScale: 100,
  momentScale: 1,
  normalForceScale: 1,
  shearForceScale: 1,
}

/** Number of straight lines a curve along an element is drawn with. */
const SEGMENTS = 20

/** Relative positions along an element, from 0 (start) to 1 (end). */
export const POSITIONS: readonly number[] = Array.from(
  { length: SEGMENTS + 1 },
  (_, i) => i / SEGMENTS
)

/** An element and what is needed to draw its results. */
export interface ElementWithResults {
  readonly element: Element
  readonly n1: Node
  readonly n2: Node
  readonly result: ElementResult
  /** Displacements of the nodes. */
  readonly d1: Displacement
  readonly d2: Displacement
}

interface Displacement {
  readonly dx: number
  readonly dz: number
}

/** In the order of the model's elements. */
export function elementsWithResults(
  model: Model,
  results: Results
): readonly ElementWithResults[] {
  const indices = new Map(model.nodes.map(({ id }, i) => [id, i]))
  return model.elements.flatMap((element, i) => {
    const i1 = indices.get(element.startNodeId)
    const i2 = indices.get(element.endNodeId)
    return i1 === undefined || i2 === undefined
      ? []
      : {
          element,
          n1: model.nodes[i1],
          n2: model.nodes[i2],
          result: results.elements[i],
          d1: results.nodes[i1],
          d2: results.nodes[i2],
        }
  })
}

/** Across the element with length 1, towards the dashed fibre. */
export function normalOf(n1: Node, n2: Node): { x: number; z: number } {
  const r = { x: n2.x - n1.x, z: n2.z - n1.z }
  const l = Math.sqrt(r.x * r.x + r.z * r.z)
  return { x: -r.z / l, z: r.x / l }
}

/** Displacement of the element's axis at a relative position. */
export function displacementAt(
  { element, n1, n2, result, d1, d2 }: ElementWithResults,
  f: number
): { x: number; z: number } {
  const n = normalOf(n1, n2)
  const w = relativeDeflection(element, result, f)
  return {
    x: d1.dx + f * (d2.dx - d1.dx) + n.x * w,
    z: d1.dz + f * (d2.dz - d1.dz) + n.z * w,
  }
}

/** The largest displacement, relative to the size of the structure. */
const DISPLACEMENT_SIZE = 0.1

/** The same for the largest value of each stress resultant. */
const STRESS_RESULTANT_SIZE = 0.15

/** Smaller stress resultants are rounding errors, compared to the others. */
const NEGLIGIBLE = 1e-9

/** The scales that make the largest value fit the size of the structure. */
export function automaticScales(model: Model, results: Results): ResultScales {
  const size = sizeOf(model)
  const elements = elementsWithResults(model, results)
  const largest = (valueAt: (e: ElementWithResults, f: number) => number) =>
    elements.reduce(
      (max, e) =>
        POSITIONS.reduce((m, f) => Math.max(m, Math.abs(valueAt(e, f))), max),
      0
    )

  const displacement = largest((e, f) => {
    const { x, z } = displacementAt(e, f)
    return Math.hypot(x, z)
  })
  const M = largest(({ result }, f) => moment(result, f))
  const N = largest(({ result }, f) => normalForce(result, f))
  const V = largest(({ result }, f) => shearForce(result, f))
  const negligibleForce = NEGLIGIBLE * Math.max(M / size, N, V)

  const scale = (target: number, value: number, fallback: number) => {
    const result = Number(((target * size) / value).toPrecision(2))
    return Number.isFinite(result) && result > 0 ? result : fallback
  }
  const forceScale = (force: number, unit: number, fallback: number) =>
    force / unit > negligibleForce
      ? scale(STRESS_RESULTANT_SIZE, force, fallback)
      : fallback
  const defaults = DEFAULT_RESULT_SCALES
  return {
    displacementScale: scale(
      DISPLACEMENT_SIZE,
      displacement,
      defaults.displacementScale
    ),
    momentScale: forceScale(M, size, defaults.momentScale),
    normalForceScale: forceScale(N, 1, defaults.normalForceScale),
    shearForceScale: forceScale(V, 1, defaults.shearForceScale),
  }
}

/** The larger one of width and height. */
function sizeOf({ nodes }: Model): number {
  const extent = (values: readonly number[]) =>
    values.reduce((a, b) => Math.max(a, b), -Infinity) -
    values.reduce((a, b) => Math.min(a, b), Infinity)
  return Math.max(
    extent(nodes.map(({ x }) => x)),
    extent(nodes.map(({ z }) => z))
  )
}
