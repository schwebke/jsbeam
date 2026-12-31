import type { Results } from "../core/analysis.ts"
import type { Message } from "../core/messages.ts"
import type { Constraints, Element, Model } from "../core/model.ts"
import type { RubberBand } from "../drawing/draw-scene.ts"
import {
  DEFAULT_VIEWPORT,
  pan,
  showAll,
  snap,
  toScreen,
  toWorld,
  zoom,
  zoomWindow,
  type ScreenPoint,
  type Size,
  type Viewport,
  type WorldPoint,
} from "../drawing/viewport.ts"
import {
  automaticScales,
  type ResultKind,
  type ResultScales,
} from "../drawing/results.ts"
import {
  changeEigenmode,
  resultsOf,
  type Calculated,
  type Calculation,
  type Outcome,
} from "./calculation.ts"
import type { Command } from "./commands.ts"
import {
  addElement,
  addNode,
  deleteObjects,
  moveNodes,
  nodesToMove,
} from "./edit.ts"
import type { Changes } from "./form.ts"
import {
  changeProperties,
  groupByType,
  type ObjectGroup,
} from "./properties.ts"
import type { FileProblem, ModelFile } from "./read-model-file.ts"
import {
  keepExisting,
  NO_SELECTION,
  nodeAt,
  objectsAt,
  objectsInWindow,
  selectionSize,
  toggle,
  type HitSizes,
  type Selection,
} from "./selection.ts"
import {
  changeSettings,
  DEFAULT_VIEW_SETTINGS,
  elementDefaults,
  type SettingsDialog,
  type ViewSettings,
} from "./settings.ts"
import type { CurrentView, CurrentWork } from "./storage.ts"

export type NodeCommand = Extract<Command, `node-${string}`>

/** Tools that take two points, and where the first one is kept. */
type PointTool = "pan" | "zoom-window" | "select-window" | "move"

/** What a click in the drawing does. `from` is the first of two points. */
export type Tool =
  | { readonly type: "select" }
  | { readonly type: "info" }
  | { readonly type: PointTool; readonly from: WorldPoint | null }
  | { readonly type: "node"; readonly command: NodeCommand }
  | {
      readonly type: "element"
      readonly elementType: Element["type"]
      /** The id of the first node. */
      readonly from: string | null
    }

/** Shown in the status line. */
export type Status =
  | { readonly code: "ready" }
  | { readonly code: "reading" }
  | { readonly code: "read"; readonly warnings: number }
  | { readonly code: "read-error" }
  | { readonly code: "saved" }
  | { readonly code: "save-error" }
  | { readonly code: "added" }
  | { readonly code: "occupied" }
  | { readonly code: "node-chosen" }
  | { readonly code: "no-node" }
  | { readonly code: "same-node" }
  | { readonly code: "nothing-selected" }
  /** `count` is the number of objects that are selected now. */
  | { readonly code: "selection"; readonly count: number }
  | { readonly code: "deleted"; readonly count: number }
  /** `count` is the number of nodes. */
  | { readonly code: "moved"; readonly count: number }
  | { readonly code: "calculated" }
  /** The results belong to an earlier model, undo brings them up. */
  | { readonly code: "calculated-earlier-model" }
  | { readonly code: "calculation-failed" }
  | { readonly code: "calculation-cancelled" }
  | { readonly code: "nothing-found" }
  | { readonly code: "several-found" }
  | { readonly code: "written" }

/** Tells the user about a problem in a dialog. */
export type Notice =
  | { readonly type: "warnings"; readonly warnings: readonly Message[] }
  | {
      readonly type: "file-problem"
      readonly fileName: string
      readonly problem: FileProblem
    }
  | { readonly type: "storage-full" }
  | { readonly type: "work-damaged" }
  /** `detail` is null if the reason is unknown. */
  | { readonly type: "calculation-failed"; readonly detail: Message | null }

/** Replaces the Current Work. */
export interface NewWork {
  readonly model: Model
  readonly modelName: string | null
  readonly isStored: boolean
  readonly warnings: readonly Message[]
  readonly status: Status
}

