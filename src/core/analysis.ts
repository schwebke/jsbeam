// Ported from JBeam's Model. Unlike there, results are kept apart from the
// model. docs/adr/0001 lists where they differ from JBeam's on purpose.
import {
  calculateElementMatrices,
  calculateElementResult,
  elementLength,
  type ElementMatrices,
  type ElementResult,
} from "./element.ts"
import {
  cyclJac,
  DEFAULT_STOP_CONDITIONS,
  type StopConditions,
} from "./math/eigen.ts"
import {
  invert,
  multiply,
  multiplyVector,
  transpose,
  zeros,
  type Matrix,
  type Vector,
} from "./math/matrix.ts"
import { cholesky, SolverError } from "./math/solver.ts"
import { findMechanism, isElementKinematic } from "./mechanism.ts"
import { formatMessage, type Direction, type Message } from "./messages.ts"
import {
  NO_DISTRIBUTED_LOAD,
  type Element,
  type Model,
  type Node,
} from "./model.ts"
import { displayName, elementName, nodeName } from "./names.ts"

export interface StaticAnalysis extends Results {
  readonly analysis: "static"
  readonly system: System
}

export interface ModalAnalysis {
  readonly analysis: "modal"
  readonly system: System
  /** Sorted by frequency. There is at least one. */
  readonly eigenmodes: readonly Eigenmode[]
}

/** Scaled to a largest displacement or rotation of 0.01. */
export interface Eigenmode extends Results {
  readonly frequency: number
}

/** Results in the order of the model's nodes and elements. */
export interface Results {
  readonly nodes: readonly NodeResult[]
  readonly elements: readonly ElementResult[]
}

export interface NodeResult {
  readonly dx: number
  readonly dz: number
  readonly dr: number
  /** Support reactions, null in directions that are not constrained. */
  readonly rfx: number | null
  readonly rfz: number | null
  readonly rm: number | null
}

/** What is known before solving, in the order of the model's elements. */
export interface System {
  /** Number of global degrees of freedom. */
  readonly dofCount: number
  readonly elements: readonly SystemElement[]
}

export interface SystemElement extends ElementMatrices {
  /** Global DOF for each of the 6 element DOFs from 1, or 0 if constrained. */
  readonly locationVector: readonly number[]
}

/** Tells the user why a model cannot be calculated. */
export class AnalysisError extends Error {
  readonly detail: Message

  constructor(detail: Message) {
    super(formatMessage(detail))
    this.name = "AnalysisError"
    this.detail = detail
  }
}

/** Static analysis. Throws an `AnalysisError` if it is not possible. */
export function calculateStatic(model: Model): StaticAnalysis {
  const { nodeDofs, system } = setUp(model)
  const { K, p } = assemble(model, nodeDofs, system)

  solving(() => cholesky(K, p))

  const results = postCalculate(model, nodeDofs, system, p)
  return { analysis: "static", system, ...results }
}

/** Modal analysis. Throws an `AnalysisError` if it is not possible. */
export function calculateModal(
  model: Model,
  stop: StopConditions = DEFAULT_STOP_CONDITIONS
): ModalAnalysis {
  const { nodeDofs, system } = setUp(model)

  // Eigenmodes are free vibrations, so loads must not have an effect
  const unloaded = withoutLoads(model)
  const unloadedSystem = {
    ...system,
    elements: calculateElements(unloaded, nodeDofs),
  }
  const { K, M } = assemble(unloaded, nodeDofs, unloadedSystem)

  // M is diagonal, so there are as many positive eigenvalues as DOFs with mass
  const modeCount = M.filter((row, i) => row[i] > 0).length
  if (modeCount === 0) {
    throw new AnalysisError({ code: "no-mass" })
  }

  const { frequencies, vectors } = solving(() =>
    solveEigenproblem(K, M, modeCount, stop)
  )
  const eigenmodes = vectors.map((vector, i) => ({
    frequency: frequencies[i],
    ...postCalculate(unloaded, nodeDofs, unloadedSystem, vector),
  }))
  return { analysis: "modal", system, eigenmodes }
}

