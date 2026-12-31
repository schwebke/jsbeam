// Ported from the changes to the model in JBeam's SelectableModel and JBeam.
import {
  NO_DISTRIBUTED_LOAD,
  NO_HINGES,
  type Constraints,
  type Element,
  type Model,
} from "../core/model.ts"
import type { WorldPoint } from "../drawing/viewport.ts"
import type { Selection } from "./selection.ts"

/** Sectional values and mass of new elements. */
export interface ElementDefaults {
  readonly EA: number
  readonly EI: number
  readonly GAs: number
  readonly mass: number
}

export function addNode(
  model: Model,
  { x, z }: WorldPoint,
  constraints: Constraints
): Model {
  const node = {
    id: newId("node", model.nodes),
    label: "",
    x,
    z,
    constraints,
    loads: { fx: 0, fz: 0, m: 0 },
  }
  return { ...model, nodes: [...model.nodes, node] }
}

export function addElement(
  model: Model,
  type: Element["type"],
  startNodeId: string,
  endNodeId: string,
  defaults: ElementDefaults
): Model {
  const id = newId("beam", model.elements)
  const element = newElement(type, id, startNodeId, endNodeId, defaults)
  return { ...model, elements: [...model.elements, element] }
}

function newElement(
  type: Element["type"],
  id: string,
  startNodeId: string,
  endNodeId: string,
  { EA, EI, GAs, mass }: ElementDefaults
): Element {
  const base = { id, label: "", startNodeId, endNodeId, mass }
  const beam = { distributedLoad: NO_DISTRIBUTED_LOAD, hinges: NO_HINGES }
  switch (type) {
    case "truss":
      return { ...base, type, sectionalValues: { EA } }
    case "ebbeam":
      return { ...base, ...beam, type, sectionalValues: { EA, EI } }
    case "ebsbeam":
      return { ...base, ...beam, type, sectionalValues: { EA, EI, GAs } }
  }
}

/** Files can use any ids, so a new one has to be checked against all others. */
function newId(
  prefix: string,
  items: readonly { readonly id: string }[]
): string {
  const ids = new Set(items.map(({ id }) => id))
  let number = items.length + 1
  while (ids.has(`${prefix}-${number}`)) {
    number++
  }
  return `${prefix}-${number}`
}

/** Deletes the selected objects, and the elements connected to deleted nodes. */
export function deleteObjects(
  model: Model,
  { nodeIds, elementIds }: Selection
): Model {
  return {
    nodes: model.nodes.filter(({ id }) => !nodeIds.has(id)),
    elements: model.elements.filter(
      ({ id, startNodeId, endNodeId }) =>
        !elementIds.has(id) &&
        !nodeIds.has(startNodeId) &&
        !nodeIds.has(endNodeId)
    ),
  }
}

/** The selected nodes, and those of the selected elements. */
export function nodesToMove(
  model: Model,
  { nodeIds, elementIds }: Selection
): ReadonlySet<string> {
  return new Set([
    ...nodeIds,
    ...model.elements
      .filter(({ id }) => elementIds.has(id))
      .flatMap(({ startNodeId, endNodeId }) => [startNodeId, endNodeId]),
  ])
}

export function moveNodes(
  model: Model,
  nodeIds: ReadonlySet<string>,
  from: WorldPoint,
  to: WorldPoint
): Model {
  const dx = to.x - from.x
  const dz = to.z - from.z
  if (nodeIds.size === 0 || (dx === 0 && dz === 0)) {
    return model
  }
  return {
    ...model,
    nodes: model.nodes.map((node) =>
      nodeIds.has(node.id)
        ? { ...node, x: add(node.x, dx), z: add(node.z, dz) }
        : node
    ),
  }
}

/**
 * Dialogs show all digits, so 0.1 + 0.2 should be 0.3. Coordinates that need
 * more digits than that keep them.
 */
function add(value: number, change: number): number {
  const round = (v: number) => Number(v.toPrecision(12))
  const sum = value + change
  return round(value) === value ? round(sum) : sum
}
