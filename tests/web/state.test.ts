import { describe, expect, it } from "vitest"
import type { Command } from "../../src/app/commands.ts"
import {
  hasUnsavedChanges,
  INITIAL_STATE,
  nodeToConnect,
  reduce,
  toolRubberBand,
  type AppAction,
  type AppState,
} from "../../src/app/state.ts"
import { toScreen, toWorld } from "../../src/drawing/viewport.ts"
import type { Model } from "../../src/core/model.ts"
import { ebBeam, node, truss } from "../core/helpers.ts"

const command = (command: Command): AppAction => ({ type: "command", command })

const START = reduce(INITIAL_STATE, {
  type: "resize",
  size: { width: 800, height: 600 },
})

function run(state: AppState, ...actions: AppAction[]): AppState {
  return actions.reduce(reduce, state)
}

describe("pan", () => {
  it("moves the first point to the second and returns to select", () => {
    const state = run(
      START,
      { type: "command", command: "pan" },
      { type: "click", point: { x: 100, y: 100 } },
      { type: "click", point: { x: 150, y: 80 } }
    )
    expect(state.tool).toEqual({ type: "select" })
    expect(state.viewport.originX).toBeCloseTo(START.viewport.originX + 50)
    expect(state.viewport.originY).toBeCloseTo(START.viewport.originY - 20)
  })

  it("keeps the first point in the model when zooming in between", () => {
    const first = { x: 100, y: 100 }
    const second = { x: 150, y: 80 }
    const state = run(
      START,
      { type: "command", command: "pan" },
      { type: "click", point: first },
      { type: "wheel", point: { x: 0, y: 0 }, steps: 3 },
      { type: "click", point: second }
    )
    const moved = toScreen(state.viewport, toWorld(START.viewport, first))
    expect(moved.x).toBeCloseTo(second.x)
    expect(moved.y).toBeCloseTo(second.y)
  })
})

describe("zoom window", () => {
  it("shows the rectangle between two clicks", () => {
    const state = run(
      START,
      { type: "command", command: "zoom-window" },
      { type: "click", point: { x: 300, y: 200 } },
      { type: "click", point: { x: 380, y: 260 } }
    )
    expect(state.tool).toEqual({ type: "select" })
    expect(state.viewport.scale).toBeCloseTo(200)
    const corner = toScreen(state.viewport, { x: 0, z: 0 })
    expect(corner.x).toBeCloseTo(0)
    expect(corner.y).toBeCloseTo(0)
  })
})

describe("dragging with a tool", () => {
  const from = { x: 300, y: 200 }
  const to = { x: 380, y: 260 }
  const drag: AppAction[] = [
    { type: "tool-drag-start", point: from },
    { type: "tool-drag", dx: 50, dy: 60 },
    { type: "tool-drag", dx: 30, dy: 0 },
    { type: "tool-drag-end", point: to },
  ]

  it.each(["pan", "zoom-window"] as const)(
    "%s does the same as with two clicks",
    (command) => {
      const chosen = run(START, { type: "command", command })
      const clicked = run(
        chosen,
        { type: "click", point: from },
        { type: "click", point: to }
      )
      // Also if a point has been clicked before
      const pending = run(chosen, { type: "click", point: { x: 9, y: 9 } })
      for (const state of [run(chosen, ...drag), run(pending, ...drag)]) {
        expect(state.tool).toEqual({ type: "select" })
        const { scale, originX, originY } = clicked.viewport
        expect(state.viewport.scale).toBeCloseTo(scale)
        expect(state.viewport.originX).toBeCloseTo(originX)
        expect(state.viewport.originY).toBeCloseTo(originY)
      }
    }
  )

  it("does nothing after cancelling", () => {
    const cancelled = run(
      START,
      { type: "command", command: "zoom-window" },
      drag[0],
      { type: "cancel-tool" },
      ...drag.slice(1)
    )
    expect(cancelled.viewport).toBe(START.viewport)
  })
})

describe("tools", () => {
  it("can be cancelled", () => {
    const state = run(
      START,
      { type: "command", command: "zoom-window" },
      { type: "click", point: { x: 300, y: 200 } },
      { type: "cancel-tool" }
    )
    expect(state.tool).toEqual({ type: "select" })
    expect(state.viewport).toBe(START.viewport)
  })

  it("show a rubber band between the first and the second point", () => {
    const pointer = { x: 50, y: 60 }
    const chosen = run(START, { type: "command", command: "zoom-window" })
    expect(toolRubberBand(chosen, pointer)).toBeNull()
    const from = { x: 300, y: 200 }
    const started = run(chosen, { type: "click", point: from })
    expect(toolRubberBand(started, pointer)).toEqual({
      shape: "rectangle",
      from,
      to: pointer,
    })
    expect(toolRubberBand(started, null)).toBeNull()
  })
})

