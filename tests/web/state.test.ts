import { describe, expect, it } from "vitest"
import {
  INITIAL_STATE,
  reduce,
  toolRubberBand,
  type AppAction,
  type AppState,
} from "../../src/app/state.ts"
import { toScreen, toWorld } from "../../src/drawing/viewport.ts"
import { node } from "../core/helpers.ts"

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

  it("does nothing with select, or after cancelling", () => {
    expect(run(START, ...drag)).toEqual(START)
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