export type Dialog =
  | { readonly type: "about" }
  | { readonly type: "open" }
  | { readonly type: "save-as" }
  | { readonly type: SettingsDialog }
  /** Edits the first group, then the others. There is at least one. */
  | { readonly type: "properties"; readonly groups: readonly ObjectGroup[] }
  /** The group has a single object. */
  | { readonly type: "info"; readonly group: ObjectGroup }
  | { readonly type: "confirm-discard"; readonly next: NewWork }
  | { readonly type: "confirm-replace"; readonly name: string }

export interface AppState {
  readonly model: Model
  /** Models to return to with undo and redo, the nearest one last. */
  readonly undoModels: readonly Model[]
  readonly redoModels: readonly Model[]
  /** The model as saved or downloaded last, null if it never was. */
  readonly savedModel: Model | null
  /** Null as long as the model has none. */
  readonly modelName: string | null
  /** True if there is a Stored Model with this name that "save" updates. */
  readonly isStored: boolean
  /** True if another tab has changed the Current Work. */
  readonly isOutdated: boolean
  /** The one being done, if there is one. */
  readonly calculation: Calculation | null
  /**
   * The results of the current model and of those that undo and redo return to.
   */
  readonly calculated: ReadonlyMap<Model, Calculated>
  /** Which results are drawn, if there are any. */
  readonly shownResults: ReadonlySet<ResultKind>
  readonly isAnimated: boolean
  readonly selection: Selection
  readonly viewport: Viewport
  readonly viewSettings: ViewSettings
  /** Size of the drawing area. */
  readonly size: Size
  readonly tool: Tool
  readonly status: Status
  readonly dialog: Dialog | null
  /** Shown on top of the dialog. */
  readonly notice: Notice | null
}

export type AppAction =
  | { readonly type: "resize"; readonly size: Size }
  | { readonly type: "command"; readonly command: Command }
  | { readonly type: "click"; readonly point: ScreenPoint }
  /** Click with the right or middle button, to edit a single object. */
  | { readonly type: "edit-click"; readonly point: ScreenPoint }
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
  /** Cancels the calculation, or else the tool, or else clears the selection. */
  | { readonly type: "escape" }
  | {
      readonly type: "calculation-finished"
      readonly calculation: Calculation
      readonly outcome: Outcome
    }
  | { readonly type: "cancel-calculation" }
  | { readonly type: "results-written" }
  | { readonly type: "file-reading" }
  | { readonly type: "file-read"; readonly file: ModelFile }
  | {
      readonly type: "file-failed"
      readonly fileName: string
      readonly problem: FileProblem
    }
  | { readonly type: "stored-model-read"; readonly file: ModelFile }
  | { readonly type: "open-dialog"; readonly dialog: Dialog }
  | { readonly type: "close-dialog" }
  | { readonly type: "discard-confirmed" }
  | { readonly type: "properties-entered"; readonly changes: Changes }
  | { readonly type: "properties-cancelled" }
  | { readonly type: "settings-entered"; readonly changes: Changes }
  /** `model` is what has been saved, the user may have gone on editing. */
  | { readonly type: "saved"; readonly name: string; readonly model: Model }
  | { readonly type: "downloaded"; readonly model: Model }
  | {
      readonly type: "stored-model-renamed"
      readonly name: string
      readonly newName: string
    }
  | { readonly type: "stored-model-deleted"; readonly name: string }
  | { readonly type: "storage-full" }
  | { readonly type: "work-outdated" }
  /** Goes on with this tab's version. */
  | { readonly type: "work-kept" }
  /** Takes over the other tab's version. */
  | {
      readonly type: "work-loaded"
      readonly work: CurrentWork
      readonly view: CurrentView
    }
  | { readonly type: "close-notice" }

const SELECT: Tool = { type: "select" }
const READY: Status = { code: "ready" }
const NO_NODE: Status = { code: "no-node" }
const EMPTY_MODEL: Model = { nodes: [], elements: [] }

const BUTTON_ZOOM_FACTOR = 0.75
const WHEEL_ZOOM_FACTOR = 1.1

export const NODE_CONSTRAINTS: Readonly<Record<NodeCommand, Constraints>> = {
  "node-free": { x: false, z: false, r: false },
  "node-x": { x: true, z: false, r: false },
  "node-z": { x: false, z: true, r: false },
  "node-xz": { x: true, z: true, r: false },
  "node-r": { x: false, z: false, r: true },
  "node-rx": { x: true, z: false, r: true },
  "node-rz": { x: false, z: true, r: true },
  "node-rxz": { x: true, z: true, r: true },
}