describe("wheel", () => {
  it("zooms in when turned up", () => {
    const point = { x: 10, y: 10 }
    const state = run(START, { type: "wheel", point, steps: 1 })
    expect(state.viewport.scale).toBeCloseTo(22)
  })
})

describe("show names", () => {
  it("is switched on and off, and off again with another model", () => {
    const shown = run(START, command("show-names"))
    expect(shown.viewSettings.showNames).toBe(true)
    expect(run(shown, command("show-names")).viewSettings.showNames).toBe(false)
    expect(run(shown, command("new")).viewSettings.showNames).toBe(false)
  })
})

describe("opening a file", () => {
  const model = {
    nodes: [node("a", 1000, 0), node("b", 1010, 0)],
    elements: [],
  }

  it("shows all of the model and returns to select", () => {
    const state = run(
      START,
      { type: "command", command: "pan" },
      { type: "file-reading" },
      { type: "file-read", file: { model, warnings: [], name: "bridge" } }
    )
    expect(state).toMatchObject({
      model,
      modelName: "bridge",
      tool: { type: "select" },
      status: { code: "read", warnings: 0 },
      notice: null,
    })
    expect(toScreen(state.viewport, { x: 1005, z: 0 }).x).toBeCloseTo(400)
  })

  it("reports warnings", () => {
    const warnings = [{ code: "no-elements" }] as const
    const state = run(START, {
      type: "file-read",
      file: { model, warnings, name: "bridge" },
    })
    expect(state.status).toEqual({ code: "read", warnings: 1 })
    expect(state.notice).toEqual({ type: "warnings", warnings })
  })

  it("keeps the current model if it fails", () => {
    const opened = run(START, {
      type: "file-read",
      file: { model, warnings: [], name: "bridge" },
    })
    const state = run(opened, {
      type: "file-failed",
      fileName: "other.jbm",
      problem: { code: "java-format" },
    })
    expect(state.model).toBe(model)
    expect(state.modelName).toBe("bridge")
    expect(state.notice).toMatchObject({ fileName: "other.jbm" })
  })
})

/** Two nodes and an element between them, 100 pixels apart. */
const FRAME: Model = {
  nodes: [node("a", 0, 0), node("b", 5, 0), node("c", 5, 5)],
  elements: [truss("a", "b"), ebBeam("b", "c")],
}
const at = (x: number, z: number) => toScreen(INITIAL_STATE.viewport, { x, z })
const click = (x: number, z: number): AppAction => ({
  type: "click",
  point: at(x, z),
})
const dragBetween = (
  [x1, z1]: [number, number],
  [x2, z2]: [number, number]
): AppAction[] => [
  { type: "tool-drag-start", point: at(x1, z1) },
  { type: "tool-drag", dx: 10, dy: 10 },
  { type: "tool-drag-end", point: at(x2, z2) },
]
const EDITOR: AppState = { ...START, model: FRAME, savedModel: FRAME }
const selected = ({ selection }: AppState) => [
  ...selection.nodeIds,
  ...selection.elementIds,
]

describe("adding nodes", () => {
  it("snaps to the grid and stays active", () => {
    const state = run(START, command("node-rx"), click(1.2, 2.9), click(4, 0))
    expect(state.model.nodes).toMatchObject([
      { x: 1, z: 3, constraints: { x: true, z: false, r: true } },
      { x: 4, z: 0 },
    ])
    expect(state.tool).toMatchObject({ type: "node" })
  })

  it("needs a free place", () => {
    for (const [x, z] of [
      [5, 0],
      [2, 0],
    ]) {
      const state = run(EDITOR, command("node-free"), click(x, z))
      expect(state.model).toBe(FRAME)
      expect(state.status).toEqual({ code: "occupied" })
    }
  })
})

