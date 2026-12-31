// Ported from JBeam's com.schwebke.math.Solver. For the methods see H.R.
// Schwarz, "Numerische Mathematik", Teubner.
import type { Matrix, Vector } from "./matrix.ts"

/** Minimal pivot size of a non-singular matrix. */
const EPS = 1e-10

/** A system that cannot be solved numerically. */
export class SolverError extends Error {}

/** Gauss decomposition of A in place. `t` receives the row permutation. */
export function gaussDecomp(A: Matrix, t: number[]): void {
  const n = A.length

  for (let k = 0; k < n - 1; ++k) {
    let pk = 0
    let max = 0
    for (let i = k; i < n; ++i) {
      const ti = t[i]
      let s = 0
      for (let j = k; j < n; ++j) {
        s += Math.abs(A[ti][j])
      }
      const q = Math.abs(A[ti][k]) / s
      if (q > max) {
        max = q
        pk = i
      }
    }
    if (max < EPS) {
      throw new SolverError("singular matrix")
    }

    const swap = t[k]
    t[k] = t[pk]
    t[pk] = swap

    const tk = t[k]

    for (let i = k + 1; i < n; ++i) {
      const ti = t[i]
      A[ti][k] /= A[tk][k]
      for (let j = k + 1; j < n; ++j) {
        A[ti][j] -= A[ti][k] * A[tk][j]
      }
    }
  }
}

export function permuteGauss(b: Vector, t: number[]): Vector {
  return t.map((tk) => b[tk])
}

export function gaussSubst(A: Matrix, b: Vector, t: number[]): void {
  const n = A.length

  for (let k = 1; k < n; ++k) {
    const tk = t[k]
    for (let i = 0; i <= k - 1; ++i) {
      b[k] -= A[tk][i] * b[i]
    }
  }
  for (let k = n - 1; k >= 0; --k) {
    const tk = t[k]
    for (let i = k + 1; i < n; ++i) {
      b[k] -= A[tk][i] * b[i]
    }
    b[k] /= A[tk][k]
  }
}

/**
 * Solves Ax = b for a symmetric positive definite matrix A. Afterwards, the
 * lower triangle of A contains the Cholesky decomposition and b the solution.
 */
export function cholesky(A: Matrix, b: Vector): void {
  const n = A.length

  for (let k = 0; k < n; ++k) {
    for (let j = 0; j < k; ++j) {
      A[k][k] -= A[k][j] * A[k][j]
    }
    if (!(A[k][k] > 0)) {
      // JBeam carries on with NaN
      throw new SolverError("singular matrix")
    }
    A[k][k] = Math.sqrt(A[k][k])

    for (let i = k + 1; i < n; ++i) {
      for (let j = 0; j < k; ++j) {
        A[i][k] -= A[i][j] * A[k][j]
      }
      A[i][k] /= A[k][k]
    }
  }
  for (let k = 0; k < n; ++k) {
    for (let i = 0; i < k; ++i) {
      b[k] -= b[i] * A[k][i]
    }
    b[k] /= A[k][k]
  }
  for (let k = n - 1; k >= 0; --k) {
    for (let i = k + 1; i < n; ++i) {
      b[k] -= A[i][k] * b[i]
    }
    b[k] /= A[k][k]
  }
}