export const INITIAL_STATE: AppState = {
  model: EMPTY_MODEL,
  undoModels: [],
  redoModels: [],
  savedModel: EMPTY_MODEL,
  modelName: null,
  isStored: false,
  isOutdated: false,
  calculation: null,
  calculated: new Map(),
  shownResults: new Set(),
  isAnimated: false,
  selection: NO_SELECTION,
  viewport: DEFAULT_VIEWPORT,
  viewSettings: DEFAULT_VIEW_SETTINGS,
  size: { width: 0, height: 0 },
  tool: SELECT,
  status: READY,
  dialog: null,
  notice: null,
}

/** The state after a reload. */
export function restoreState(
  work: CurrentWork | "damaged" | null,
  view: CurrentView
): AppState {
  if (work === "damaged") {
    return { ...INITIAL_STATE, notice: { type: "work-damaged" } }
  }
  return work === null ? INITIAL_STATE : loadWork(INITIAL_STATE, work, view)
}

export function hasUnsavedChanges({
  model,
  savedModel,
}: Pick<AppState, "model" | "savedModel">): boolean {
  return model !== savedModel
}

type StateWithResults = Pick<AppState, "model" | "calculated">

/** The results shown for the current model, null if it has not been calculated. */
export function currentResults(state: StateWithResults): Results | null {
  const calculated = state.calculated.get(state.model)
  return calculated ? resultsOf(calculated) : null
}

/** The scales results are drawn with, set automatically or by the user. */
export function resultScales(
  state: StateWithResults & Pick<AppState, "viewSettings">
): ResultScales {
  const results = currentResults(state)
  return state.viewSettings.automaticScales && results
    ? automaticScales(state.model, results)
    : state.viewSettings
}

/** The command that chooses the tool. */
export function commandOfTool(tool: Tool): Command {
  switch (tool.type) {
    case "node":
      return tool.command
    case "element":
      return tool.elementType
    default:
      return tool.type
  }
}

export function reduce(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "resize":
      return { ...state, size: action.size }
    case "command":
      return runCommand({ ...state, status: READY }, action.command)
    case "click":
      return click(state, action.point)
    case "edit-click":
      return editClick(state, action.point)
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
      return endToolDrag(state, action.point)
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
    case "escape":
      if (state.calculation !== null) {
        return cancelCalculation(state)
      }
      return state.tool.type === "select"
        ? { ...state, selection: NO_SELECTION, status: READY }
        : { ...state, tool: SELECT, status: READY }
    case "calculation-finished":
      return finishCalculation(state, action.calculation, action.outcome)
    case "cancel-calculation":
      return cancelCalculation(state)
    case "results-written":
      return { ...state, status: { code: "written" } }
    case "file-reading":
      return { ...state, status: { code: "reading" } }
    case "file-read":
      return askToReplaceWork(state, newWorkOf(action.file, false))
    case "stored-model-read":
      return askToReplaceWork(state, newWorkOf(action.file, true))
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
    case "open-dialog":
      return { ...state, dialog: action.dialog }
    case "close-dialog":
      return { ...state, dialog: null, status: READY }
    case "discard-confirmed":
      return state.dialog?.type === "confirm-discard"
        ? replaceWork(state, state.dialog.next)
        : state
    case "properties-entered": {
      if (state.dialog?.type !== "properties") {
        return state
      }
      const { model, dialog } = state
      const changed = changeProperties(model, dialog.groups[0], action.changes)
      return nextProperties(edit(state, changed))
    }
    case "properties-cancelled":
      return nextProperties(state)
    case "settings-entered":
      return {
        ...state,
        // Switching the automatic scales off keeps what they have been
        viewSettings: changeSettings(
          { ...state.viewSettings, ...resultScales(state) },
          action.changes
        ),
        dialog: null,
      }
    case "saved":
      return {
        ...state,
        modelName: action.name,
        isStored: true,
        savedModel: action.model,
        dialog: null,
        status: { code: "saved" },
      }
    case "downloaded":
      return { ...state, savedModel: action.model }
    case "stored-model-renamed":
      return state.isStored && state.modelName === action.name
        ? { ...state, modelName: action.newName }
        : state
    case "stored-model-deleted":
      // The Current Work is the only copy now
      return state.isStored && state.modelName === action.name
        ? { ...state, isStored: false, savedModel: null }
        : state
    case "storage-full":
      return {
        ...state,
        status: { code: "save-error" },
        notice: { type: "storage-full" },
      }
    case "work-outdated":
      return { ...state, isOutdated: true }
    case "work-kept":
      return { ...state, isOutdated: false }
    case "work-loaded":
      return loadWork(state, action.work, action.view)
    case "close-notice":
      return { ...state, notice: null }
  }
}

