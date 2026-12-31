/**
 * The inputs of a calculation. Models are never changed in place: every edit
 * produces a new model.
 */
export interface Model {
  readonly nodes: readonly Node[]
  readonly elements: readonly Element[]
}

export interface Node {
  /** Unique among the nodes of a model. */
  readonly id: string
  readonly label: string
  readonly x: number
  readonly z: number
  readonly constraints: Constraints
  readonly loads: NodalLoads
}

/** True if the direction is constrained. `r` is the rotation. */
export interface Constraints {
  readonly x: boolean
  readonly z: boolean
  readonly r: boolean
}

export interface NodalLoads {
  readonly fx: number
  readonly fz: number
  readonly m: number
}

export type Element = Truss | EBBeam | EBSBeam

interface ElementBase {
  /** Unique among the elements of a model. */
  readonly id: string
  readonly label: string
  readonly startNodeId: string
  readonly endNodeId: string
  /** Mass per length. */
  readonly mass: number
}

export interface Truss extends ElementBase {
  readonly type: "truss"
  readonly sectionalValues: { readonly EA: number }
}

interface BeamBase extends ElementBase {
  readonly distributedLoad: DistributedLoad
  readonly hinges: Hinges
}

export interface EBBeam extends BeamBase {
  readonly type: "ebbeam"
  readonly sectionalValues: { readonly EA: number; readonly EI: number }
}

export interface EBSBeam extends BeamBase {
  readonly type: "ebsbeam"
  readonly sectionalValues: {
    readonly EA: number
    readonly EI: number
    readonly GAs: number
  }
}

export interface DistributedLoad {
  readonly vi: number
  readonly vk: number
  readonly ni: number
  readonly nk: number
}

/** True if the stress resultant is released by a hinge at the element's end. */
export interface Hinges {
  readonly Ni: boolean
  readonly Vi: boolean
  readonly Mi: boolean
  readonly Nk: boolean
  readonly Vk: boolean
  readonly Mk: boolean
}

export const NO_DISTRIBUTED_LOAD: DistributedLoad = {
  vi: 0,
  vk: 0,
  ni: 0,
  nk: 0,
}

export const NO_HINGES: Hinges = {
  Ni: false,
  Vi: false,
  Mi: false,
  Nk: false,
  Vk: false,
  Mk: false,
}
