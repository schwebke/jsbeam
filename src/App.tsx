import * as React from "react"

import type { Command } from "@/app/commands"
import { ModelFileError, readModelFile } from "@/app/read-model-file"
import { INITIAL_STATE, reduce, toolRubberBand } from "@/app/state"
import { AboutDialog } from "@/components/about-dialog"
import { DrawingArea } from "@/components/drawing-area"
import { MainMenu } from "@/components/main-menu"
import { NoticeDialog } from "@/components/notice-dialog"
import { StatusLine } from "@/components/status-line"
import { Toolbar } from "@/components/toolbar"
import { snap, toWorld, type ScreenPoint, type Size } from "@/drawing/viewport"

export function App() {
  const [state, dispatch] = React.useReducer(reduce, INITIAL_STATE)
  const [pointer, setPointer] = React.useState<ScreenPoint | null>(null)
  const [isAboutOpen, setIsAboutOpen] = React.useState(false)
  const fileInput = React.useRef<HTMLInputElement>(null)

  const { model, modelName, viewport, viewSettings, size, tool } = state

  const handleCommand = React.useCallback((command: Command) => {
    dispatch({ type: "command", command })
    if (command === "upload") {
      fileInput.current?.click()
    } else if (command === "about") {
      setIsAboutOpen(true)
    }
  }, [])

  const handleResize = React.useCallback(
    (size: Size) => dispatch({ type: "resize", size }),
    []
  )
  const handleWheel = React.useCallback(
    (point: ScreenPoint, steps: number) =>
      dispatch({ type: "wheel", point, steps }),
    []
  )

  const handleFile = async (file: File) => {
    dispatch({ type: "file-reading" })
    try {
      dispatch({ type: "file-read", file: await readModelFile(file) })
    } catch (error) {
      if (!(error instanceof ModelFileError)) {
        throw error
      }
      const { problem } = error
      dispatch({ type: "file-failed", fileName: file.name, problem })
    }
  }

  React.useEffect(() => {
    document.title = modelName === null ? "JSBeam" : `${modelName} - JSBeam`
  }, [modelName])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dispatch({ type: "cancel-tool" })
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  // The pointer only matters for the drawing while there is a rubber band
  const rubberBand = React.useMemo(
    () => toolRubberBand({ tool, viewport }, pointer),
    [tool, viewport, pointer]
  )
  const { grid, snapGrid, baseSize } = viewSettings
  const scene = React.useMemo(
    () => ({ model, viewport, size, grid, baseSize, rubberBand }),
    [model, viewport, size, grid, baseSize, rubberBand]
  )

  const world = pointer && toWorld(viewport, pointer)
  const position = world && {
    x: snap(world.x, snapGrid),
    z: snap(world.z, snapGrid),
  }

  return (
    <div className="flex h-svh flex-col">
      <header className="flex flex-col gap-1 border-b pb-1">
        <div className="flex items-center justify-between gap-4 pr-2.5">
          <MainMenu onCommand={handleCommand} />
          <span className="truncate text-xs text-muted-foreground">
            {modelName}
          </span>
        </div>
        <Toolbar activeTool={tool.type} onCommand={handleCommand} />
      </header>
      <main className="flex min-h-0 flex-1">
        <DrawingArea
          scene={scene}
          onResize={handleResize}
          onPointer={setPointer}
          onClick={(point) => dispatch({ type: "click", point })}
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
      <StatusLine status={state.status} position={position} tool={tool} />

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
      {state.notice && (
        <NoticeDialog
          notice={state.notice}
          onClose={() => dispatch({ type: "close-notice" })}
        />
      )}
      {isAboutOpen && <AboutDialog onClose={() => setIsAboutOpen(false)} />}
    </div>
  )
}

export default App