/** Shown while the tool waits for its second point. */
export function toolRubberBand(
  {
    tool,
    model,
    viewport,
    viewSettings,
  }: Pick<AppState, "tool" | "model" | "viewport" | "viewSettings">,
  pointer: ScreenPoint | null
): RubberBand | null {
  if (
    tool.type === "select" ||
    tool.type === "info" ||
    tool.type === "node" ||
    tool.from === null ||
    pointer === null
  ) {
    return null
  }
  if (tool.type === "element") {
    const node = model.nodes.find(({ id }) => id === tool.from)
    return node
      ? { shape: "line", from: toScreen(viewport, node), to: pointer }
      : null
  }
  const from = toScreen(viewport, tool.from)
  switch (tool.type) {
    case "pan":
      return { shape: "line", from, to: pointer }
    case "move": {
      const to = snapPoint(toWorld(viewport, pointer), viewSettings)
      return { shape: "line", from, to: toScreen(viewport, to) }
    }
    default:
      return { shape: "rectangle", from, to: pointer }
  }
}

/** The node that a click with the tool would use, while adding elements. */
export function nodeToConnect(
  state: Pick<AppState, "tool" | "model" | "viewport" | "viewSettings">,
  pointer: ScreenPoint | null
): string | null {
  if (state.tool.type !== "element" || pointer === null) {
    return null
  }
  return findNode(state, pointer)
}

export function snapPoint(
  { x, z }: WorldPoint,
  { snapGrid }: ViewSettings
): WorldPoint {
  return { x: snap(x, snapGrid), z: snap(z, snapGrid) }
}

function hitSizes({
  viewport,
  viewSettings,
}: Pick<AppState, "viewport" | "viewSettings">): HitSizes {
  return {
    radius: viewSettings.checkRadius / viewport.scale,
    baseUnit: viewSettings.baseSize / viewport.scale,
  }
}

function findNode(
  state: Pick<AppState, "model" | "viewport" | "viewSettings">,
  point: ScreenPoint
): string | null {
  const { radius } = hitSizes(state)
  const world = toWorld(state.viewport, point)
  return nodeAt(state.model, world, radius)?.id ?? null
}

/** Changes the model so that it can be undone. */
function edit(state: AppState, model: Model): AppState {
  return model === state.model
    ? state
    : {
        ...state,
        model,
        undoModels: [...state.undoModels, state.model],
        redoModels: [],
        isAnimated: false,
      }
}

/** For undo and redo. */
function returnTo(
  state: AppState,
  model: Model,
  undoModels: readonly Model[],
  redoModels: readonly Model[]
): AppState {
  return {
    ...state,
    model,
    undoModels,
    redoModels,
    isAnimated: false,
    selection: keepExisting(state.selection, model),
    tool: withoutFirstPoint(state.tool),
  }
}

/** The first point may belong to an object that is gone. */
function withoutFirstPoint(tool: Tool): Tool {
  return "from" in tool ? { ...tool, from: null } : tool
}