describe("adding elements", () => {
  it("connects two nodes by clicks and stays active", () => {
    const state = run(EDITOR, command("ebsbeam"), click(0, 0), click(5, 5))
    expect(state.model.elements[2]).toMatchObject({
      type: "ebsbeam",
      startNodeId: "a",
      endNodeId: "c",
      mass: 1,
      sectionalValues: { EA: 1e5, EI: 1e4, GAs: 1e15 },
    })
    expect(state.tool).toMatchObject({ type: "element", from: null })
  })

  it("connects two nodes by a drag", () => {
    const state = run(EDITOR, command("truss"), ...dragBetween([0, 0], [5, 5]))
    expect(state.model.elements).toHaveLength(3)
    expect(state.tool).toMatchObject({ type: "element", from: null })
  })

  it("adds nothing without a node at both ends", () => {
    for (const drag of [
      dragBetween([0, 0], [2, 3]),
      dragBetween([2, 3], [0, 0]),
    ]) {
      const state = run(EDITOR, command("truss"), ...drag)
      expect(state.model).toBe(FRAME)
      expect(state.status).toEqual({ code: "no-node" })
      expect(state.tool).toMatchObject({ from: null })
    }
    const same = run(EDITOR, command("truss"), click(0, 0), click(0, 0))
    expect(same.model).toBe(FRAME)
    expect(same.status).toEqual({ code: "same-node" })
  })

  it("keeps the first node if a click misses the second", () => {
    const state = run(EDITOR, command("truss"), click(0, 0), click(2, 3))
    expect(state.tool).toMatchObject({ from: "a" })
  })

  it("highlights the node under the pointer", () => {
    expect(nodeToConnect(EDITOR, at(0, 0))).toBeNull()
    const state = run(EDITOR, command("truss"))
    expect(nodeToConnect(state, at(0, 0.1))).toBe("a")
    expect(nodeToConnect(state, at(2, 2))).toBeNull()
  })
})

describe("selecting", () => {
  it("toggles what is clicked", () => {
    const state = run(EDITOR, click(5, 0), click(2, 0))
    expect(selected(state)).toEqual(["b", "a-b"])
    expect(state.status).toEqual({ code: "selection", count: 2 })
    expect(selected(run(state, click(5, 0)))).toEqual(["a-b"])
  })

  it("draws a window by dragging, toggling what is inside", () => {
    const window = dragBetween([4, -1], [6, 6])
    const state = run(EDITOR, click(5, 0), ...window)
    expect(selected(state)).toEqual(["c", "b-c"])
    expect(state.tool).toEqual({ type: "select" })
    const clicked = run(
      EDITOR,
      click(5, 0),
      command("select-window"),
      click(6, 6),
      click(4, -1)
    )
    expect(selected(clicked)).toEqual(selected(state))
  })

  it("is cleared by escape once no tool is active", () => {
    const state = run(EDITOR, click(5, 0), command("pan"), { type: "escape" })
    expect(selected(state)).toEqual(["b"])
    expect(selected(run(state, { type: "escape" }))).toEqual([])
  })
})

describe("move", () => {
  it("moves nodes and those of elements, once each", () => {
    const start = run(EDITOR, click(2, 0), click(5, 0), command("move"))
    const clicked = run(start, click(0.2, 0), click(2, 1.1))
    expect(clicked.model.nodes).toMatchObject([
      { x: 2, z: 1 },
      { x: 7, z: 1 },
      { x: 5, z: 5 },
    ])
    expect(clicked.status).toEqual({ code: "moved", count: 2 })
    expect(selected(clicked)).toEqual([])
    const dragged = run(start, ...dragBetween([0.2, 0], [2, 1.1]))
    expect(dragged.model).toEqual(clicked.model)
    expect(dragged.tool).toEqual({ type: "select" })
  })

  it("needs a selection", () => {
    const state = run(EDITOR, command("move"))
    expect(state.tool).toEqual({ type: "select" })
    expect(state.status).toEqual({ code: "nothing-selected" })
  })
})

describe("delete", () => {
  it("also deletes the elements of a node", () => {
    const state = run(EDITOR, click(5, 0), command("delete"))
    expect(state.model.nodes.map(({ id }) => id)).toEqual(["a", "c"])
    expect(state.model.elements).toEqual([])
    expect(state.status).toEqual({ code: "deleted", count: 3 })
  })
})

