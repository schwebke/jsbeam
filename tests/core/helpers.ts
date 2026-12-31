import { readFileSync } from "node:fs"
import { readModel } from "../../src/core/file-format.ts"
import {
  NO_DISTRIBUTED_LOAD,
  NO_HINGES,
  type EBBeam,
  type EBSBeam,
  type Model,
  type Node,
  type Truss,
} from "../../src/core/model.ts"

const REFERENCE = new URL("../reference/", import.meta.url)

export function readReference(path: string): string {
  return readFileSync(new URL(path, REFERENCE), "utf8")
}

export function referenceModel(name: string): Model {
  return readModel(readReference(`models/${name}.json`)).model
}

/** `constraints` lists the constrained directions, such as "xz". */
export function node(
  id: string,
  x: number,
  z: number,
  constraints = "",
  loads: Partial<Node["loads"]> = {}
): Node {
  return {
    id,
    label: "",
    x,
    z,
    constraints: {
      x: constraints.includes("x"),
      z: constraints.includes("z"),
      r: constraints.includes("r"),
    },
    loads: { fx: 0, fz: 0, m: 0, ...loads },
  }
}

function base(startNodeId: string, endNodeId: string) {
  return {
    id: `${startNodeId}-${endNodeId}`,
    label: "",
    startNodeId,
    endNodeId,
    mass: 1,
  }
}

export function truss(
  start: string,
  end: string,
  other: Partial<Truss> = {}
): Truss {
  return {
    ...base(start, end),
    type: "truss",
    sectionalValues: { EA: 1e5 },
    ...other,
  }
}

export function ebBeam(
  start: string,
  end: string,
  other: Partial<EBBeam> = {}
): EBBeam {
  return {
    ...base(start, end),
    type: "ebbeam",
    sectionalValues: { EA: 1e5, EI: 1e4 },
    distributedLoad: NO_DISTRIBUTED_LOAD,
    hinges: NO_HINGES,
    ...other,
  }
}

export function ebsBeam(
  start: string,
  end: string,
  other: Partial<EBSBeam> = {}
): EBSBeam {
  return {
    ...base(start, end),
    type: "ebsbeam",
    sectionalValues: { EA: 1e5, EI: 1e4, GAs: 5e3 },
    distributedLoad: NO_DISTRIBUTED_LOAD,
    hinges: NO_HINGES,
    ...other,
  }
}