function runCommand(state: AppState, command: Command): AppState {
  const { model, viewport, size, selection, undoModels, redoModels } = state
  const center = { x: size.width / 2, y: size.height / 2 }
  switch (command) {
    case "new":
      return askToReplaceWork(state, {
        model: EMPTY_MODEL,
        modelName: null,
        isStored: false,
        warnings: [],
        status: READY,
      })
    case "open":
    case "save-as":
    case "about":
    case "sectional-values":
    case "snap-and-grid":
      return { ...state, dialog: { type: command } }
    case "view":
      return { ...state, isAnimated: false, dialog: { type: command } }
    case "undo":
      return undoModels.length === 0
        ? state
        : returnTo(state, undoModels.at(-1)!, undoModels.slice(0, -1), [
            ...redoModels,
            model,
          ])
    case "redo":
      return redoModels.length === 0
        ? state
        : returnTo(
            state,
            redoModels.at(-1)!,
            [...undoModels, model],
            redoModels.slice(0, -1)
          )
    case "select":
    case "info":
      return { ...state, tool: { type: command } }
    case "pan":
    case "zoom-window":
    case "select-window":
      return { ...state, tool: { type: command, from: null } }
    case "move":
      return selectionSize(selection) === 0
        ? { ...state, status: { code: "nothing-selected" } }
        : { ...state, tool: { type: command, from: null } }
    case "properties":
      return selectionSize(selection) === 0
        ? { ...state, status: { code: "nothing-selected" } }
        : {
            ...state,
            tool: SELECT,
            dialog: {
              type: "properties",
              groups: groupByType(model, selection),
            },
          }
    case "delete":
      return deleteSelected(state)
    case "node-free":
    case "node-x":
    case "node-z":
    case "node-xz":
    case "node-r":
    case "node-rx":
    case "node-rz":
    case "node-rxz":
      return { ...state, tool: { type: "node", command } }
    case "truss":
    case "ebbeam":
    case "ebsbeam":
      return {
        ...state,
        tool: { type: "element", elementType: command, from: null },
      }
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
        viewport: showAll(viewport, size, model, state.viewSettings.baseSize),
      }
    case "show-names": {
      const { viewSettings } = state
      const showNames = !viewSettings.showNames
      return { ...state, viewSettings: { ...viewSettings, showNames } }
    }
    case "calculate-static":
      return { ...state, calculation: { analysis: "static", model } }
    case "calculate-modal":
      return { ...state, calculation: { analysis: "modal", model } }
    case "show-displacement":
      return toggleResult(state, "displacement")
    case "show-moment":
      return toggleResult(state, "moment")
    case "show-normal-force":
      return toggleResult(state, "normal-force")
    case "show-shear-force":
      return toggleResult(state, "shear-force")
    case "next-mode":
      return showOtherEigenmode(state, 1)
    case "previous-mode":
      return showOtherEigenmode(state, -1)
    case "animate-mode":
      if (state.isAnimated || currentResults(state) === null) {
        return { ...state, isAnimated: false }
      }
      return {
        ...state,
        isAnimated: true,
        // Nothing else moves
        shownResults: new Set([...state.shownResults, "displacement"]),
      }
    default:
      return state
  }
}

function toggleResult(state: AppState, kind: ResultKind): AppState {
  const shownResults = new Set(state.shownResults)
  if (!shownResults.delete(kind)) {
    shownResults.add(kind)
  }
  return { ...state, shownResults }
}

function showOtherEigenmode(state: AppState, step: 1 | -1): AppState {
  const calculated = state.calculated.get(state.model)
  return calculated
    ? withCalculated(state, state.model, changeEigenmode(calculated, step))
    : state
}

function cancelCalculation(state: AppState): AppState {
  return state.calculation === null
    ? state
    : {
        ...state,
        calculation: null,
        status: { code: "calculation-cancelled" },
      }
}

function finishCalculation(
  state: AppState,
  calculation: Calculation,
  outcome: Outcome
): AppState {
  if (calculation !== state.calculation) {
    // It has been cancelled or replaced in the meantime
    return state
  }
  const done = { ...state, calculation: null }
  if (outcome.type === "failed") {
    const causes = causesOf(outcome.detail)
    return {
      ...done,
      // The model may have been edited in the meantime
      selection:
        causes !== null && calculation.model === state.model
          ? causes
          : state.selection,
      status: { code: "calculation-failed" },
      notice: { type: "calculation-failed", detail: outcome.detail },
    }
  }
  const { model } = calculation
  return {
    ...withCalculated(done, model, outcome.calculated),
    shownResults:
      state.shownResults.size === 0
        ? new Set(["displacement"])
        : state.shownResults,
    status: {
      code: model === state.model ? "calculated" : "calculated-earlier-model",
    },
  }
}

