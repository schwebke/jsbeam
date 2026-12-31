import * as React from "react"

import type { Availability, Command } from "@/app/commands"
import { exportResults } from "@/app/export-results"
import { infoSections } from "@/app/info"
import { firstObjectName, propertyFields } from "@/app/properties"
import {
  ModelFileError,
  readModelFile,
  readModelText,
  type ModelFile,
} from "@/app/read-model-file"
import { openPage, resultsPage } from "@/app/results-page"
import { adjustEntries, settingFields } from "@/app/settings"
import {
  commandOfTool,
  currentResults,
  hasUnsavedChanges,
  nodeToConnect,
  reduce,
  restoreState,
  resultScales,
  snapPoint,
  toolRubberBand,
  type Tool,
} from "@/app/state"
import { CurrentWorkStorage, StoredModels } from "@/app/storage"
import { compress, download, fileNameOf, zipModels } from "@/app/write-files"
import { AboutDialog } from "@/components/about-dialog"
import { ConfirmDialog, OutdatedDialog } from "@/components/confirm-dialog"
import { DrawingArea } from "@/components/drawing-area"
import { FormDialog } from "@/components/form-dialog"
import { InfoDialog } from "@/components/info-dialog"
import { useLanguage } from "@/components/language-provider"
import { MainMenu } from "@/components/main-menu"
import { ModelName } from "@/components/model-name"
import { NoticeDialog } from "@/components/notice-dialog"
import { OpenDialog } from "@/components/open-dialog"
import { SaveAsDialog } from "@/components/save-as-dialog"
import { StatusLine } from "@/components/status-line"
import { Toolbar } from "@/components/toolbar"
import { useCalculation } from "@/components/use-calculation"
import { useCurrentWork } from "@/components/use-current-work"
import { useShortcuts } from "@/components/use-shortcuts"
import { writeModel } from "@/core/file-format"
import { toWorld, type ScreenPoint, type Size } from "@/drawing/viewport"

const currentWork = new CurrentWorkStorage(localStorage)
const storedModels = new StoredModels(localStorage)

function cursorOf(tool: Tool): "default" | "crosshair" | "pointer" {
  switch (tool.type) {
    case "node":
    case "element":
      return "crosshair"
    case "info":
      return "pointer"
    default:
      return "default"
  }
}