function solveEigenproblem(
  K: Matrix,
  M: Matrix,
  modeCount: number,
  stop: StopConditions
): { frequencies: number[]; vectors: Vector[] } {
  const r = K.length

  // Reduction to the standard eigenvalue problem
  cholesky(K, new Array<number>(r).fill(1))
  const LK = K.map((row, i) => row.map((value, j) => (j <= i ? value : 0)))
  const invLKT = invert(transpose(LK))
  const invLK = transpose(invLKT)
  const A = multiply(invLK, multiply(M, invLKT))

  const V = cyclJac(A, stop)

  // The largest eigenvalues belong to the lowest frequencies
  const order = A.map((_, i) => i)
    .sort((i, j) => A[j][j] - A[i][i])
    .slice(0, modeCount)

  // Back-transformation
  return {
    frequencies: order.map(
      (index) => Math.sqrt(1 / A[index][index]) / (2 * Math.PI)
    ),
    vectors: order.map((index) => {
      const vector = multiplyVector(
        invLKT,
        V.map((row) => row[index])
      )
      const scale = vector.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      return vector.map((value) => (0.01 * value) / scale)
    }),
  }
}

/** Global DOFs of a node from 1, or 0 if constrained. */
type NodeDofs = Readonly<Record<Direction, number>>

const DIRECTIONS: readonly Direction[] = ["x", "z", "r"]

/**
 * Numbers the global DOFs and calculates the element matrices. Makes sure that
 * the structure cannot move freely.
 */
function setUp(model: Model): {
  nodeDofs: Map<string, NodeDofs>
  system: System
} {
  let dofCount = 0
  const nodeDofs = new Map<string, NodeDofs>()
  for (const { id, constraints } of model.nodes) {
    nodeDofs.set(id, {
      x: constraints.x ? 0 : ++dofCount,
      z: constraints.z ? 0 : ++dofCount,
      r: constraints.r ? 0 : ++dofCount,
    })
  }
  if (dofCount === 0) {
    throw new AnalysisError({ code: "no-dofs" })
  }

  const elements = calculateElements(model, nodeDofs)
  const movable = findMechanism(
    elements.map((matrices, i) => ({
      ...matrices,
      element: model.elements[i],
    })),
    dofCount
  )
  if (movable.length > 0) {
    throw new AnalysisError({
      code: "kinematic",
      movements: model.nodes.flatMap((node, i) =>
        DIRECTIONS.filter((direction) =>
          movable.includes(get(nodeDofs, node.id)[direction] - 1)
        ).map((direction) => ({
          node: displayName(node.label, nodeName(i)),
          nodeId: node.id,
          direction,
        }))
      ),
    })
  }
  return { nodeDofs, system: { dofCount, elements } }
}

function calculateElements(
  model: Model,
  nodeDofs: Map<string, NodeDofs>
): SystemElement[] {
  const nodes = new Map(model.nodes.map((node) => [node.id, node]))
  return model.elements.map((element, index) => {
    const n1 = get(nodes, element.startNodeId)
    const n2 = get(nodes, element.endNodeId)
    checkElement(element, index, n1, n2)

    const d1 = get(nodeDofs, n1.id)
    const d2 = get(nodeDofs, n2.id)
    return {
      ...solving(() => calculateElementMatrices(element, n1, n2)),
      locationVector: [d1.x, d1.z, d1.r, d2.x, d2.z, d2.r],
    }
  })
}

function checkElement(
  element: Element,
  index: number,
  n1: Node,
  n2: Node
): void {
  const name = () => displayName(element.label, elementName(index))
  if (elementLength(n1, n2) === 0) {
    throw new AnalysisError({
      code: "element-without-length",
      element: name(),
      elementId: element.id,
    })
  }
  if (isElementKinematic(element)) {
    throw new AnalysisError({
      code: "element-kinematic",
      element: name(),
      elementId: element.id,
    })
  }
}