/** The objects that keep the model from being calculated, null if unknown. */
function causesOf(detail: Message | null): Selection | null {
  switch (detail?.code) {
    case "kinematic":
      if (detail.movements.length === 0) {
        return null
      }
      return {
        ...NO_SELECTION,
        nodeIds: new Set(detail.movements.map(({ nodeId }) => nodeId)),
      }
    case "element-kinematic":
    case "element-without-length":
      return { ...NO_SELECTION, elementIds: new Set([detail.elementId]) }
    default:
      return null
  }
}

/** Forgets the results of models that cannot come back. */
function withCalculated(
  state: AppState,
  model: Model,
  calculated: Calculated
): AppState {
  const { undoModels, redoModels } = state
  const models = new Set([state.model, ...undoModels, ...redoModels])
  const all = new Map(state.calculated).set(model, calculated)
  return {
    ...state,
    calculated: new Map([...all].filter(([key]) => models.has(key))),
  }
}

function deleteSelected(state: AppState): AppState {
  const { model, selection } = state
  if (selectionSize(selection) === 0) {
    return { ...state, status: { code: "nothing-selected" } }
  }
  const next = deleteObjects(model, selection)
  const count =
    model.nodes.length -
    next.nodes.length +
    (model.elements.length - next.elements.length)
  return {
    ...edit(state, next),
    selection: NO_SELECTION,
    tool: withoutFirstPoint(state.tool),
    status: { code: "deleted", count },
  }
}

function select(state: AppState, selection: Selection): AppState {
  const count = selectionSize(selection)
  return { ...state, selection, status: { code: "selection", count } }
}

function click(state: AppState, point: ScreenPoint): AppState {
  const { tool, model, viewport, selection, viewSettings } = state
  const world = toWorld(viewport, point)
  switch (tool.type) {
    case "select": {
      const objects = objectsAt(model, world, hitSizes(state))
      return select(state, toggle(selection, objects))
    }
    case "info":
      return clickInfo(state, objectsAt(model, world, hitSizes(state)))
    case "node":
      return clickNode(state, tool.command, snapPoint(world, viewSettings))
    case "element":
      return clickElement(state, tool, findNode(state, point))
    case "move":
      return clickMove(state, tool.from, snapPoint(world, viewSettings))
  }

  if (tool.from === null) {
    return { ...state, tool: { ...tool, from: world } }
  }
  const done = { ...state, tool: SELECT }
  switch (tool.type) {
    case "pan": {
      const from = toScreen(viewport, tool.from)
      return {
        ...done,
        viewport: pan(viewport, point.x - from.x, point.y - from.y),
      }
    }
    case "zoom-window":
      return {
        ...done,
        viewport: zoomWindow(viewport, state.size, tool.from, world),
      }
    case "select-window":
      return select(
        done,
        toggle(selection, objectsInWindow(model, tool.from, world))
      )
  }
}

/** The tool stays active, to look at other objects. */
function clickInfo(state: AppState, objects: Selection): AppState {
  const next = { ...state, selection: NO_SELECTION }
  switch (selectionSize(objects)) {
    case 0:
      return { ...next, status: { code: "nothing-found" } }
    case 1: {
      const [group] = groupByType(state.model, objects)
      return { ...next, status: READY, dialog: { type: "info", group } }
    }
    default:
      return { ...next, status: { code: "several-found" } }
  }
}

/** As in JBeam, there must not be anything else at this place. */
function clickNode(
  state: AppState,
  command: NodeCommand,
  position: WorldPoint
): AppState {
  const objects = objectsAt(state.model, position, hitSizes(state))
  if (selectionSize(objects) > 0) {
    return { ...state, status: { code: "occupied" } }
  }
  return {
    ...edit(state, addNode(state.model, position, NODE_CONSTRAINTS[command])),
    selection: NO_SELECTION,
    status: { code: "added" },
  }
}

