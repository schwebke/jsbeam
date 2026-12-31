// What the dialogs for the properties of nodes and elements show and change,
// ported from JBeam's DlgNode, DlgTruss, DlgEBBeam and DlgEBSBeam.
import type {
  EBBeam,
  EBSBeam,
  Element,
  Hinges,
  Model,
  Node,
  Truss,
} from "../core/model.ts"
import { displayName, elementName, nodeName } from "../core/names.ts"
import type { Changes, Field, NumberRule, Value } from "./form.ts"
import type { Selection } from "./selection.ts"

/** Objects of one type, which are edited together. There is at least one. */
export interface ObjectGroup {
  readonly type: "node" | Element["type"]
  readonly ids: readonly string[]
}

export type PropertyId =
  | "constraintX"
  | "constraintZ"
  | "constraintR"
  | "x"
  | "z"
  | "fx"
  | "fz"
  | "m"
  | `hinge${keyof Hinges}`
  | "EI"
  | "EA"
  | "GAs"
  | "mass"
  | "vi"
  | "vk"
  | "ni"
  | "nk"
  | "label"

interface Property<T> {
  readonly id: PropertyId
  readonly rule: NumberRule
  /** Only the first object of a group is changed. */
  readonly firstOnly: boolean
  readonly get: (object: T) => Value
  readonly set: (object: T, value: Value) => T
}

const FIRST_ONLY = { firstOnly: true }

function number<T>(
  id: PropertyId,
  get: (object: T) => number,
  set: (object: T, value: number) => T,
  options: Partial<Pick<Property<T>, "rule" | "firstOnly">> = {}
): Property<T> {
  return {
    id,
    rule: "any",
    firstOnly: false,
    ...options,
    get,
    set: (o, value) => (typeof value === "number" ? set(o, value) : o),
  }
}

function flag<T>(
  id: PropertyId,
  get: (object: T) => boolean,
  set: (object: T, value: boolean) => T,
  firstOnly = false
): Property<T> {
  return {
    id,
    rule: "any",
    firstOnly,
    get,
    set: (o, value) => (typeof value === "boolean" ? set(o, value) : o),
  }
}

function label<T extends { readonly label: string }>(): Property<T> {
  return {
    id: "label",
    rule: "any",
    firstOnly: true,
    get: (o) => o.label,
    set: (o, value) => (typeof value === "string" ? { ...o, label: value } : o),
  }
}

function constraint(
  id: PropertyId,
  direction: keyof Node["constraints"]
): Property<Node> {
  return flag(
    id,
    (o) => o.constraints[direction],
    (o, v) => ({ ...o, constraints: { ...o.constraints, [direction]: v } })
  )
}

function nodalLoad(id: "fx" | "fz" | "m"): Property<Node> {
  return number(
    id,
    (o) => o.loads[id],
    (o, v) => ({ ...o, loads: { ...o.loads, [id]: v } })
  )
}

function mass<T extends Element>(): Property<T> {
  return number(
    "mass",
    (o) => o.mass,
    (o, mass) => ({ ...o, mass })
  )
}

function stiffness<T extends Element>(
  id: "EA" | "EI" | "GAs",
  get: (object: T) => number
): Property<T> {
  return number(
    id,
    get,
    (o, v) => ({ ...o, sectionalValues: { ...o.sectionalValues, [id]: v } }),
    { rule: "stiffness" }
  )
}

function hinge<T extends EBBeam | EBSBeam>(end: keyof Hinges): Property<T> {
  return flag(
    `hinge${end}`,
    (o) => o.hinges[end],
    (o, v) => ({ ...o, hinges: { ...o.hinges, [end]: v } }),
    true
  )
}

function distributedLoad<T extends EBBeam | EBSBeam>(
  id: "vi" | "vk" | "ni" | "nk"
): Property<T> {
  return number(
    id,
    (o) => o.distributedLoad[id],
    (o, v) => ({ ...o, distributedLoad: { ...o.distributedLoad, [id]: v } })
  )
}

function hinges<T extends EBBeam | EBSBeam>(): readonly Property<T>[] {
  return (["Ni", "Vi", "Mi", "Nk", "Vk", "Mk"] as const).map((end) =>
    hinge<T>(end)
  )
}

function distributedLoads<
  T extends EBBeam | EBSBeam,
>(): readonly Property<T>[] {
  return (["vi", "vk", "ni", "nk"] as const).map((id) => distributedLoad<T>(id))
}

// In the order of JBeam's dialogs

const NODE: readonly Property<Node>[] = [
  constraint("constraintX", "x"),
  constraint("constraintZ", "z"),
  constraint("constraintR", "r"),
  number(
    "x",
    (o) => o.x,
    (o, x) => ({ ...o, x }),
    FIRST_ONLY
  ),
  number(
    "z",
    (o) => o.z,
    (o, z) => ({ ...o, z }),
    FIRST_ONLY
  ),
  nodalLoad("fx"),
  nodalLoad("fz"),
  nodalLoad("m"),
  label(),
]

