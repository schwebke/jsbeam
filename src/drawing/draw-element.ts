// Ported from JBeam's TrussRenderer, EBBeamRenderer and EBSBeamRenderer. The
// last two draw the same.
import type { EBBeam, EBSBeam, Element, Node } from "../core/model.ts"
import { hasLabel } from "../core/names.ts"
import type { Pen } from "./pen.ts"

interface Vector {
  readonly x: number
  readonly z: number
}

export function drawElement(
  pen: Pen,
  element: Element,
  n1: Node,
  n2: Node,
  showLoads: boolean,
  /** Shown if there is no label. */
  name: string | null
): void {
  const oldColor = pen.color
  // From start to end, and the normal: across it with length 1
  const r = { x: n2.x - n1.x, z: n2.z - n1.z }
  const l = Math.sqrt(r.x * r.x + r.z * r.z)
  const n = { x: -r.z / l, z: r.x / l }

  pen.move(n1.x, n1.z)
  pen.drawThickLine(n2.x, n2.z)

  if (element.type !== "truss") {
    // Dashed fibre
    pen.move(n1.x, n1.z)
    pen.moveBRel(1.5 * n.x, 1.5 * n.z)
    pen.drawDashedLineRel(r.x, r.z)

    if (showLoads) {
      const { vi, vk, ni, nk } = element.distributedLoad
      drawDistributedLoad(pen, n1, n2, n, vi, vk, pen.palette.load)
      drawDistributedLoad(pen, n1, n2, n, ni, nk, pen.palette.loadAlong)
    }
    drawHinges(pen, element, n1, n2, { x: r.x / l, z: r.z / l }, n)
  }

  const text = hasLabel(element) ? element.label : name
  if (text !== null) {
    pen.color = hasLabel(element) ? pen.palette.label : pen.palette.name
    pen.move(n1.x + 0.5 * r.x, n1.z + 0.5 * r.z)
    pen.moveBRel(4 * n.x, 4 * n.z)
    pen.drawString(text)
  }

  pen.color = oldColor
}

function drawDistributedLoad(
  pen: Pen,
  n1: Node,
  n2: Node,
  n: Vector,
  start: number,
  end: number,
  color: string
): void {
  if (start === 0 && end === 0) {
    return
  }
  const max = Math.max(Math.abs(start), Math.abs(end))
  const height = pen.baseScale(4)
  const hi = (height * start) / max
  const hk = (height * end) / max

  const oldColor = pen.color
  pen.color = color
  pen.fillPolygon(
    [n1.x, n1.x - n.x * hi, n2.x - n.x * hk, n2.x],
    [n1.z, n1.z - n.z * hi, n2.z - n.z * hk, n2.z]
  )
  pen.color = oldColor
}

function drawHinges(
  pen: Pen,
  { hinges }: EBBeam | EBSBeam,
  n1: Node,
  n2: Node,
  /** Direction of the element with length 1. */
  e: Vector,
  n: Vector
): void {
  drawEndHinges(pen, n1, e, n, hinges.Mi, hinges.Vi, hinges.Ni)
  const back = { x: -e.x, z: -e.z }
  drawEndHinges(pen, n2, back, n, hinges.Mk, hinges.Vk, hinges.Nk)
}

/** `e` points from the node into the element. */
function drawEndHinges(
  pen: Pen,
  node: Node,
  e: Vector,
  n: Vector,
  hingeM: boolean,
  hingeV: boolean,
  hingeN: boolean
): void {
  if (hingeM) {
    pen.move(node.x, node.z)
    pen.moveBRel(3 * e.x, 3 * e.z)
    pen.drawBCircle(1.5)
  }
  if (hingeV) {
    for (const distance of [2.5, 3.5]) {
      pen.move(node.x, node.z)
      pen.moveBRel(distance * e.x, distance * e.z)
      pen.moveBRel(2 * n.x, 2 * n.z)
      pen.drawBLineRel(-4 * n.x, -4 * n.z)
    }
  }
  if (hingeN) {
    for (const side of [1, -1]) {
      pen.move(node.x, node.z)
      pen.moveBRel(1.5 * e.x, 1.5 * e.z)
      pen.moveBRel(side * n.x, side * n.z)
      pen.drawBLineRel(4 * e.x, 4 * e.z)
    }
  }
}