/** Global stiffness matrix K, mass matrix M and load vector p. */
function assemble(
  model: Model,
  nodeDofs: Map<string, NodeDofs>,
  { dofCount, elements }: System
): { K: Matrix; M: Matrix; p: Vector } {
  const K = zeros(dofCount, dofCount)
  const M = zeros(dofCount, dofCount)
  const p = new Array<number>(dofCount).fill(0)

  for (const { locationVector, Sg, Mg, Lg } of elements) {
    locationVector.forEach((row, i) => {
      if (row === 0) {
        return
      }
      locationVector.forEach((col, j) => {
        if (col !== 0) {
          K[row - 1][col - 1] += Sg[i][j]
          M[row - 1][col - 1] += Mg[i][j]
        }
      })
      p[row - 1] -= Lg[i]
    })
  }

  for (const { id, loads } of model.nodes) {
    const dofs = get(nodeDofs, id)
    if (dofs.x !== 0) {
      p[dofs.x - 1] += loads.fx
    }
    if (dofs.z !== 0) {
      p[dofs.z - 1] += loads.fz
    }
    if (dofs.r !== 0) {
      p[dofs.r - 1] += loads.m
    }
  }
  return { K, M, p }
}

/** Everything that follows from the global displacements p. */
function postCalculate(
  model: Model,
  nodeDofs: Map<string, NodeDofs>,
  system: System,
  p: Vector
): Results {
  if (!p.every(Number.isFinite)) {
    throw new AnalysisError({ code: "not-solvable" })
  }
  const displacement = (dof: number) => (dof === 0 ? 0 : p[dof - 1])

  const elements = model.elements.map((element, i) =>
    calculateElementResult(
      element,
      system.elements[i],
      system.elements[i].locationVector.map(displacement)
    )
  )

  // End forces of the elements in global coordinates, summed up at each node
  const reactions = new Map(model.nodes.map(({ id }) => [id, [0, 0, 0]]))
  model.elements.forEach((element, i) => {
    const { Ni, Vi, Mi, Nk, Vk, Mk } = elements[i]
    const Sg = multiplyVector(transpose(system.elements[i].a), [
      -Ni,
      -Vi,
      -Mi,
      Nk,
      Vk,
      Mk,
    ])
    const start = get(reactions, element.startNodeId)
    const end = get(reactions, element.endNodeId)
    for (let n = 0; n < 3; ++n) {
      start[n] += Sg[n]
      end[n] += Sg[n + 3]
    }
  })

  const nodes = model.nodes.map(({ id, constraints, loads }) => {
    const dofs = get(nodeDofs, id)
    const [fx, fz, m] = get(reactions, id)
    return {
      dx: displacement(dofs.x),
      dz: displacement(dofs.z),
      dr: displacement(dofs.r),
      // JBeam leaves out the loads
      rfx: constraints.x ? fx - loads.fx : null,
      rfz: constraints.z ? fz - loads.fz : null,
      rm: constraints.r ? m - loads.m : null,
    }
  })
  return { nodes, elements }
}

function withoutLoads(model: Model): Model {
  return {
    nodes: model.nodes.map((node) => ({
      ...node,
      loads: { fx: 0, fz: 0, m: 0 },
    })),
    elements: model.elements.map((element) =>
      element.type === "truss"
        ? element
        : { ...element, distributedLoad: NO_DISTRIBUTED_LOAD }
    ),
  }
}

function solving<T>(solve: () => T): T {
  try {
    return solve()
  } catch (error) {
    if (error instanceof SolverError) {
      throw new AnalysisError({ code: "not-solvable" })
    }
    throw error
  }
}

function get<T>(map: ReadonlyMap<string, T>, id: string): T {
  const value = map.get(id)
  if (value === undefined) {
    throw new Error(`Model refers to an unknown node: ${id}`)
  }
  return value
}
