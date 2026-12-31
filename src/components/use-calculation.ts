import * as React from "react"

import type { Calculation, Outcome } from "@/app/calculation"
import type { AppAction } from "@/app/state"

/**
 * Runs the calculation in a web worker, so that the page keeps responding. Stops
 * it when there is another calculation or none.
 */
export function useCalculation(
  calculation: Calculation | null,
  dispatch: React.Dispatch<AppAction>
): void {
  React.useEffect(() => {
    if (calculation === null) {
      return
    }
    const finish = (outcome: Outcome) =>
      dispatch({ type: "calculation-finished", calculation, outcome })
    const worker = new Worker(
      new URL("../app/calculation-worker.ts", import.meta.url),
      { type: "module" }
    )
    worker.onmessage = ({ data }: MessageEvent<Outcome>) => finish(data)
    // The worker could not be loaded, or its result could not be sent
    worker.onerror = () => finish({ type: "failed", detail: null })
    worker.onmessageerror = () => finish({ type: "failed", detail: null })
    worker.postMessage(calculation)
    return () => worker.terminate()
  }, [calculation, dispatch])
}
