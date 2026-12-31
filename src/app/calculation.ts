// Runs in a web worker, see calculation-worker.ts.
import {
  AnalysisError,
  calculateModal,
  calculateStatic,
  type Eigenmode,
  type Results,
} from "../core/analysis.ts"
import type { Message } from "../core/messages.ts"
import type { Model } from "../core/model.ts"

/** A calculation to be done, or being done. */
export interface Calculation {
  readonly analysis: "static" | "modal"
  readonly model: Model
}

/** The results of a model, and which of them are shown. */
export type Calculated =
  | { readonly analysis: "static"; readonly results: Results }
  | {
      readonly analysis: "modal"
      /** There is at least one. */
      readonly eigenmodes: readonly Eigenmode[]
      /** The one that is shown, from 0. */
      readonly index: number
    }

export type Outcome =
  | { readonly type: "calculated"; readonly calculated: Calculated }
  /** `detail` is null if the calculation has failed for an unknown reason. */
  | { readonly type: "failed"; readonly detail: Message | null }

/** Leaves out the matrices, as a worker's results are copied. */
export function calculate({ analysis, model }: Calculation): Outcome {
  try {
    if (analysis === "static") {
      const { nodes, elements } = calculateStatic(model)
      const results = { nodes, elements }
      return { type: "calculated", calculated: { analysis, results } }
    }
    const { eigenmodes } = calculateModal(model)
    return {
      type: "calculated",
      calculated: { analysis, eigenmodes, index: 0 },
    }
  } catch (error) {
    if (error instanceof AnalysisError) {
      return { type: "failed", detail: error.detail }
    }
    console.error(error)
    return { type: "failed", detail: null }
  }
}

export function resultsOf(calculated: Calculated): Results {
  return calculated.analysis === "static"
    ? calculated.results
    : calculated.eigenmodes[calculated.index]
}

/** After the last eigenmode comes the first, and the other way round. */
export function changeEigenmode(
  calculated: Calculated,
  step: 1 | -1
): Calculated {
  if (calculated.analysis === "static") {
    return calculated
  }
  const { eigenmodes, index } = calculated
  const count = eigenmodes.length
  return { ...calculated, index: (index + step + count) % count }
}