const TRUSS: readonly Property<Truss>[] = [
  stiffness("EA", (o) => o.sectionalValues.EA),
  mass(),
  label(),
]

const EBBEAM: readonly Property<EBBeam>[] = [
  ...hinges<EBBeam>(),
  stiffness("EI", (o) => o.sectionalValues.EI),
  stiffness("EA", (o) => o.sectionalValues.EA),
  mass(),
  ...distributedLoads<EBBeam>(),
  label(),
]

const EBSBEAM: readonly Property<EBSBeam>[] = [
  ...hinges<EBSBeam>(),
  stiffness("EI", (o) => o.sectionalValues.EI),
  stiffness("EA", (o) => o.sectionalValues.EA),
  stiffness("GAs", (o) => o.sectionalValues.GAs),
  mass(),
  ...distributedLoads<EBSBeam>(),
  label(),
]

/** One group for each type among the selected objects. */
export function groupByType(
  model: Model,
  { nodeIds, elementIds }: Selection
): readonly ObjectGroup[] {
  const types = new Map(model.elements.map(({ id, type }) => [id, type]))
  const groups: ObjectGroup[] = [{ type: "node", ids: [...nodeIds] }]
  for (const type of ["truss", "ebbeam", "ebsbeam"] as const) {
    const ids = [...elementIds].filter((id) => types.get(id) === type)
    groups.push({ type, ids })
  }
  return groups.filter(({ ids }) => ids.length > 0)
}

/** What the first object of a group is called in results. */
export function firstObjectName(model: Model, group: ObjectGroup): string {
  const isNode = group.type === "node"
  const items = isNode ? model.nodes : model.elements
  const index = items.findIndex(({ id }) => id === group.ids[0])
  const name = isNode ? nodeName(index) : elementName(index)
  return displayName(items[index]?.label ?? "", name)
}

/** The fields of the dialog for a group. */
export function propertyFields(
  model: Model,
  { type, ids }: ObjectGroup
): readonly Field<PropertyId>[] {
  switch (type) {
    case "node":
      return fieldsOf(NODE, findAll(model.nodes, ids))
    case "truss":
      return fieldsOf(
        TRUSS,
        findAll(model.elements, ids).filter((e) => e.type === type)
      )
    case "ebbeam":
      return fieldsOf(
        EBBEAM,
        findAll(model.elements, ids).filter((e) => e.type === type)
      )
    case "ebsbeam":
      return fieldsOf(
        EBSBEAM,
        findAll(model.elements, ids).filter((e) => e.type === type)
      )
  }
}

/** Returns the same model if nothing is different afterwards. */
export function changeProperties(
  model: Model,
  { type, ids }: ObjectGroup,
  changes: Changes
): Model {
  const change = <T extends Node | Element>(
    object: T,
    properties: readonly Property<T>[]
  ): T =>
    ids.includes(object.id)
      ? changeObject(object, properties, changes, object.id === ids[0])
      : object

  if (type === "node") {
    const nodes = model.nodes.map((node) => change(node, NODE))
    return isSame(nodes, model.nodes) ? model : { ...model, nodes }
  }
  const elements = model.elements.map((element) => {
    switch (element.type) {
      case "truss":
        return change(element, TRUSS)
      case "ebbeam":
        return change(element, EBBEAM)
      case "ebsbeam":
        return change(element, EBSBEAM)
    }
  })
  return isSame(elements, model.elements) ? model : { ...model, elements }
}

function changeObject<T>(
  object: T,
  properties: readonly Property<T>[],
  changes: Changes,
  isFirst: boolean
): T {
  return properties
    .filter(({ id, firstOnly }) => id in changes && (isFirst || !firstOnly))
    .reduce(
      (o, { id, get, set }) =>
        get(o) === changes[id] ? o : set(o, changes[id]),
      object
    )
}

function isSame<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.every((item, i) => item === b[i])
}

/** In the order of the ids. */
function findAll<T extends Node | Element>(
  items: readonly T[],
  ids: readonly string[]
): readonly T[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}

function fieldsOf<T>(
  properties: readonly Property<T>[],
  objects: readonly T[]
): readonly Field<PropertyId>[] {
  return properties.map(({ id, rule, firstOnly, get }) => {
    const value = get(objects[0])
    const isShared = firstOnly || objects.every((o) => get(o) === value)
    switch (typeof value) {
      case "number":
        return { id, type: "number", rule, value: isShared ? value : null }
      case "boolean":
        return { id, type: "switch", value: isShared ? value : null }
      case "string":
        return { id, type: "text", value }
    }
  })
}