export function App() {
  const { texts, language, formatNumber, formatSignificant } = useLanguage()
  const [state, dispatch] = React.useReducer(reduce, null, () =>
    restoreState(currentWork.load(), currentWork.loadView())
  )
  const [pointer, setPointer] = React.useState<ScreenPoint | null>(null)
  const fileInput = React.useRef<HTMLInputElement>(null)

  const { model, modelName, isStored, viewport, viewSettings, size } = state
  const { tool, selection, dialog, shownResults, isAnimated } = state
  const isUnsaved = hasUnsavedChanges(state)
  const canUndo = state.undoModels.length > 0
  const canRedo = state.redoModels.length > 0

  const calculated = React.useMemo(
    () => state.calculated.get(model),
    [state.calculated, model]
  )
  const results = React.useMemo(
    () => currentResults({ model, calculated: state.calculated }),
    [state.calculated, model]
  )
  const hasResults = results !== null
  const hasEigenmodes = calculated?.analysis === "modal"
  const eigenmode = hasEigenmodes
    ? {
        index: calculated.index,
        frequency: calculated.eigenmodes[calculated.index].frequency,
      }
    : null
  const eigenmodeText =
    eigenmode === null
      ? undefined
      : texts.eigenmode(eigenmode.index, formatSignificant(eigenmode.frequency))

  const availability: Availability = React.useMemo(
    () => ({ canUndo, canRedo, hasResults, hasEigenmodes }),
    [canUndo, canRedo, hasResults, hasEigenmodes]
  )
  const switchedOn = React.useMemo(
    () =>
      new Set<Command>([
        ...[...shownResults].map((kind) => `show-${kind}` as const),
        ...(isAnimated ? (["animate-mode"] as const) : []),
        ...(viewSettings.showNames ? (["show-names"] as const) : []),
      ]),
    [shownResults, isAnimated, viewSettings.showNames]
  )

  useCurrentWork(currentWork, state, dispatch)
  useCalculation(state.calculation, dispatch)

  const saveAs = React.useCallback(
    (name: string) => {
      try {
        storedModels.save(name, model)
        dispatch({ type: "saved", name, model })
      } catch {
        dispatch({ type: "storage-full" })
      }
    },
    [model]
  )

  /** Asks before replacing another Stored Model. */
  const askToSaveAs = React.useCallback(
    (name: string) => {
      const isOwn = isStored && name === modelName
      if (!isOwn && storedModels.has(name)) {
        dispatch({
          type: "open-dialog",
          dialog: { type: "confirm-replace", name },
        })
      } else {
        saveAs(name)
      }
    },
    [isStored, modelName, saveAs]
  )

  const downloadModel = React.useCallback(
    async (isCompressed: boolean) => {
      const text = writeModel(model)
      const name = `${fileNameOf(modelName)}.json`
      if (isCompressed) {
        download(await compress(text), `${name}.gz`)
      } else {
        download(new Blob([text], { type: "application/json" }), name)
      }
      dispatch({ type: "downloaded", model })
    },
    [model, modelName]
  )

  const { grid, baseSize, showNames } = viewSettings
  const scales = React.useMemo(
    () => resultScales({ model, calculated: state.calculated, viewSettings }),
    [model, state.calculated, viewSettings]
  )
  const sceneResults = React.useMemo(
    () =>
      results && shownResults.size > 0
        ? { results, shown: shownResults, scales }
        : null,
    [results, shownResults, scales]
  )

  const writeResults = React.useCallback(
    (format: "text" | "html") => {
      if (!calculated) {
        return
      }
      const localization = { language, texts: texts.output, formatNumber }
      const content = exportResults(format, model, calculated, {
        localization,
        subtitle: eigenmodeText,
        showAll: false,
        page: {
          theme: "system",
          results: sceneResults,
          showNames,
          baseSize,
          label: texts.drawing,
        },
      })
      const extension = format === "html" ? "html" : "txt"
      const name = `${fileNameOf(modelName)}.${extension}`
      const file = { format, name, content }
      if (!openPage(resultsPage(file, language, texts.downloadResults))) {
        const type = format === "html" ? "text/html" : "text/plain"
        download(new Blob([content], { type }), name)
        dispatch({ type: "results-written" })
      }
    },
    [
      model,
      modelName,
      calculated,
      language,
      texts,
      formatNumber,
      eigenmodeText,
      sceneResults,
      showNames,
      baseSize,
    ]
  )

  const handleCommand = React.useCallback(
    (command: Command) => {
      dispatch({ type: "command", command })
      switch (command) {
        case "upload":
          fileInput.current?.click()
          break
        case "save":
          if (modelName === null) {
            dispatch({ type: "command", command: "save-as" })
          } else {
            askToSaveAs(modelName)
          }
          break
        case "download-json":
        case "download-json-gz":
          void downloadModel(command === "download-json-gz")
          break
        case "write-text":
          writeResults("text")
          break
        case "write-html":
          writeResults("html")
          break
        case "manual":
          // The German manual is not written yet
          window.open("manual/en/index.html", "_blank")
          break
      }
    },
    [modelName, askToSaveAs, downloadModel, writeResults]
  )

  const handleEscape = React.useCallback(() => dispatch({ type: "escape" }), [])
  useShortcuts(handleCommand, handleEscape)

  const handleResize = React.useCallback(
    (size: Size) => dispatch({ type: "resize", size }),
    []
  )
  const handleWheel = React.useCallback(
    (point: ScreenPoint, steps: number) =>
      dispatch({ type: "wheel", point, steps }),
    []
  )

  const reportFileError = (error: unknown, fileName: string) => {
    if (!(error instanceof ModelFileError)) {
      throw error
    }
    dispatch({ type: "file-failed", fileName, problem: error.problem })
  }

  const handleFile = async (file: File) => {
    dispatch({ type: "file-reading" })
    try {
      dispatch({ type: "file-read", file: await readModelFile(file) })
    } catch (error) {
      reportFileError(error, file.name)
    }
  }

  const openStoredModel = (name: string) => {
    let file: ModelFile
    try {
      file = readModelText(storedModels.load(name), name)
    } catch (error) {
      reportFileError(error, name)
      return
    }
    dispatch({ type: "close-dialog" })
    dispatch({ type: "stored-model-read", file })
  }

  const loadOtherWork = () => {
    const work = currentWork.load()
    if (work === null || work === "damaged") {
      dispatch({ type: "work-kept" })
    } else {
      const view = currentWork.loadView()
      dispatch({ type: "work-loaded", work, view })
    }
  }

  React.useEffect(() => {
    const name = modelName === null ? "JSBeam" : `${modelName} - JSBeam`
    document.title = isUnsaved ? `* ${name}` : name
  }, [modelName, isUnsaved])

  // The pointer only matters for the drawing while a tool shows something there
  const rubberBand = React.useMemo(
    () => toolRubberBand({ tool, model, viewport, viewSettings }, pointer),
    [tool, model, viewport, viewSettings, pointer]
  )
  const highlightedNodeId = nodeToConnect(state, pointer)
  const scene = React.useMemo(
    () => ({
      model,
      results: sceneResults,
      showNames,
      selectedNodeIds: selection.nodeIds,
      selectedElementIds: selection.elementIds,
      highlightedNodeId,
      viewport,
      size,
      grid,
      baseSize,
      rubberBand,
    }),
    [
      model,
      sceneResults,
      showNames,
      selection,
      highlightedNodeId,
      viewport,
      size,
      grid,
      baseSize,
      rubberBand,
    ]
  )
  const position =
    pointer && snapPoint(toWorld(viewport, pointer), viewSettings)
  const closeDialog = () => dispatch({ type: "close-dialog" })

  const renderDialog = () => {
    if (dialog === null) {
      return null
    }
    switch (dialog.type) {
      case "about":
        return <AboutDialog onClose={closeDialog} />
      case "open":
        return (
          <OpenDialog
            storedModels={storedModels}
            onOpen={openStoredModel}
            onRenamed={(name, newName) =>
              dispatch({ type: "stored-model-renamed", name, newName })
            }
            onDeleted={(name) =>
              dispatch({ type: "stored-model-deleted", name })
            }
            onStorageFull={() => dispatch({ type: "storage-full" })}
            onDownloadAll={() => {
              const models = storedModels
                .list()
                .map(({ name }) => ({ name, text: storedModels.load(name) }))
              download(zipModels(models), "jsbeam-models.zip")
            }}
            onSaveAs={() => handleCommand("save-as")}
            onClose={closeDialog}
          />
        )
      case "save-as":
        return (
          <SaveAsDialog
            initialName={modelName ?? ""}
            onSave={askToSaveAs}
            onCancel={closeDialog}
          />
        )
      case "confirm-replace":
        return (
          <ConfirmDialog
            title={texts.replace.title(dialog.name)}
            description={texts.replace.description}
            confirm={texts.replace.confirm}
            onConfirm={() => saveAs(dialog.name)}
            onCancel={closeDialog}
          />
        )
      case "confirm-discard":
        return (
          <ConfirmDialog
            {...texts.discard}
            onConfirm={() => dispatch({ type: "discard-confirmed" })}
            onCancel={closeDialog}
          />
        )
      case "properties": {
        const [group] = dialog.groups
        const { type, ids } = group
        const first = firstObjectName(model, group)
        return (
          <FormDialog
            key={type}
            title={texts.properties.title(type)}
            description={
              ids.length > 1
                ? texts.properties.description(type, ids.length, first)
                : undefined
            }
            fields={propertyFields(model, group)}
            onSubmit={(changes) =>
              dispatch({ type: "properties-entered", changes })
            }
            onCancel={() => dispatch({ type: "properties-cancelled" })}
          />
        )
      }
      case "info": {
        const { group } = dialog
        const name = firstObjectName(model, group)
        return (
          <InfoDialog
            title={texts.info.title(group.type, name)}
            description={eigenmodeText}
            sections={results && infoSections(model, results, group)}
            onClose={closeDialog}
          />
        )
      }
      default:
        return (
          <FormDialog
            title={texts.settings[dialog.type]}
            fields={settingFields(dialog.type, { ...viewSettings, ...scales })}
            adjustEntries={adjustEntries}
            onSubmit={(changes) =>
              dispatch({ type: "settings-entered", changes })
            }
            onCancel={closeDialog}
          />
        )
    }
  }

  return (
    <div className="flex h-svh flex-col">
      <header className="flex flex-col gap-1 border-b pb-1">
        <div className="flex items-center justify-between gap-4 pr-1">
          <MainMenu
            availability={availability}
            switchedOn={switchedOn}
            onCommand={handleCommand}
          />
          <ModelName
            name={modelName}
            isUnsaved={isUnsaved}
            onClick={() => handleCommand("open")}
          />
        </div>
        <Toolbar
          activeTool={commandOfTool(tool)}
          availability={availability}
          onCommand={handleCommand}
        />
      </header>
      <main className="flex min-h-0 flex-1">
        <DrawingArea
          scene={scene}
          cursor={cursorOf(tool)}
          isAnimated={isAnimated}
          onResize={handleResize}
          onPointer={setPointer}
          onClick={(point) => dispatch({ type: "click", point })}
          onEditClick={(point) => dispatch({ type: "edit-click", point })}
          onCancel={() => dispatch({ type: "cancel-tool" })}
          onDrag={(dx, dy) => dispatch({ type: "drag", dx, dy })}
          onToolDragStart={(point) =>
            dispatch({ type: "tool-drag-start", point })
          }
          onToolDrag={(dx, dy) => dispatch({ type: "tool-drag", dx, dy })}
          onToolDragEnd={(point) => dispatch({ type: "tool-drag-end", point })}
          onWheel={handleWheel}
        />
      </main>
      <StatusLine
        status={state.status}
        position={position}
        tool={tool}
        eigenmode={eigenmode}
        isCalculating={state.calculation !== null}
        onCancelCalculation={() => dispatch({ type: "cancel-calculation" })}
      />

      <input
        ref={fileInput}
        type="file"
        // Includes JBeam's older format, to explain how to convert it
        accept=".json,.gz,.jbm"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Allows to choose the same file again
          event.target.value = ""
          if (file) {
            void handleFile(file)
          }
        }}
      />
      {renderDialog()}
      {state.notice && (
        <NoticeDialog
          notice={state.notice}
          onClose={() => dispatch({ type: "close-notice" })}
        />
      )}
      {state.isOutdated && (
        <OutdatedDialog
          onLoad={loadOtherWork}
          onKeep={() => {
            currentWork.acceptOther()
            dispatch({ type: "work-kept" })
          }}
        />
      )}
    </div>
  )
}

export default App
