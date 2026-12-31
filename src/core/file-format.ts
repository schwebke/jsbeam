/**
 * Reads and writes models as JSON 1.0, the file format shared with JBeam. Its
 * schema is part of JBeam: src/main/resources/jbeam-model-schema.json.
 *
 * This is the only place that knows the field names used in files. Where they
 * differ from the glossary, they are translated: `beams` are elements,
 * `material` holds the sectional values and `GA` is GAs.
 */
import { formatMessage, type Expected, type Message } from "./messages.ts"
import {
  NO_DISTRIBUTED_LOAD,
  NO_HINGES,
  type DistributedLoad,
  type Element,
  type Hinges,
  type Model,
  type Node,
} from "./model.ts"
import { elementName, nodeName } from "./names.ts"
import { isAllowedStiffness, isNonPositiveStiffness } from "./rules.ts"

const VERSION = "1.0"
const MODEL_TYPE = "structural"

export interface ReadResult {
  readonly model: Model
  /** Things the user should check, which do not prevent loading. */
  readonly warnings: readonly Message[]
}

/** Tells the user why a file cannot be read. */
export class FileFormatError extends Error {
  readonly details: readonly Message[]

  constructor(details: readonly Message[]) {
    super(details.map(formatMessage).join("\n"))
    this.name = "FileFormatError"
    this.details = details
  }
}

/** Throws a `FileFormatError` if the text is not a valid model file. */
export function readModel(text: string): ReadResult {
  let json: unknown
  try {
    // Some editors put a byte order mark in front
    json = JSON.parse(text.replace(/^\uFEFF/, ""))
  } catch (error) {
    throw new FileFormatError([
      { code: "invalid-json", detail: (error as Error).message },
    ])
  }

  const reader = new Reader()
  const model = readRoot(reader, json)
  if (reader.errors.length === 0) {
    checkReferences(model, reader.errors)
  }
  if (reader.errors.length > 0) {
    throw new FileFormatError(reader.errors)
  }
  return { model, warnings: findWarnings(model) }
}

/** Nodes and elements are renumbered by position, as JBeam does. */
export function writeModel(model: Model): string {
  const nodeIds = new Map(model.nodes.map(({ id }, i) => [id, nodeName(i)]))
  const json = {
    version: VERSION,
    modelType: MODEL_TYPE,
    nodes: model.nodes.map((node, i) => ({
      id: nodeName(i),
      label: node.label,
      coordinates: { x: node.x, z: node.z },
      constraints: {
        x: node.constraints.x,
        z: node.constraints.z,
        r: node.constraints.r,
      },
      loads: { fx: node.loads.fx, fz: node.loads.fz, m: node.loads.m },
    })),
    beams: model.elements.map((element, i) => ({
      type: element.type,
      id: elementName(i),
      label: element.label,
      nodeIds: [
        nodeIds.get(element.startNodeId),
        nodeIds.get(element.endNodeId),
      ],
      mass: element.mass,
      material: writeSectionalValues(element),
      ...(element.type !== "truss" && {
        distributedLoads: {
          vi: element.distributedLoad.vi,
          vk: element.distributedLoad.vk,
          ni: element.distributedLoad.ni,
          nk: element.distributedLoad.nk,
        },
        internalHinges: {
          ni: element.hinges.Ni,
          vi: element.hinges.Vi,
          mi: element.hinges.Mi,
          nk: element.hinges.Nk,
          vk: element.hinges.Vk,
          mk: element.hinges.Mk,
        },
      }),
    })),
  }
  return JSON.stringify(json, null, 2) + "\n"
}

function writeSectionalValues(element: Element): Record<string, number> {
  switch (element.type) {
    case "truss":
      return { EA: element.sectionalValues.EA }
    case "ebbeam":
      return {
        EA: element.sectionalValues.EA,
        EI: element.sectionalValues.EI,
      }
    case "ebsbeam":
      return {
        EA: element.sectionalValues.EA,
        EI: element.sectionalValues.EI,
        GA: element.sectionalValues.GAs,
      }
  }
}

type JsonObject = Readonly<Record<string, unknown>>

/**
 * Checks values while reading them. Problems are collected, and a substitute is
 * returned, so that all problems of a file are found at once.
 */
class Reader {
  readonly errors: Message[] = []

