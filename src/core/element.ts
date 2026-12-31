// Ported from JBeam's Beam, Truss, EBBeam and EBSBeam.
import {
  invert,
  multiply,
  multiplyVector,
  sub,
  transpose,
  zeros,
  type Matrix,
  type Vector,
} from "./math/matrix.ts"
import {
  NO_DISTRIBUTED_LOAD,
  type DistributedLoad,
  type EBBeam,
  type EBSBeam,
  type Element,
  type Node,
} from "./model.ts"

/**
 * Matrices of an element. The order of its DOFs is x, z, rotation at the start,
 * then the same at the end.
 */
export interface ElementMatrices {
  readonly length: number
  /** From global to local coordinates. */
  readonly a: Matrix
  /** Local stiffness matrix, after condensation of internal hinges. */
  readonly Sl: Matrix
  /** Global stiffness matrix. */
  readonly Sg: Matrix
  /** Local lumped mass matrix. */
  readonly Ml: Matrix
  /** Global lumped mass matrix. */
  readonly Mg: Matrix
  /** Local load vector, after condensation of internal hinges. */
  readonly Ll: Vector
  /** Global load vector. */
  readonly Lg: Vector
  /** Needed to find the displacements at the hinges. */
  readonly condensation: Condensation | null
}

/** Static condensation: index a stands for released DOFs, b for the others. */
interface Condensation {
  readonly released: readonly number[]
  readonly kept: readonly number[]
  readonly invKaa: Matrix
  readonly Kab: Matrix
  readonly Pa: Vector
}

/** Stress resultants and displacements of an element. */
export interface ElementResult {
  readonly length: number
  /** The load these results belong to. Eigenmodes have none. */
  readonly distributedLoad: DistributedLoad
  readonly Ni: number
  readonly Vi: number
  readonly Mi: number
  readonly Nk: number
  readonly Vk: number
  readonly Mk: number
  /**
   * Local displacements of the element's ends. At hinges, they differ from
   * those of the nodes.
   */
  readonly endDisplacements: Vector
  /** Displacements of its nodes, also in local coordinates. */
  readonly nodeDisplacements: Vector
}

/** Normal force at the relative position f, from 0 (start) to 1 (end). */
export function normalForce(e: ElementResult, f: number): number {
  return f * e.Nk + (1 - f) * e.Ni
}

/** Shear force at the relative position f, from 0 (start) to 1 (end). */
export function shearForce(e: ElementResult, f: number): number {
  const { vi, vk } = e.distributedLoad
  const l = e.length
  const x = f * l
  return e.Vi - vi * x - ((vk - vi) / l) * ((x * x) / 2)
}

/** Moment at the relative position f, from 0 (start) to 1 (end). */
export function moment(e: ElementResult, f: number): number {
  const { vi, vk } = e.distributedLoad
  const l = e.length
  const x = f * l
  return (
    e.Mi + e.Vi * x - vi * x * x * 0.5 - ((vk - vi) / l) * ((x * x * x) / 6)
  )
}

export function elementLength(n1: Node, n2: Node): number {
  const dx = n2.x - n1.x
  const dz = n2.z - n1.z
  return Math.sqrt(dx * dx + dz * dz)
}

export function distributedLoadOf(element: Element): DistributedLoad {
  return element.type === "truss"
    ? NO_DISTRIBUTED_LOAD
    : element.distributedLoad
}

/** Numbers of the released DOFs. */
export function releasedDofs(element: Element): number[] {
  if (element.type === "truss") {
    return []
  }
  const { Ni, Vi, Mi, Nk, Vk, Mk } = element.hinges
  return [Ni, Vi, Mi, Nk, Vk, Mk].flatMap((hinged, dof) =>
    hinged ? [dof] : []
  )
}

/**
 * The element must have a length, and its hinges must not allow it to move on
 * its own, see `findMechanism`.
 */
export function calculateElementMatrices(
  element: Element,
  n1: Node,
  n2: Node
): ElementMatrices {
  const l = elementLength(n1, n2)
  let Sl = localStiffness(element, l)
  let Ll = localLoad(element, l)
  let condensation: Condensation | null = null

  const released = releasedDofs(element)
  if (released.length > 0) {
    const kept = [0, 1, 2, 3, 4, 5].filter((dof) => !released.includes(dof))
    const block = (rows: number[], cols: number[]) =>
      rows.map((i) => cols.map((j) => Sl[i][j]))

    const Kab = block(released, kept)
    const Kba = block(kept, released)
    const invKaa = invert(block(released, released))
    const Pa = released.map((dof) => Ll[dof])
    condensation = { released, kept, invKaa, Kab, Pa }

    const Kred = sub(block(kept, kept), multiply(Kba, multiply(invKaa, Kab)))
    const correction = multiplyVector(multiply(Kba, invKaa), Pa)
    const Sred = zeros(6, 6)
    const Lred = new Array<number>(6).fill(0)
    kept.forEach((i, bi) => {
      kept.forEach((j, bj) => {
        Sred[i][j] = Kred[bi][bj]
      })
      Lred[i] = Ll[i] - correction[bi]
    })
    Sl = Sred
    Ll = Lred
  }

  const Ml = localMass(element, l)
  const a = transformation(n1, n2)
  const aT = transpose(a)
  return {
    length: l,
    a,
    Sl,
    Sg: multiply(multiply(aT, Sl), a),
    Ml,
    Mg: multiply(multiply(aT, Ml), a),
    Ll,
    Lg: multiplyVector(aT, Ll),
    condensation,
  }
}

