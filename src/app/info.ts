// What the "info" tool shows of a single object, ported from JBeam's DlgInfo.
import type { NodeResult, Results } from "../core/analysis.ts"
import {
  moment,
  normalForce,
  shearForce,
  type ElementResult,
} from "../core/element.ts"
import {
  deflectionExtremes,
  momentExtremes,
  shearForceExtremes,
  type ExtremeValue,
} from "../core/extremes.ts"
import type { Element, Model, Node } from "../core/model.ts"
import { normalOf } from "../drawing/results.ts"
import type { ObjectGroup } from "./properties.ts"

export type InfoSectionId =
  | "displacements"
  | "supportReactions"
  | "moments"
  | "shearForces"
  | "normalForces"

export interface InfoSection {
  readonly id: InfoSectionId
  readonly rows: readonly InfoRow[]
}

export interface InfoRow {
  /** A symbol, or one of the names that are translated. */
  readonly name: string
  readonly value: number
  /** Distance from the start of the element, for its extreme values. */
  readonly at?: number
}

/** The results of the first object of the group. */
export function infoSections(
  model: Model,
  results: Results,
  { type, ids: [id] }: ObjectGroup
): readonly InfoSection[] {
  const items: readonly (Node | Element)[] =
    type === "node" ? model.nodes : model.elements
  const index = items.findIndex((item) => item.id === id)
  if (index < 0) {
    return []
  }
  return type === "node"
    ? nodeSections(results.nodes[index])
    : elementSections(model, model.elements[index], results.elements[index])
}

/** Displacements where the node can move, reactions where it cannot. */
function nodeSections(result: NodeResult): readonly InfoSection[] {
  const { dx, dz, dr, rfx, rfz, rm } = result
  const displacements = [
    ...(rfx === null ? [{ name: "dX", value: dx }] : []),
    ...(rfz === null ? [{ name: "dZ", value: dz }] : []),
    ...(rm === null ? [{ name: "dR", value: dr }] : []),
  ]
  const supportReactions = [
    ...(rfx === null ? [] : [{ name: "Fx", value: rfx }]),
    ...(rfz === null ? [] : [{ name: "Fz", value: rfz }]),
    ...(rm === null ? [] : [{ name: "M", value: rm }]),
  ]
  const sections: readonly InfoSection[] = [
    { id: "displacements", rows: displacements },
    { id: "supportReactions", rows: supportReactions },
  ]
  return sections.filter(({ rows }) => rows.length > 0)
}

function elementSections(
  model: Model,
  element: Element,
  result: ElementResult
): readonly InfoSection[] {
  const normalForces: InfoSection = {
    id: "normalForces",
    rows: [
      { name: "N1", value: normalForce(result, 0) },
      { name: "N2", value: normalForce(result, 1) },
    ],
  }
  if (element.type === "truss") {
    return [normalForces]
  }

  const extreme = (name: string, { value, f }: ExtremeValue): InfoRow => ({
    name,
    value,
    at: f * result.length,
  })
  const w = deflectionExtremes(element, result)
  const M = momentExtremes(result)
  const V = shearForceExtremes(result)
  return [
    {
      id: "displacements",
      rows: [
        ...endDisplacements(model, element, result),
        extreme("maxDeflection", w.max),
        extreme("minDeflection", w.min),
      ],
    },
    {
      id: "moments",
      rows: [
        { name: "M1", value: moment(result, 0) },
        { name: "M2", value: moment(result, 1) },
        extreme("Mmin", M.min),
        extreme("Mmax", M.max),
      ],
    },
    {
      id: "shearForces",
      rows: [
        { name: "V1", value: shearForce(result, 0) },
        { name: "V2", value: shearForce(result, 1) },
        extreme("Vmin", V.min),
        extreme("Vmax", V.max),
      ],
    },
    normalForces,
  ]
}

/** Of the element's own ends, but in the directions of X and Z. */
function endDisplacements(
  model: Model,
  { startNodeId, endNodeId }: Element,
  { endDisplacements }: ElementResult
): readonly InfoRow[] {
  const n1 = model.nodes.find(({ id }) => id === startNodeId)
  const n2 = model.nodes.find(({ id }) => id === endNodeId)
  if (!n1 || !n2) {
    return []
  }
  const n = normalOf(n1, n2)
  return [1, 2].flatMap((end) => {
    const [u, w, dr] = endDisplacements.slice(3 * (end - 1), 3 * end)
    return [
      { name: `dX${end}`, value: n.z * u + n.x * w },
      { name: `dZ${end}`, value: -n.x * u + n.z * w },
      { name: `dR${end}`, value: dr },
    ]
  })
}