  /** `closed`: other fields than the given ones are not allowed. */
  object(
    value: unknown,
    path: string,
    required: readonly string[],
    optional: readonly string[] = [],
    closed = true
  ): JsonObject {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      this.invalid(path, "object")
      return {}
    }
    for (const field of required) {
      if (!Object.hasOwn(value, field)) {
        this.errors.push({ code: "missing-field", path: join(path, field) })
      }
    }
    for (const field of closed ? Object.keys(value) : []) {
      if (!required.includes(field) && !optional.includes(field)) {
        this.errors.push({ code: "unknown-field", path: join(path, field) })
      }
    }
    return value as JsonObject
  }

  array(parent: JsonObject, field: string, path: string): readonly unknown[] {
    const value = parent[field]
    if (Array.isArray(value)) {
      return value
    }
    this.invalidField(parent, field, path, "array")
    return []
  }

  string(parent: JsonObject, field: string, path: string): string {
    const value = parent[field]
    if (typeof value === "string") {
      return value
    }
    this.invalidField(parent, field, path, "string")
    return ""
  }

  number(
    parent: JsonObject,
    field: string,
    path: string,
    kind: "any" | "stiffness" = "any"
  ): number {
    const value = parent[field]
    // Numbers that are too large are read as infinity
    if (
      typeof value === "number" &&
      Number.isFinite(value) &&
      (kind === "any" || isAllowedStiffness(value))
    ) {
      return value
    }
    this.invalidField(
      parent,
      field,
      path,
      kind === "any" ? "number" : "non-negative number"
    )
    return 0
  }

  boolean(parent: JsonObject, field: string, path: string): boolean {
    const value = parent[field]
    if (typeof value === "boolean") {
      return value
    }
    this.invalidField(parent, field, path, "boolean")
    return false
  }

  oneOf<T extends string>(
    parent: JsonObject,
    field: string,
    path: string,
    values: readonly T[]
  ): T {
    const value = parent[field]
    if ((values as readonly unknown[]).includes(value)) {
      return value as T
    }
    this.invalidField(parent, field, path, { oneOf: values })
    return values[0]
  }

  invalid(path: string, expected: Expected): void {
    this.errors.push({ code: "invalid-value", path: path || "File", expected })
  }

  /** Missing fields have been reported by `object`. */
  private invalidField(
    parent: JsonObject,
    field: string,
    path: string,
    expected: Expected
  ): void {
    if (Object.hasOwn(parent, field)) {
      this.invalid(join(path, field), expected)
    }
  }
}

function join(path: string, field: string): string {
  return path === "" ? field : `${path}.${field}`
}

function readRoot(reader: Reader, json: unknown): Model {
  // The schema allows additional fields here, but nowhere else
  const root = reader.object(
    json,
    "",
    ["version", "modelType", "nodes", "beams"],
    [],
    false
  )
  reader.oneOf(root, "version", "", [VERSION])
  reader.oneOf(root, "modelType", "", [MODEL_TYPE])
  return {
    nodes: reader
      .array(root, "nodes", "")
      .map((node, i) => readNode(reader, node, `nodes[${i}]`)),
    elements: reader
      .array(root, "beams", "")
      .map((beam, i) => readElement(reader, beam, `beams[${i}]`)),
  }
}

function readNode(reader: Reader, json: unknown, path: string): Node {
  const node = reader.object(
    json,
    path,
    ["id", "coordinates", "constraints", "loads"],
    ["label"]
  )
  const part = (field: string, fields: string[]) =>
    readPart(reader, node, field, path, fields)

  const coordinates = part("coordinates", ["x", "z"])
  const constraints = part("constraints", ["x", "z", "r"])
  const loads = part("loads", ["fx", "fz", "m"])
  return {
    id: reader.string(node, "id", path),
    label: reader.string(node, "label", path),
    x: reader.number(coordinates, "x", `${path}.coordinates`),
    z: reader.number(coordinates, "z", `${path}.coordinates`),
    constraints: {
      x: reader.boolean(constraints, "x", `${path}.constraints`),
      z: reader.boolean(constraints, "z", `${path}.constraints`),
      r: reader.boolean(constraints, "r", `${path}.constraints`),
    },
    loads: {
      fx: reader.number(loads, "fx", `${path}.loads`),
      fz: reader.number(loads, "fz", `${path}.loads`),
      m: reader.number(loads, "m", `${path}.loads`),
    },
  }
}

const ELEMENT_FIELDS = ["id", "type", "nodeIds", "material"]
const SECTIONAL_VALUES = {
  truss: ["EA"],
  ebbeam: ["EA", "EI"],
  ebsbeam: ["EA", "EI", "GA"],
}

