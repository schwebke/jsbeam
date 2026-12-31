// Ported from JBeam's NodeRenderer.
import type { Node } from "../core/model.ts"
import { hasLabel } from "../core/names.ts"
import type { Pen } from "./pen.ts"

export function drawNode(
  pen: Pen,
  node: Node,
  formatNumber: (value: number) => string,
  /** Shown if there is no label. */
  name: string | null
): void {
  const oldColor = pen.color
  const { x, z, constraints } = node
  const { fx, fz, m } = node.loads

  pen.move(x, z)
  if (!constraints.r) {
    pen.drawBCircle(0.75)
  }

  if (constraints.x && constraints.z && constraints.r) {
    pen.move(x, z)
    pen.drawBLineRel(0, 3)
    pen.moveBRel(-3, 0)
    pen.drawBLineRel(6, 0)
    drawHatching(pen)
  } else {
    pen.move(x, z)
    if (constraints.r) {
      pen.moveBRel(-1, -1)
      pen.drawBLineRel(2, 0)
      pen.drawBLineRel(0, 2)
      pen.drawBLineRel(-2, 0)
      pen.drawBLineRel(0, -2)
    }

    pen.move(x, z)
    if (constraints.x && constraints.z) {
      pen.drawBPolygonRel([0, -2.8, 2.8], [0, 4, 4])
      pen.move(x, z)
      pen.moveBRel(2.8, 4)
      drawHatching(pen)
    } else if (constraints.x) {
      pen.drawBPolygonRel([0, -4, -4], [0, -2.8, 2.8])
      pen.move(x, z)
      pen.moveBRel(-4.5, -3)
      pen.drawBLineRel(0, 6)
    } else if (constraints.z) {
      pen.drawBPolygonRel([0, -2.8, 2.8], [0, 4, 4])
      pen.move(x, z)
      pen.moveBRel(-3, 4.5)
      pen.drawBLineRel(6, 0)
    }
  }

  if (Math.abs(fx) > 1e-10 || Math.abs(fz) > 1e-10) {
    pen.color = pen.palette.load
    const len = Math.sqrt(fx * fx + fz * fz)
    // Direction of the force, and across it
    const f = { x: fx / len, z: fz / len }
    const n = { x: f.z, z: -f.x }

    pen.move(x, z)
    pen.moveBRel(f.x * -15, f.z * -15)
    pen.drawBLineRel(f.x * 12, f.z * 12)
    pen.drawBLineRel(-f.x * 4 + n.x * 2, -f.z * 4 + n.z * 2)
    pen.drawBLineRel(-n.x * 4, -n.z * 4)
    pen.drawBLineRel(f.x * 4 + n.x * 2, f.z * 4 + n.z * 2)

    pen.move(x, z)
    pen.moveBRel(f.x * -15, f.z * -15)
    pen.drawString(formatNumber(len))
  }

  if (Math.abs(m) > 1e-10) {
    pen.color = pen.palette.load

    pen.move(x, z)
    pen.drawBHalfCircle(7)
    pen.moveBRel(m > 0 ? -7 : 7, 0)
    pen.drawBLineRel(-2, -2)
    pen.drawBLineRel(4, 0)
    pen.drawBLineRel(-2, 2)

    pen.move(x, z)
    pen.moveBRel(0, -8)
    pen.drawString(formatNumber(m))
  }

  const text = hasLabel(node) ? node.label : name
  if (text !== null) {
    pen.color = hasLabel(node) ? pen.palette.label : pen.palette.name
    pen.move(x, z)
    pen.moveBRel(-2, 4)
    pen.drawString(text)
  }

  pen.color = oldColor
}

function drawHatching(pen: Pen): void {
  for (let n = 0; n < 6; n++) {
    pen.drawBLineRel(-1, 1)
    pen.moveBRel(0, -1)
  }
}
