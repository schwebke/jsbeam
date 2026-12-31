// Ported from drawDisplaced and drawStressResultant of JBeam's TrussRenderer,
// EBBeamRenderer and EBSBeamRenderer. The last two draw the same.
import { moment, normalForce, shearForce } from "../core/element.ts"
import type { Pen } from "./pen.ts"
import {
  displacementAt,
  normalOf,
  POSITIONS,
  type ElementWithResults,
  type ResultKind,
  type ResultScales,
} from "./results.ts"

/** Draws the results of one element, in JBeam's order. */
export function drawElementResults(
  pen: Pen,
  e: ElementWithResults,
  shown: ReadonlySet<ResultKind>,
  scales: ResultScales
): void {
  const { result } = e
  if (shown.has("displacement")) {
    drawDisplaced(pen, e, scales.displacementScale)
  }
  // The moment is drawn towards the dashed fibre, the forces away from it
  if (shown.has("moment") && e.element.type !== "truss") {
    drawStressResultant(pen, e, (f) => moment(result, f) * scales.momentScale)
  }
  if (shown.has("normal-force")) {
    drawStressResultant(
      pen,
      e,
      (f) => -normalForce(result, f) * scales.normalForceScale
    )
  }
  if (shown.has("shear-force") && e.element.type !== "truss") {
    drawStressResultant(
      pen,
      e,
      (f) => -shearForce(result, f) * scales.shearForceScale
    )
  }
}

function drawDisplaced(pen: Pen, e: ElementWithResults, scale: number): void {
  const { n1, n2 } = e
  const points = POSITIONS.map((f) => {
    const d = displacementAt(e, f)
    return {
      x: n1.x + f * (n2.x - n1.x) + d.x * scale,
      z: n1.z + f * (n2.z - n1.z) + d.z * scale,
    }
  })
  const oldColor = pen.color
  pen.color = pen.palette.displacement
  pen.drawCurve(
    points.map(({ x }) => x),
    points.map(({ z }) => z)
  )
  pen.color = oldColor
}

function drawStressResultant(
  pen: Pen,
  { n1, n2 }: ElementWithResults,
  /** Distance from the element, positive towards the dashed fibre. */
  distanceAt: (f: number) => number
): void {
  const n = normalOf(n1, n2)
  const distances = POSITIONS.map(distanceAt)
  const ax = [
    n1.x,
    ...POSITIONS.map((f, i) => n1.x + f * (n2.x - n1.x) + n.x * distances[i]),
    n2.x,
  ]
  const az = [
    n1.z,
    ...POSITIONS.map((f, i) => n1.z + f * (n2.z - n1.z) + n.z * distances[i]),
    n2.z,
  ]
  const oldColor = pen.color
  pen.color = pen.palette.stressResultantFill
  pen.fillPolygon(ax, az)
  pen.color = pen.palette.stressResultant
  pen.drawPolygon(ax, az)
  pen.color = oldColor
}
