import type { Matrix, Vector } from "./math/matrix.ts"
import type { Element } from "./model.ts"

/**
 * Relative size below which a deformation counts as zero. Rounding errors stay
 * far below, and real structures far above, even long chains of elements.
 */
const TOLERANCE = 1e-10

export interface MechanismElement {
  readonly element: Element
  readonly length: number
  /** From global to local coordinates. */
  readonly a: Matrix
  /** Global DOF for each of the 6 element DOFs from 1, or 0 if constrained. */
  readonly locationVector: readonly number[]
}

/** True if hinges allow a part of the element to move without its nodes. */
export function isElementKinematic(element: Element): boolean {
  if (element.type === "truss") {
    return false
  }
  const { Ni, Vi, Mi, Nk, Vk, Mk } = element.hinges
  const count = (...released: boolean[]) => released.filter(Boolean).length
  const { EA } = element.sectionalValues

  const axial = count(Ni, Nk)
  if (axial > (EA > 0 ? 1 : 0)) {
    return true
  }
  const bending = count(Vi, Vk, Mi, Mk)
  if (bending === 0) {
    return false
  }
  // Shear force is constant along the element, so it can be released only once
  const shear = count(Vi, Vk, !hasShearStiffness(element))
  return !hasBendingStiffness(element) || shear > 1 || shear + count(Mi, Mk) > 2
}

/**
 * Finds the DOFs that can move although no element deforms. Constraining all of
 * them keeps the structure in place.
 *
 * This only looks at the geometry, not at the stiffness matrix, where a
 * mechanism is hard to tell from large differences in stiffness. A DOF can move
 * if the deformations it causes are a combination of those of the DOFs before.
 */
export function findMechanism(
  elements: readonly MechanismElement[],
  dofCount: number
): number[] {
  // Deformations caused by a unit displacement of each DOF
  const columns: Vector[] = Array.from({ length: dofCount }, () => [])
  // The size a deformation usually has. The columns themselves do not tell, as
  // they can consist of rounding errors: cos(90°) is not exactly 0.
  const sizes = new Array<number>(dofCount).fill(0)
  let rows = 0
  for (const { element, length, a, locationVector } of elements) {
    for (const local of deformations(element, length)) {
      for (const column of columns) {
        column.push(0)
      }
      locationVector.forEach((dof, j) => {
        if (dof !== 0) {
          const isRotation = j === 2 || j === 5
          sizes[dof - 1] = Math.max(sizes[dof - 1], isRotation ? length : 1)
          for (let i = 0; i < 6; ++i) {
            columns[dof - 1][rows] += local[i] * a[i][j]
          }
        }
      })
      ++rows
    }
  }

  // Gram-Schmidt orthogonalization
  const movable: number[] = []
  const basis: Vector[] = []
  columns.forEach((column, dof) => {
    // Doing it twice removes the rounding errors of the first pass
    for (let pass = 0; pass < 2; ++pass) {
      for (const q of basis) {
        const projection = dot(q, column)
        for (let i = 0; i < rows; ++i) {
          column[i] -= projection * q[i]
        }
      }
    }
    const rest = norm(column)
    if (rest <= TOLERANCE * sizes[dof]) {
      movable.push(dof)
    } else {
      basis.push(column.map((value) => value / rest))
    }
  })
  return movable
}

/**
 * The deformations an element resists, each as a combination of its local
 * displacements. All of them are lengths.
 */
function deformations(element: Element, l: number): Vector[] {
  const result: Vector[] = []
  const hinges = element.type === "truss" ? null : element.hinges

  if (element.sectionalValues.EA > 0 && !hinges?.Ni && !hinges?.Nk) {
    result.push([-1, 0, 0, 1, 0, 0])
  }
  if (element.type === "truss" || !hasBendingStiffness(element)) {
    return result
  }

  // Rotation of the ends relative to the line between them. Positive rotations
  // turn towards negative z.
  const startRotation = [0, -1, l, 0, 1, 0]
  const endRotation = [0, -1, 0, 0, 1, l]
  const { Vi, Mi, Vk, Mk } = element.hinges
  const shearReleased = Vi || Vk || !hasShearStiffness(element)
  if (shearReleased) {
    if (!Mi && !Mk) {
      result.push([0, 0, -l, 0, 0, l])
    }
  } else if (Mi !== Mk) {
    result.push(Mi ? endRotation : startRotation)
  } else if (!Mi) {
    result.push(startRotation, endRotation)
  }
  return result
}

type Beam = Exclude<Element, { type: "truss" }>

function hasBendingStiffness(element: Beam): boolean {
  return element.sectionalValues.EI > 0
}

function hasShearStiffness(element: Beam): boolean {
  return element.type === "ebbeam" || element.sectionalValues.GAs > 0
}

function dot(a: Vector, b: Vector): number {
  let sum = 0
  for (let i = 0; i < a.length; ++i) {
    sum += a[i] * b[i]
  }
  return sum
}

function norm(a: Vector): number {
  return Math.sqrt(dot(a, a))
}
