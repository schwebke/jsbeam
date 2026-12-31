import type { Message } from "../core/messages.ts"
import type { Model } from "../core/model.ts"
import type { RubberBand } from "../drawing/draw-scene.ts"
import {
  DEFAULT_VIEWPORT,
  pan,
  showAll,
  toScreen,
  toWorld,
  zoom,
  zoomWindow,
  type ScreenPoint,
  type Size,
  type Viewport,
  type WorldPoint,
} from "../drawing/viewport.ts"
import type { Command } from "./commands.ts"
import type { FileProblem, ModelFile } from "./read-model-file.ts"

/** What a click in the drawing does. `from` is the first of two points. */
export type Tool =
  | { readonly type: "select" }
  | { readonly type: "pan"; readonly from: WorldPoint | null }
  | { readonly type: "zoom-window"; readonly from: WorldPoint | null }

/** Shown in the status line. */
export type Status =
  | { readonly code: "ready" }
  | { readonly code: "reading" }
  | { readonly code: "read"; readonly warnings: number }
  | { readonly code: "read-error" }

/** Shown in a dialog. */
export type Notice =
  | { readonly type: "warnings"; readonly warnings: readonly Message[] }
  | {
      readonly type: "file-problem"
      readonly fileName: string
      readonly problem: FileProblem
    }

export interface ViewSettings {
  /** Spacing of the visible grid. */
  readonly grid: number
  /** Spacing of the points a position is snapped to. */
  readonly snapGrid: number
  /** Size of symbols in pixels per base unit. */
  readonly baseSize: number
}

export interface AppState {
  readonly model: Model
  /** Null as long as the model has none. */
  readonly modelName: string | null
  readonly viewport: Viewport
  readonly viewSettings: ViewSettings
  /** Size of the drawing area. */
  readonly size: Size
  readonly tool: Tool
  readonly status: Status
  readonly notice: Notice | null
}

export type AppAction =
  | { readonly type: "resize"; readonly size: Size }
  | { readonly type: "command"; readonly command: Command }
  | { readonly type: "click"; readonly point: ScreenPoint }
  /** Moves the view, whatever the active tool. */
  | { readonly type: "drag"; readonly dx: number; readonly dy: number }
  /** Dragging with the active tool, as an alternative to its two clicks. */
  | { readonly type: "tool-drag-start"; readonly point: ScreenPoint }
  | { readonly type: "tool-drag"; readonly dx: number; readonly dy: number }
  | { readonly type: "tool-drag-end"; readonly point: ScreenPoint }
  /** `steps` is positive when the wheel is turned up. */
  | {
      readonly type: "wheel"
      readonly point: ScreenPoint
      readonly steps: number
    }
  | { readonly type: "cancel-tool" }
  | { readonly type: "file-reading" }
  | { readonly type: "file-read"; readonly file: ModelFile }
  | {
      readonly type: "file-failed"
      readonly fileName: string
      readonly problem: FileProblem
    }
  | { readonly type: "close-notice" }

const SELECT: Tool = { type: "select" }
const READY: Status = { code: "ready" }

const BUTTON_ZOOM_FACTOR = 0.75
const WHEEL_ZOOM_FACTOR = 1.1

const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  grid: 2,
  snapGrid: 1,
  // JBeam's 4, enlarged by 20 % like the user interface
  baseSize: 4.8,
}

export const INITIAL_STATE: AppState = {
  model: { nodes: [], elements: [] },
  modelName: null,
  viewport: DEFAULT_VIEWPORT,
  viewSettings: DEFAULT_VIEW_SETTINGS,
  size: { width: 0, height: 0 },
  tool: SELECT,
  status: READY,
  notice: null,
}

