// Ported from the selection in JBeam's SelectableModel, and the tests which
// object is hit from its NodeRenderer and BeamRenderer.
import type { Element, Model, Node } from "../core/model.ts"
import type { WorldPoint } from "../drawing/viewport.ts"

/** The ids of the selected objects, in the order they have been selected. */
export interface Selection {
  readonly nodeIds: ReadonlySet<string>
  readonly elementIds: ReadonlySet<string>
}

export const NO_SELECTION: Selection = {
  nodeIds: new Set(),
  elementIds: new Set(),
}

/** Sizes on the screen, in the coordinates of the model. */
export interface HitSizes {
  /** How far a click may be away from an object. */
  readonly radius: number
  /** A base unit, which symbols are measured in. */
  readonly baseUnit: number
}

export function selectionSize({ nodeIds, elementIds }: Selection): number {
  return nodeIds.size + elementIds.size
}

/** Elements are only found if there is no node, which makes nodes easy to hit. */
export function objectsAt(
  model: Model,
  point: WorldPoint,
  sizes: HitSizes
): Selection {
  const nodes = model.nodes.filter((node) => isNodeHit(node, point, sizes))
  if (nodes.length > 0) {
    return { nodeIds: idsOf(nodes), elementIds: new Set() }
  }
  const nodesById = new Map(model.nodes.map((node) => [node.id, node]))
  const elements = model.elements.filter(({ startNodeId, endNodeId }) => {
    const n1 = nodesById.get(startNodeId)
    const n2 = nodesById.get(endNodeId)
    return n1 && n2 && distanceToLine(point, n1, n2) <= sizes.radius
  })
  return { nodeIds: new Set(), elementIds: idsOf(elements) }
}

/** Nodes inside of the window, and elements with both ends inside. */
export function objectsInWindow(
  model: Model,
  corner1: WorldPoint,
  corner2: WorldPoint
): Selection {
  const x1 = Math.min(corner1.x, corner2.x)
  const x2 = Math.max(corner1.x, corner2.x)
  const z1 = Math.min(corner1.z, corner2.z)
  const z2 = Math.max(corner1.z, corner2.z)
  const nodeIds = idsOf(
    model.nodes.filter(({ x, z }) => x > x1 && x < x2 && z > z1 && z < z2)
  )
  const elements = model.elements.filter(
    ({ startNodeId, endNodeId }) =>
      nodeIds.has(startNodeId) && nodeIds.has(endNodeId)
  )
  return { nodeIds, elementIds: idsOf(elements) }
}

/** Selects the objects, but deselects those that are selected already. */
export function toggle(selection: Selection, objects: Selection): Selection {
  return {
    nodeIds: toggleIds(selection.nodeIds, objects.nodeIds),
    elementIds: toggleIds(selection.elementIds, objects.elementIds),
  }
}

function toggleIds(
  selected: ReadonlySet<string>,
  ids: ReadonlySet<string>
): ReadonlySet<string> {
  return new Set([
    ...[...selected].filter((id) => !ids.has(id)),
    ...[...ids].filter((id) => !selected.has(id)),
  ])
}

/** Drops the objects that are not part of the model. */
export function keepExisting(selection: Selection, model: Model): Selection {
  const nodeIds = idsOf(model.nodes)
  const elementIds = idsOf(model.elements)
  return {
    nodeIds: new Set([...selection.nodeIds].filter((id) => nodeIds.has(id))),
    elementIds: new Set(
      [...selection.elementIds].filter((id) => elementIds.has(id))
    ),
  }
}

/** The node that an element would be connected to. */
export function nodeAt(
  model: Model,
  point: WorldPoint,
  radius: number
): Node | null {
  return (
    model.nodes.find(
      ({ x, z }) => Math.hypot(point.x - x, point.z - z) < radius
    ) ?? null
  )
}

function idsOf(items: readonly (Node | Element)[]): ReadonlySet<string> {
  return new Set(items.map(({ id }) => id))
}

/** The symbol of a support is part of the node. */
function isNodeHit(
  { x, z, constraints }: Node,
  point: WorldPoint,
  { radius, baseUnit }: HitSizes
): boolean {
  if (
    Math.abs(point.x - x) > 5 * baseUnit ||
    Math.abs(point.z - z) > 5 * baseUnit
  ) {
    return false
  }
  // Lines between points relative to the node, in base units
  const isNear = (...points: [number, number][]) =>
    points
      .map(([bx, bz]) => ({ x: x + bx * baseUnit, z: z + bz * baseUnit }))
      .some(
        (end, i, ends) =>
          i > 0 && distanceToLine(point, ends[i - 1], end) <= radius
      )

  if (!constraints.x && !constraints.z) {
    return Math.hypot(point.x - x, point.z - z) <= radius
  }
  if (constraints.x && constraints.z && constraints.r) {
    return isNear([0, 0], [0, 3.5]) || isNear([-3, 3.5], [3, 3.5])
  }
  return constraints.z
    ? isNear([0, 0], [-2.8, 4.5], [2.8, 4.5], [0, 0])
    : isNear([0, 0], [-4.5, -2.8], [-4.5, 2.8], [0, 0])
}

/** The distance to the line between two points, which ends there. */
function distanceToLine(
  point: WorldPoint,
  start: WorldPoint,
  end: WorldPoint
): number {
  const b = { x: end.x - start.x, z: end.z - start.z }
  const c = { x: point.x - start.x, z: point.z - start.z }
  const length = Math.hypot(b.x, b.z)
  const t = (c.x * b.x + c.z * b.z) / (length * length)
  if (length === 0 || t < 0) {
    return Math.hypot(c.x, c.z)
  }
  if (t > 1) {
    return Math.hypot(point.x - end.x, point.z - end.z)
  }
  return Math.abs(b.z * c.x - b.x * c.z) / length
}
