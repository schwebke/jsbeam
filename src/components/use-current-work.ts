import * as React from "react"

import { hasUnsavedChanges, type AppAction, type AppState } from "@/app/state"
import type { CurrentWorkStorage } from "@/app/storage"

/** Keeps the Current Work in local storage after every edit. */
export function useCurrentWork(
  storage: CurrentWorkStorage,
  state: AppState,
  dispatch: React.Dispatch<AppAction>
): void {
  const { model, modelName, isStored, isOutdated } = state
  const { viewport, viewSettings } = state
  const isUnsaved = hasUnsavedChanges(state)
  const hasFailed = React.useRef(false)

  React.useEffect(() => {
    if (isOutdated) {
      return
    }
    const result = storage.save({
      model,
      modelName,
      isStored,
      hasUnsavedChanges: isUnsaved,
    })
    if (result === "changed-elsewhere") {
      dispatch({ type: "work-outdated" })
    } else if (result === "failed" && !hasFailed.current) {
      // Once is enough, not after every edit
      dispatch({ type: "storage-full" })
    }
    hasFailed.current = result === "failed"
  }, [storage, dispatch, model, modelName, isStored, isUnsaved, isOutdated])

  React.useEffect(() => {
    if (!isOutdated) {
      storage.saveView({ viewport, viewSettings })
    }
  }, [storage, viewport, viewSettings, isOutdated])

  // Reports changes made by other tabs
  React.useEffect(() => {
    const handleStorage = () => {
      if (storage.isChangedElsewhere()) {
        dispatch({ type: "work-outdated" })
      }
    }
    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [storage, dispatch])

  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasFailed.current && isUnsaved) {
        event.preventDefault()
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [isUnsaved])
}