export function reduce(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "resize":
      return { ...state, size: action.size }
    case "command":
      return runCommand({ ...state, status: READY }, action.command)
    case "click":
      return click(state, action.point)
    case "drag":
      return {
        ...state,
        viewport: pan(state.viewport, action.dx, action.dy),
      }
    case "tool-drag-start":
      return startToolDrag(state, action.point)
    case "tool-drag":
      return state.tool.type === "pan"
        ? { ...state, viewport: pan(state.viewport, action.dx, action.dy) }
        : state
    case "tool-drag-end":
      // The view has already followed the pointer when panning
      return state.tool.type === "pan"
        ? { ...state, tool: SELECT }
        : click(state, action.point)
    case "wheel":
      return {
        ...state,
        viewport: zoom(
          state.viewport,
          WHEEL_ZOOM_FACTOR ** action.steps,
          action.point
        ),
      }
    case "cancel-tool":
      return { ...state, tool: SELECT }
    case "file-reading":
      return { ...state, status: { code: "reading" } }
    case "file-read":
      return openFile(state, action.file)
    case "file-failed":
      return {
        ...state,
        status: { code: "read-error" },
        notice: {
          type: "file-problem",
          fileName: action.fileName,
          problem: action.problem,
        },
      }
    case "close-notice":
      return { ...state, notice: null }
  }
}

/** Shown while the tool waits for its second point. */
export function toolRubberBand(
  { tool, viewport }: Pick<AppState, "tool" | "viewport">,
  pointer: ScreenPoint | null
): RubberBand | null {
  if (tool.type === "select" || tool.from === null || pointer === null) {
    return null
  }
  return {
    shape: tool.type === "pan" ? "line" : "rectangle",
    from: toScreen(viewport, tool.from),
    to: pointer,
  }
}

function runCommand(state: AppState, command: Command): AppState {
  const { viewport, size } = state
  const center = { x: size.width / 2, y: size.height / 2 }
  switch (command) {
    case "select":
      return { ...state, tool: SELECT }
    case "pan":
    case "zoom-window":
      return { ...state, tool: { type: command, from: null } }
    case "zoom-in":
      return {
        ...state,
        viewport: zoom(viewport, 1 / BUTTON_ZOOM_FACTOR, center),
      }
    case "zoom-out":
      return { ...state, viewport: zoom(viewport, BUTTON_ZOOM_FACTOR, center) }
    case "show-all":
      return {
        ...state,
        viewport: showAll(
          viewport,
          size,
          state.model,
          state.viewSettings.baseSize
        ),
      }
    default:
      return state
  }
}

function click(state: AppState, point: ScreenPoint): AppState {
  const { tool, viewport } = state
  if (tool.type === "select") {
    return state
  }
  if (tool.from === null) {
    return { ...state, tool: { ...tool, from: toWorld(viewport, point) } }
  }
  if (tool.type === "pan") {
    const from = toScreen(viewport, tool.from)
    return {
      ...state,
      viewport: pan(viewport, point.x - from.x, point.y - from.y),
      tool: SELECT,
    }
  }
  return {
    ...state,
    viewport: zoomWindow(
      viewport,
      state.size,
      tool.from,
      toWorld(viewport, point)
    ),
    tool: SELECT,
  }
}

/** A first point that has been clicked before is replaced. */
function startToolDrag(state: AppState, point: ScreenPoint): AppState {
  const { tool, viewport } = state
  switch (tool.type) {
    case "select":
      return state
    case "pan":
      return { ...state, tool: { ...tool, from: null } }
    case "zoom-window":
      return { ...state, tool: { ...tool, from: toWorld(viewport, point) } }
  }
}

function openFile(state: AppState, file: ModelFile): AppState {
  const { model, name, warnings } = file
  return {
    ...state,
    model,
    modelName: name,
    viewport: showAll(
      DEFAULT_VIEWPORT,
      state.size,
      model,
      DEFAULT_VIEW_SETTINGS.baseSize
    ),
    viewSettings: DEFAULT_VIEW_SETTINGS,
    tool: SELECT,
    status: { code: "read", warnings: warnings.length },
    notice: warnings.length > 0 ? { type: "warnings", warnings } : null,
  }
}
