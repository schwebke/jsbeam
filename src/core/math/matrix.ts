// Ported from JBeam's com.schwebke.math.Matrix.
import { gaussDecomp, gaussSubst, permuteGauss } from "./solver.ts"

/** Array of rows. */
export type Matrix = number[][]
export type Vector = number[]

export function zeros(rows: number, cols: number): Matrix {
  return Array.from({ length: rows }, () => new Array<number>(cols).fill(0))
}

export function transpose(m: Matrix): Matrix {
  return m[0].map((_, j) => m.map((row) => row[j]))
}

/** a - b */
export function sub(a: Matrix, b: Matrix): Matrix {
  return a.map((row, i) => row.map((value, j) => value - b[i][j]))
}

/** a * b */
export function multiply(a: Matrix, b: Matrix): Matrix {
  const I = a.length
  const J = b.length
  const K = b[0].length

  const m = zeros(I, K)
  for (let i = 0; i < I; ++i) {
    for (let k = 0; k < K; ++k) {
      let t = 0
      for (let j = 0; j < J; ++j) {
        t += a[i][j] * b[j][k]
      }
      m[i][k] = t
    }
  }
  return m
}

/** a * b */
export function multiplyVector(a: Matrix, b: Vector): Vector {
  return a.map((row) => {
    let t = 0
    for (let j = 0; j < b.length; ++j) {
      t += row[j] * b[j]
    }
    return t
  })
}

/** The inverse matrix. */
export function invert(m: Matrix): Matrix {
  const n = m.length
  const a = m.map((row) => [...row])
  const inverse = zeros(n, n)
  const t = a.map((_, k) => k)
  gaussDecomp(a, t)

  for (let i = 0; i < n; ++i) {
    const e = new Array<number>(n).fill(0)
    e[i] = 1

    const x = permuteGauss(e, t)
    gaussSubst(a, x, t)

    for (let k = 0; k < n; ++k) {
      inverse[k][i] = x[k]
    }
  }
  return inverse
}
