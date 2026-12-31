// Ported from JBeam's com.schwebke.math.Eigen, except for the stop conditions.
import { zeros, type Matrix } from "./matrix.ts"
import { SolverError } from "./solver.ts"

/** Smallest positive number for which 1 + DELTA != 1 holds. */
const DELTA = 2.220446049250313e-16

/** Far more sweeps than the method needs, as it converges quadratically. */
const MAX_SWEEPS = 100

/** When matrix entries are small enough to be left alone, and when to stop. */
export type StopConditions =
  /**
   * Entries matter if they are above `tolerance`, relative to the largest
   * eigenvalue. Stops when a sweep finds no such entry.
   */
  | { readonly type: "relative"; readonly tolerance: number }
  /**
   * JBeam's conditions: a fixed limit for the entries, and another one for the
   * progress of a sweep. Too coarse for stiff structures, so this is only meant
   * for comparing results with JBeam.
   */
  | { readonly type: "jbeam"; readonly eps: number }

export const DEFAULT_STOP_CONDITIONS: StopConditions = {
  type: "relative",
  tolerance: 1e-15,
}

export const JBEAM_STOP_CONDITIONS: StopConditions = {
  type: "jbeam",
  eps: 1e-8,
}

/**
 * Calculates the eigenvalues and eigenvectors of the symmetric matrix A with
 * the cyclic Jacobi method.
 *
 * Afterwards, the diagonal of A holds the eigenvalues, and the columns of the
 * returned matrix the corresponding eigenvectors.
 */
export function cyclJac(A: Matrix, stop: StopConditions): Matrix {
  const n = A.length
  const V = zeros(n, n)
  for (let i = 0; i < n; ++i) {
    V[i][i] = 1
  }

  let sum = 1
  for (let sweep = 0; sweep < MAX_SWEEPS; ++sweep) {
    let limit: number
    if (stop.type === "jbeam") {
      limit = stop.eps
      const prevSum = sum
      sum = squareSum(A)
      if (2 * sum < limit * limit || Math.abs(prevSum - sum) < 0.1 * stop.eps) {
        return V
      }
    } else {
      // The largest diagonal entry approaches the largest eigenvalue
      limit = 0
      for (let i = 0; i < n; ++i) {
        limit = Math.max(limit, stop.tolerance * Math.abs(A[i][i]))
      }
    }

    let rotated = false
    for (let p = 0; p < n - 1; ++p) {
      for (let q = p + 1; q < n; ++q) {
        const size = Math.abs(A[q][p])
        // An entry of exactly 0 must not count, even if the limit is 0
        if (size >= limit && size > 0) {
          rotate(A, V, p, q)
          rotated = true
        }
      }
    }
    if (stop.type === "relative" && !rotated) {
      return V
    }
  }
  throw new SolverError("no convergence")
}

/** Sum of the squares below the diagonal. */
function squareSum(A: Matrix): number {
  let sum = 0
  for (let i = 0; i < A.length; ++i) {
    for (let j = 0; j <= i - 1; ++j) {
      sum += A[i][j] * A[i][j]
    }
  }
  return sum
}

/** Turns A[q][p] into 0. Only uses the lower triangle of A. */
function rotate(A: Matrix, V: Matrix, p: number, q: number): void {
  const n = A.length
  const Theta = (A[q][q] - A[p][p]) / (2 * A[q][p])
  let t = 1

  if (Math.abs(Theta) > DELTA) {
    t = 1 / (Theta + Math.sign(Theta) * Math.sqrt(Theta * Theta + 1))
  }

  const c = 1 / Math.sqrt(1 + t * t)
  const s = c * t
  const r = s / (1 + c)

  const tAqp = t * A[q][p]
  A[p][p] -= tAqp
  A[q][q] += tAqp
  A[q][p] = 0

  for (let j = 0; j <= p - 1; ++j) {
    const g = A[q][j] + r * A[p][j]
    const h = A[p][j] - r * A[q][j]
    A[p][j] -= s * g
    A[q][j] += s * h
  }

  for (let i = p + 1; i <= q - 1; ++i) {
    const g = A[q][i] + r * A[i][p]
    const h = A[i][p] - r * A[q][i]
    A[i][p] -= s * g
    A[q][i] += s * h
  }

  for (let i = q + 1; i < n; ++i) {
    const g = A[i][q] + r * A[i][p]
    const h = A[i][p] - r * A[i][q]
    A[i][p] -= s * g
    A[i][q] += s * h
  }

  for (let i = 0; i < n; ++i) {
    const g = V[i][q] + r * V[i][p]
    const h = V[i][p] - r * V[i][q]
    V[i][p] -= s * g
    V[i][q] += s * h
  }
}