/** The tool stays active, to add more elements. */
function clickElement(
  state: AppState,
  tool: Extract<Tool, { type: "element" }>,
  nodeId: string | null
): AppState {
  const { from, elementType } = tool
  if (nodeId === null) {
    return { ...state, status: NO_NODE }
  }
  if (from === null) {
    return {
      ...state,
      tool: { ...tool, from: nodeId },
      status: { code: "node-chosen" },
    }
  }
  const done = { ...state, tool: { ...tool, from: null } }
  if (from === nodeId) {
    return { ...done, status: { code: "same-node" } }
  }
  const defaults = elementDefaults(state.viewSettings)
  return {
    ...edit(done, addElement(state.model, elementType, from, nodeId, defaults)),
    status: { code: "added" },
  }
}

function clickMove(
  state: AppState,
  from: WorldPoint | null,
  point: WorldPoint
): AppState {
  if (from === null) {
    return { ...state, tool: { type: "move", from: point } }
  }
  const nodeIds = nodesToMove(state.model, state.selection)
  return {
    ...edit(state, moveNodes(state.model, nodeIds, from, point)),
    selection: NO_SELECTION,
    tool: SELECT,
    status: { code: "moved", count: nodeIds.size },
  }
}

/** Selects what is there, and opens its properties if it is one object. */
function editClick(state: AppState, point: ScreenPoint): AppState {
  const world = toWorld(state.viewport, point)
  const selection = objectsAt(state.model, world, hitSizes(state))
  const next = select({ ...state, tool: SELECT }, selection)
  return selectionSize(selection) === 1
    ? {
        ...next,
        dialog: {
          type: "properties",
          groups: groupByType(state.model, selection),
        },
      }
    : next
}

/** A first point that has been clicked before is replaced. */
function startToolDrag(state: AppState, point: ScreenPoint): AppState {
  const { tool } = state
  switch (tool.type) {
    case "info":
    case "node":
      return state
    case "select":
      return {
        ...state,
        tool: { type: "select-window", from: toWorld(state.viewport, point) },
      }
    case "pan":
      return { ...state, tool: { ...tool, from: null } }
    default:
      return click({ ...state, tool: { ...tool, from: null } }, point)
  }
}

function endToolDrag(state: AppState, point: ScreenPoint): AppState {
  const { tool } = state
  if (tool.type === "pan") {
    // The view has already followed the pointer
    return { ...state, tool: SELECT }
  }
  // Nothing has been started, or it has been cancelled
  if (!("from" in tool) || tool.from === null) {
    return state
  }
  const next = click(state, point)
  // A click may miss the second node and try again, but a drag is over
  return next.status === NO_NODE
    ? { ...next, tool: withoutFirstPoint(tool) }
    : next
}

/** Goes on with the next type of objects, if there is one. */
function nextProperties(state: AppState): AppState {
  if (state.dialog?.type !== "properties") {
    return state
  }
  const groups = state.dialog.groups.slice(1)
  return groups.length > 0
    ? { ...state, dialog: { type: "properties", groups } }
    : { ...state, dialog: null, selection: NO_SELECTION, status: READY }
}

function newWorkOf(file: ModelFile, isStored: boolean): NewWork {
  const { model, name, warnings } = file
  return {
    model,
    modelName: name,
    isStored,
    warnings,
    status: { code: "read", warnings: warnings.length },
  }
}

function askToReplaceWork(state: AppState, next: NewWork): AppState {
  return hasUnsavedChanges(state)
    ? { ...state, dialog: { type: "confirm-discard", next } }
    : replaceWork(state, next)
}

function replaceWork(state: AppState, next: NewWork): AppState {
  const { model, modelName, isStored, warnings, status } = next
  return {
    ...INITIAL_STATE,
    size: state.size,
    isOutdated: state.isOutdated,
    model,
    savedModel: model,
    modelName,
    isStored,
    viewport: showAll(
      DEFAULT_VIEWPORT,
      state.size,
      model,
      DEFAULT_VIEW_SETTINGS.baseSize
    ),
    status,
    notice: warnings.length > 0 ? { type: "warnings", warnings } : null,
  }
}

function loadWork(
  state: AppState,
  { model, modelName, isStored, hasUnsavedChanges }: CurrentWork,
  { viewport, viewSettings }: CurrentView
): AppState {
  return {
    ...INITIAL_STATE,
    size: state.size,
    model,
    savedModel: hasUnsavedChanges ? null : model,
    modelName,
    isStored,
    viewport,
    viewSettings,
  }
}