function readElement(reader: Reader, json: unknown, path: string): Element {
  // The type decides which other fields there are, so it is checked first
  const isTruss = (json as { type?: unknown } | null)?.type === "truss"
  const beam = reader.object(
    json,
    path,
    ELEMENT_FIELDS,
    isTruss
      ? ["label", "mass"]
      : ["label", "mass", "distributedLoads", "internalHinges"]
  )
  const type = reader.oneOf(beam, "type", path, ["truss", "ebbeam", "ebsbeam"])

  const nodeIds = reader.array(beam, "nodeIds", path)
  if (
    Array.isArray(beam.nodeIds) &&
    !(nodeIds.length === 2 && nodeIds.every((id) => typeof id === "string"))
  ) {
    reader.invalid(`${path}.nodeIds`, "two node ids")
  }

  const base = {
    id: reader.string(beam, "id", path),
    label: reader.string(beam, "label", path),
    startNodeId: String(nodeIds[0]),
    endNodeId: String(nodeIds[1]),
    mass: reader.number(beam, "mass", path),
  }

  // With an unknown type, there is no telling which values belong here
  const material =
    beam.type === type
      ? readPart(reader, beam, "material", path, SECTIONAL_VALUES[type])
      : {}
  const stiffness = (field: string) =>
    reader.number(material, field, `${path}.material`, "stiffness")

  switch (type) {
    case "truss":
      return { ...base, type, sectionalValues: { EA: stiffness("EA") } }
    case "ebbeam":
      return {
        ...base,
        type,
        sectionalValues: { EA: stiffness("EA"), EI: stiffness("EI") },
        distributedLoad: readDistributedLoad(reader, beam, path),
        hinges: readHinges(reader, beam, path),
      }
    case "ebsbeam":
      return {
        ...base,
        type,
        sectionalValues: {
          EA: stiffness("EA"),
          EI: stiffness("EI"),
          GAs: stiffness("GA"),
        },
        distributedLoad: readDistributedLoad(reader, beam, path),
        hinges: readHinges(reader, beam, path),
      }
  }
}

function readDistributedLoad(
  reader: Reader,
  beam: JsonObject,
  path: string
): DistributedLoad {
  const field = "distributedLoads"
  if (!Object.hasOwn(beam, field)) {
    return NO_DISTRIBUTED_LOAD
  }
  const loads = readPart(reader, beam, field, path, ["vi", "vk", "ni", "nk"])
  const read = (name: string) => reader.number(loads, name, `${path}.${field}`)
  return { vi: read("vi"), vk: read("vk"), ni: read("ni"), nk: read("nk") }
}

function readHinges(reader: Reader, beam: JsonObject, path: string): Hinges {
  const field = "internalHinges"
  if (!Object.hasOwn(beam, field)) {
    return NO_HINGES
  }
  const hinges = readPart(reader, beam, field, path, [
    "ni",
    "vi",
    "mi",
    "nk",
    "vk",
    "mk",
  ])
  const read = (name: string) =>
    reader.boolean(hinges, name, `${path}.${field}`)
  return {
    Ni: read("ni"),
    Vi: read("vi"),
    Mi: read("mi"),
    Nk: read("nk"),
    Vk: read("vk"),
    Mk: read("mk"),
  }
}

/** An object inside of a node or element. All of its fields are required. */
function readPart(
  reader: Reader,
  parent: JsonObject,
  field: string,
  path: string,
  fields: readonly string[]
): JsonObject {
  return Object.hasOwn(parent, field)
    ? reader.object(parent[field], `${path}.${field}`, fields)
    : {}
}

function checkReferences(model: Model, errors: Message[]): void {
  const checkIds = (
    items: readonly { readonly id: string }[],
    item: "node" | "beam"
  ) => {
    const ids = new Set<string>()
    for (const { id } of items) {
      if (id.trim() === "") {
        errors.push({ code: "empty-id", item })
      } else if (ids.has(id)) {
        errors.push({ code: "duplicate-id", item, id })
      }
      ids.add(id)
    }
    return ids
  }
  const nodeIds = checkIds(model.nodes, "node")
  checkIds(model.elements, "beam")

  for (const { id, startNodeId, endNodeId } of model.elements) {
    for (const nodeId of [startNodeId, endNodeId]) {
      if (!nodeIds.has(nodeId)) {
        errors.push({ code: "unknown-node", elementId: id, nodeId })
      }
    }
  }
}

/** The same warnings as in JBeam, in the same order. */
function findWarnings({ nodes, elements }: Model): Message[] {
  const warnings: Message[] = []
  if (nodes.length === 0) {
    warnings.push({ code: "no-nodes" })
  }
  if (elements.length === 0) {
    warnings.push({ code: "no-elements" })
  }

  const connected = new Set<string>()
  for (const element of elements) {
    connected.add(element.startNodeId).add(element.endNodeId)
    if (element.startNodeId === element.endNodeId) {
      warnings.push({ code: "same-node-twice", elementId: element.id })
    }
    for (const [field, value] of Object.entries(
      writeSectionalValues(element)
    )) {
      if (isNonPositiveStiffness(value)) {
        warnings.push({
          code: "non-positive-stiffness",
          elementId: element.id,
          elementType: element.type === "truss" ? "truss" : "beam",
          field,
          value,
        })
      }
    }
  }

  for (const { id } of nodes) {
    if (!connected.has(id)) {
      warnings.push({ code: "unconnected-node", nodeId: id })
    }
  }

  const places = new Map<string, string>()
  for (const { id, x, z } of nodes) {
    const place = `${x.toFixed(6)},${z.toFixed(6)}`
    const other = places.get(place)
    if (other === undefined) {
      places.set(place, id)
    } else {
      warnings.push({ code: "coincident-nodes", nodeIds: [other, id] })
    }
  }
  return warnings
}
