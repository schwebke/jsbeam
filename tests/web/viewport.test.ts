import { describe, expect, it } from "vitest"
import type { Model } from "../../src/core/model.ts"
import {
  DEFAULT_VIEWPORT,
  showAll,
  snap,
  toScreen,
  toWorld,
  zoom,
  zoomWindow,
} from "../../src/drawing/viewport.ts"
import { node } from "../core/helpers.ts"

const SIZE = { width: 800, height: 600 }
const BASE_SIZE = 4

function modelWith(...points: [number, number][]): Model {
  return {
    nodes: points.map(([x, z], i) => node(String(i), x, z)),
    elements: [],
  }
}

describe("zoom", () => {
  it("keeps the center in place", () => {
    const center = { x: 123, y: 456 }
    const before = toWorld(DEFAULT_VIEWPORT, center)
    const zoomed = zoom(DEFAULT_VIEWPORT, 1.1, center)
    expect(zoomed.scale).toBeCloseTo(22)
    expect(toWorld(zoomed, center).x).toBeCloseTo(before.x)
    expect(toWorld(zoomed, center).z).toBeCloseTo(before.z)
  })

  it("stays usable after zooming out and in without end", () => {
    let viewport = DEFAULT_VIEWPORT
    for (const factor of [1e-300, 1e-300, 1e300, 1e300, 1e300]) {
      viewport = zoom(viewport, factor, { x: 0, y: 0 })
      expect(viewport.scale).toBeGreaterThan(0)
      expect(Number.isFinite(viewport.originX)).toBe(true)
    }
  })
})

describe("zoomWindow", () => {
  it("fits the window, whatever its corners", () => {
    const viewport = zoomWindow(
      DEFAULT_VIEWPORT,
      SIZE,
      { x: 9, z: 1 },
      { x: 1, z: 3 }
    )
    expect(viewport.scale).toBe(100)
    expect(toScreen(viewport, { x: 5, z: 2 })).toEqual({ x: 400, y: 300 })
  })

  it("keeps the zoom if the window has no size", () => {
    const point = { x: 5, z: 2 }
    const viewport = zoomWindow(DEFAULT_VIEWPORT, SIZE, point, point)
    expect(viewport.scale).toBe(DEFAULT_VIEWPORT.scale)
    expect(toScreen(viewport, point)).toEqual({ x: 400, y: 300 })
  })
})

describe("showAll", () => {
  it("leaves equal margins", () => {
    const model = modelWith([0, 0], [10, 0], [10, 2])
    const viewport = showAll(DEFAULT_VIEWPORT, SIZE, model, BASE_SIZE)
    const start = toScreen(viewport, { x: 0, z: 0 })
    const end = toScreen(viewport, { x: 10, z: 2 })
    expect(start.x).toBeCloseTo(79)
    expect(end.x).toBeCloseTo(800 - 79)
    expect(start.y).toBeCloseTo(600 - end.y)
  })

  it("shows a horizontal and a vertical line", () => {
    for (const end of [
      [10, 0],
      [0, 10],
    ] as [number, number][]) {
      const model = modelWith([0, 0], end)
      const { scale } = showAll(DEFAULT_VIEWPORT, SIZE, model, BASE_SIZE)
      expect(scale).toBeCloseTo((end[0] ? 800 - 158 : 600 - 158) / 10)
    }
  })

  it("centers a single node without changing the zoom", () => {
    const model = modelWith([1000, -50])
    const viewport = showAll(DEFAULT_VIEWPORT, SIZE, model, BASE_SIZE)
    expect(viewport.scale).toBe(DEFAULT_VIEWPORT.scale)
    expect(toScreen(viewport, { x: 1000, z: -50 })).toEqual({ x: 400, y: 300 })
  })

  it("changes nothing without nodes", () => {
    expect(showAll(DEFAULT_VIEWPORT, SIZE, modelWith(), BASE_SIZE)).toBe(
      DEFAULT_VIEWPORT
    )
  })

  it("works in a tiny drawing area", () => {
    const model = modelWith([0, 0], [10, 10])
    const size = { width: 40, height: 20 }
    const { scale } = showAll(DEFAULT_VIEWPORT, size, model, BASE_SIZE)
    expect(scale).toBeCloseTo(1)
  })
})

describe("snap", () => {
  it("finds the nearest point of the grid", () => {
    expect(snap(1.3, 0.5)).toBe(1.5)
    expect(snap(0.31, 0.1)).toBe(0.3)
    expect(snap(-0.2, 1)).toBe(0)
    expect(Object.is(snap(-0.2, 1), 0)).toBe(true)
  })

  it("returns the value without a grid", () => {
    expect(snap(1.3, 0)).toBe(1.3)
  })
})