function localStiffness(element: Element, l: number): Matrix {
  const { EA } = element.sectionalValues
  const Sl = zeros(6, 6)
  Sl[0][0] = Sl[3][3] = EA / l
  Sl[0][3] = Sl[3][0] = -EA / l

  switch (element.type) {
    case "truss":
      break
    case "ebbeam": {
      const { EI } = element.sectionalValues
      Sl[1][1] = (12 * EI) / (l * l * l)
      Sl[1][2] = Sl[2][1] = (-6 * EI) / (l * l)
      Sl[1][4] = Sl[4][1] = (-12 * EI) / (l * l * l)
      Sl[1][5] = Sl[5][1] = (-6 * EI) / (l * l)
      Sl[2][2] = (4 * EI) / l
      Sl[2][4] = Sl[4][2] = (6 * EI) / (l * l)
      Sl[2][5] = Sl[5][2] = (2 * EI) / l
      Sl[4][4] = (12 * EI) / (l * l * l)
      Sl[4][5] = Sl[5][4] = (6 * EI) / (l * l)
      Sl[5][5] = (4 * EI) / l
      break
    }
    case "ebsbeam": {
      const { EI } = element.sectionalValues
      const psi = shearParameter(element, l)
      Sl[1][1] = (12 * psi * EI) / (l * l * l)
      Sl[1][2] = Sl[2][1] = (-6 * psi * EI) / (l * l)
      Sl[1][4] = Sl[4][1] = (-12 * psi * EI) / (l * l * l)
      Sl[1][5] = Sl[5][1] = (-6 * psi * EI) / (l * l)
      Sl[2][2] = ((1 + 3 * psi) * EI) / l
      Sl[2][4] = Sl[4][2] = (6 * psi * EI) / (l * l)
      Sl[2][5] = Sl[5][2] = ((-1 + 3 * psi) * EI) / l
      Sl[4][4] = (12 * psi * EI) / (l * l * l)
      Sl[4][5] = Sl[5][4] = (6 * psi * EI) / (l * l)
      Sl[5][5] = ((1 + 3 * psi) * EI) / l
      break
    }
  }
  return Sl
}

function shearParameter(element: EBSBeam, l: number): number {
  const { EI, GAs } = element.sectionalValues
  if (EI === 0) {
    // Avoids 0/0 if GAs is 0, too
    return 1
  }
  return 1 / (1 + 12 * (EI / (l * l * GAs)))
}

function localLoad(element: Element, l: number): Vector {
  if (element.type === "truss") {
    return [0, 0, 0, 0, 0, 0]
  }
  const { ni, nk } = element.distributedLoad
  const [Vi, Mi, Vk, Mk] =
    element.type === "ebbeam"
      ? transverseLoadEBBeam(element, l)
      : transverseLoadEBSBeam(element, l)
  return [(-(2 * ni + nk) * l) / 6, Vi, Mi, (-(ni + 2 * nk) * l) / 6, Vk, Mk]
}

function transverseLoadEBBeam(element: EBBeam, l: number): Vector {
  const { vi, vk } = element.distributedLoad
  return [
    -(l / 60) * (21 * vi + 9 * vk),
    ((l * l) / 60) * (3 * vi + 2 * vk),
    -(l / 60) * (9 * vi + 21 * vk),
    -((l * l) / 60) * (2 * vi + 3 * vk),
  ]
}

function transverseLoadEBSBeam(element: EBSBeam, l: number): Vector {
  const { vi, vk } = element.distributedLoad
  const psi = shearParameter(element, l)
  const p2 = [(vi + vk) / 2, (vk - vi) / 2]
  const p1 = [
    [30, -10 - 2 * psi],
    [-5 * l, l * psi],
    [30, 10 + 2 * psi],
    [5 * l, l * psi],
  ]
  return multiplyVector(p1, p2).map((value) => (-l / 60) * value)
}

/** Half of the mass at each end. Rotations have no mass. */
function localMass(element: Element, l: number): Matrix {
  const Ml = zeros(6, 6)
  Ml[0][0] = Ml[1][1] = Ml[3][3] = Ml[4][4] = 0.5 * element.mass * l
  return Ml
}

function transformation(n1: Node, n2: Node): Matrix {
  const a = zeros(6, 6)
  const alpha = Math.atan2(n2.z - n1.z, n2.x - n1.x)
  a[0][0] = a[1][1] = a[3][3] = a[4][4] = Math.cos(alpha)
  a[0][1] = a[3][4] = Math.sin(alpha)
  a[1][0] = a[4][3] = -Math.sin(alpha)
  a[2][2] = a[5][5] = 1
  return a
}

/**
 * Stress resultants of an element from the global displacements of its nodes.
 */
export function calculateElementResult(
  element: Element,
  matrices: ElementMatrices,
  globalDisplacements: Vector
): ElementResult {
  const { a, Sl, Ll, condensation } = matrices
  const vl = multiplyVector(a, globalDisplacements)
  const nodeDisplacements = [...vl]

  // The true displacements of the element's ends at hinges
  if (condensation) {
    const { released, kept, invKaa, Kab, Pa } = condensation
    const rb = kept.map((dof) => vl[dof])
    const ra = multiplyVector(
      invKaa,
      multiplyVector(Kab, rb).map((value, i) => -Pa[i] - value)
    )
    released.forEach((dof, i) => {
      vl[dof] = ra[i]
    })
  }

  const Rl = multiplyVector(Sl, vl).map((value, dof) => value + Ll[dof])
  return {
    length: matrices.length,
    distributedLoad: distributedLoadOf(element),
    Ni: -Rl[0],
    Vi: -Rl[1],
    Mi: -Rl[2],
    Nk: Rl[3],
    Vk: Rl[4],
    Mk: Rl[5],
    endDisplacements: vl,
    nodeDisplacements,
  }
}