describe("undo and redo", () => {
  it("return to the same models", () => {
    const edited = run(EDITOR, click(5, 0), command("delete"))
    const undone = run(edited, command("undo"))
    expect(undone.model).toBe(FRAME)
    expect(hasUnsavedChanges(edited)).toBe(true)
    expect(hasUnsavedChanges(undone)).toBe(false)
    const redone = run(undone, command("redo"))
    expect(redone.model).toBe(edited.model)
    expect(run(redone, command("redo"))).toEqual(redone)
  })

  it("forget what was undone after another edit", () => {
    const state = run(
      EDITOR,
      click(5, 0),
      command("delete"),
      command("undo"),
      command("node-free"),
      click(9, 9)
    )
    expect(state.redoModels).toEqual([])
    expect(state.undoModels).toEqual([FRAME])
  })

  it("drop a first node and a selection that are gone", () => {
    const added = run(EDITOR, command("node-free"), click(9, 9))
    const state = run(added, command("select"), click(9, 9), command("truss"))
    const undone = run(state, click(9, 9), command("undo"))
    expect(undone.tool).toMatchObject({ from: null })
    expect(selected(undone)).toEqual([])
  })

  it("do not change the view", () => {
    const state = run(
      EDITOR,
      click(5, 0),
      command("delete"),
      command("zoom-in"),
      command("undo")
    )
    expect(state.viewport).not.toEqual(EDITOR.viewport)
  })
})

describe("properties", () => {
  it("are edited one type after the other", () => {
    const opened = run(EDITOR, click(2, 0), click(5, 0), command("properties"))
    expect(opened.dialog).toMatchObject({ groups: [{ ids: ["b"] }, {}] })
    const next = run(opened, { type: "properties-cancelled" })
    expect(next.dialog).toMatchObject({ groups: [{ type: "truss" }] })
    const done = run(next, { type: "properties-entered", changes: { EA: 7 } })
    expect(done.dialog).toBeNull()
    expect(done.model.elements[0].sectionalValues.EA).toBe(7)
    expect(done.undoModels).toEqual([FRAME])
    expect(selected(done)).toEqual([])
  })

  it("open with a right click on a single object", () => {
    const click = { type: "edit-click", point: at(5, 0) } as const
    const state = run(EDITOR, command("pan"), click)
    expect(state.tool).toEqual({ type: "select" })
    expect(state.dialog).toEqual({
      type: "properties",
      groups: [{ type: "node", ids: ["b"] }],
    })
    const nothing = run(EDITOR, { type: "edit-click", point: at(2, 3) })
    expect(nothing.dialog).toBeNull()
  })

  it("leave nothing to undo if nothing changes", () => {
    const state = run(EDITOR, click(5, 0), command("properties"), {
      type: "properties-entered",
      changes: { x: 5 },
    })
    expect(state.model).toBe(FRAME)
    expect(state.undoModels).toEqual([])
  })
})

describe("replacing the current work", () => {
  const file = { model: FRAME, warnings: [], name: "bridge" }
  const EDITED = run(START, command("node-free"), click(1, 1))

  it("asks if there are unsaved changes", () => {
    for (const action of [
      command("new"),
      { type: "file-read", file },
      { type: "stored-model-read", file },
    ] as const) {
      const asked = run(EDITED, action)
      expect(asked.model).toBe(EDITED.model)
      expect(asked.dialog).toMatchObject({ type: "confirm-discard" })
      expect(run(asked, { type: "close-dialog" }).model).toBe(EDITED.model)
      const done = run(asked, { type: "discard-confirmed" })
      expect(done.model).toEqual(
        action.type === "command" ? { nodes: [], elements: [] } : FRAME
      )
      expect(done.dialog).toBeNull()
      expect(done.undoModels).toEqual([])
      expect(hasUnsavedChanges(done)).toBe(false)
    }
  })

  it("does not ask after saving or downloading", () => {
    const { model } = EDITED
    const saved = run(EDITED, { type: "saved", name: "a", model })
    expect(run(saved, command("new")).modelName).toBeNull()
    const downloaded = run(EDITED, { type: "downloaded", model })
    expect(run(downloaded, command("new")).dialog).toBeNull()
  })

  it("resets the view settings", () => {
    const changed = run(START, {
      type: "settings-entered",
      changes: { grid: 9 },
    })
    expect(changed.viewSettings.grid).toBe(9)
    expect(run(changed, command("new")).viewSettings.grid).toBe(2)
  })
})

describe("stored models", () => {
  const { model } = EDITOR
  const SAVED = run(EDITOR, { type: "saved", name: "a", model })

  it("take the current work's name along", () => {
    const renamed = run(SAVED, {
      type: "stored-model-renamed",
      name: "a",
      newName: "b",
    })
    expect(renamed.modelName).toBe("b")
  })

  it("leave unsaved changes when they are deleted", () => {
    const deleted = run(SAVED, { type: "stored-model-deleted", name: "a" })
    expect(deleted.isStored).toBe(false)
    expect(hasUnsavedChanges(deleted)).toBe(true)
    const other = run(SAVED, { type: "stored-model-deleted", name: "x" })
    expect(other).toBe(SAVED)
  })
})
