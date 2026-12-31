/**
 * What the core reports to the user, as data, so that every user interface can
 * put it into words in its own language. `formatMessage` is the English text.
 */
export type Message =
  // Files
  | { readonly code: "invalid-json"; readonly detail: string }
  | { readonly code: "missing-field"; readonly path: string }
  | { readonly code: "unknown-field"; readonly path: string }
  | {
      readonly code: "invalid-value"
      readonly path: string
      readonly expected: Expected
    }
  | { readonly code: "empty-id"; readonly item: ItemKind }
  | {
      readonly code: "duplicate-id"
      readonly item: ItemKind
      readonly id: string
    }
  | {
      readonly code: "unknown-node"
      readonly elementId: string
      readonly nodeId: string
    }
  | { readonly code: "no-nodes" }
  | { readonly code: "no-elements" }
  | { readonly code: "same-node-twice"; readonly elementId: string }
  | {
      readonly code: "non-positive-stiffness"
      readonly elementId: string
      readonly elementType: "truss" | "beam"
      /** As named in files. */
      readonly field: string
      readonly value: number
    }
  | { readonly code: "unconnected-node"; readonly nodeId: string }
  | {
      readonly code: "coincident-nodes"
      readonly nodeIds: readonly [string, string]
    }
  // Calculation
  | { readonly code: "no-dofs" }
  | {
      readonly code: "element-without-length"
      readonly element: string
      readonly elementId: string
    }
  | {
      readonly code: "element-kinematic"
      readonly element: string
      readonly elementId: string
    }
  | {
      readonly code: "kinematic"
      /** Only nodes that can move on their own, so there can be none. */
      readonly movements: readonly Movement[]
    }
  | { readonly code: "no-mass" }
  | { readonly code: "not-solvable" }

export type ItemKind = "node" | "beam"

export type Expected =
  | "object"
  | "array"
  | "string"
  | "number"
  | "non-negative number"
  | "boolean"
  | "two node ids"
  | { readonly oneOf: readonly string[] }

export type Direction = "x" | "z" | "r"

export interface Movement {
  /** Display name of the node. */
  readonly node: string
  readonly nodeId: string
  readonly direction: Direction
}

/** The texts JBeam has, too, are the same as there. */
export function formatMessage(m: Message): string {
  switch (m.code) {
    case "invalid-json":
      return `Not a valid JSON file: ${m.detail}`
    case "missing-field":
      return `${m.path} is missing`
    case "unknown-field":
      return `${m.path} is not a known field`
    case "invalid-value":
      return `${m.path} must be ${formatExpected(m.expected)}`
    case "empty-id":
      return `${m.item === "node" ? "Node" : "Beam"} has null or empty ID`
    case "duplicate-id":
      return `Duplicate ${m.item} ID found: ${m.id}`
    case "unknown-node":
      return `Beam ${m.elementId} references non-existent node: ${m.nodeId}`
    case "no-nodes":
      return "Model contains no nodes"
    case "no-elements":
      return "Model contains no beams"
    case "same-node-twice":
      return `Beam ${m.elementId} references the same node twice`
    case "non-positive-stiffness": {
      const type = m.elementType === "truss" ? "Truss" : "Beam"
      const value = Number.isInteger(m.value) ? m.value.toFixed(1) : m.value
      return `${type} ${m.elementId} has non-positive ${m.field}: ${value}`
    }
    case "unconnected-node":
      return `Node ${m.nodeId} is not connected to any beam`
    case "coincident-nodes":
      return `Nodes ${m.nodeIds[0]} and ${m.nodeIds[1]} have coincident coordinates`
    case "no-dofs":
      return "Nothing to calculate: no node can move"
    case "element-without-length":
      return `${m.element} has no length: its nodes are at the same place`
    case "element-kinematic":
      return `${m.element} is kinematic: its hinges allow it to move without its nodes`
    case "kinematic":
      return (
        "The structure is kinematic: " +
        (m.movements.length === 0
          ? "it can move without deforming"
          : m.movements
              .map(({ node, direction }) =>
                direction === "r"
                  ? `${node} can rotate freely`
                  : `${node} can move freely in ${direction} direction`
              )
              .join(", "))
      )
    case "no-mass":
      return "Modal analysis needs mass on elements that can move"
    case "not-solvable":
      return "The calculation failed, probably because very large and very small stiffnesses are combined"
  }
}

function formatExpected(expected: Expected): string {
  if (typeof expected === "object") {
    return expected.oneOf.map((value) => `"${value}"`).join(" or ")
  }
  switch (expected) {
    case "object":
    case "array":
      return `an ${expected}`
    case "two node ids":
      return "an array of two node ids"
    default:
      return `a ${expected}`
  }
}
