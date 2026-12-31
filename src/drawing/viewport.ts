// Ported from the coordinate and zoom functions of JBeam's View.
import type { Model } from "../core/model.ts"

/** A point on the drawing area in CSS pixels, from its top left corner. */
export interface ScreenPoint {
  readonly x: number
  readonly y: number
}

/** A point in the coordinates of the model. The z axis points down. */
export interface WorldPoint {
  readonly x: number
  readonly z: number
}

export interface Size {
  readonly width: number
  readonly height: number
}

/** The part of the model's plane that is visible. */
export interface Viewport {
  /** Pixels per unit of length. */
  readonly scale: number
  /** Position of the model's origin on the screen. */
  readonly originX: number
  readonly originY: number
}

export const DEFAULT_VIEWPORT: Viewport = {
  scale: 20,
  originX: 300,
  originY: 200,
}

// Beyond any useful zoom, but still safe to calculate with
const MIN_SCALE = 1e-9
const MAX_SCALE = 1e9

/** Of labels and values in the drawing, including some space. */
const TEXT_HEIGHT = 19

export function toScreen(viewport: Viewport, point: WorldPoint): ScreenPoint {
  return {
    x: point.x * viewport.scale + viewport.originX,
    y: point.z * viewport.scale + viewport.originY,
  }
}

export function toWorld(viewport: Viewport, point: ScreenPoint): WorldPoint {
  return {
    x: (point.x - viewport.originX) / viewport.scale,
    z: (point.y - viewport.originY) / viewport.scale,
  }
}

/** The nearest multiple of the grid's spacing. Without a grid, the value. */
export function snap(value: number, grid: number): number {
  if (!(grid > 1e-10)) {
    return value
  }
  // 3 * 0.1 should be 0.3, as dialogs show all digits. Adding 0 turns -0 into 0
  return Number((Math.round(value / grid) * grid).toPrecision(12)) + 0
}

/** The point `center` stays where it is. */
export function zoom(
  viewport: Viewport,
  factor: number,
  center: ScreenPoint
): Viewport {
  const scale = limitScale(viewport.scale * factor)
  const actual = scale / viewport.scale
  return {
    scale,
    originX: center.x + (viewport.originX - center.x) * actual,
    originY: center.y + (viewport.originY - center.y) * actual,
  }
}

export function pan(viewport: Viewport, dx: number, dy: number): Viewport {
  return {
    ...viewport,
    originX: viewport.originX + dx,
    originY: viewport.originY + dy,
  }
}

/**
 * Shows the rectangle between two corners in the middle of the drawing area, as
 * large as possible with `margin` pixels around it. The zoom is kept if the
 * rectangle has no size.
 */
export function zoomWindow(
  viewport: Viewport,
  size: Size,
  corner1: WorldPoint,
  corner2: WorldPoint,
  margin = 0
): Viewport {
  const width = Math.abs(corner2.x - corner1.x)
  const height = Math.abs(corner2.z - corner1.z)
  // Leave at least half of a small drawing area to the rectangle
  const available = (length: number) =>
    length - 2 * Math.min(margin, length / 4)
  const scale = Math.min(
    available(size.width) / width,
    available(size.height) / height
  )
  const newScale =
    Number.isFinite(scale) && scale > 0 ? limitScale(scale) : viewport.scale
  return {
    scale: newScale,
    originX: size.width / 2 - ((corner1.x + corner2.x) / 2) * newScale,
    originY: size.height / 2 - ((corner1.z + corner2.z) / 2) * newScale,
  }
}

/** Shows all nodes. The margin has room for the symbols of supports and loads. */
export function showAll(
  viewport: Viewport,
  size: Size,
  model: Model,
  baseSize: number
): Viewport {
  if (model.nodes.length === 0) {
    return viewport
  }
  const min = { x: Infinity, z: Infinity }
  const max = { x: -Infinity, z: -Infinity }
  for (const { x, z } of model.nodes) {
    min.x = Math.min(min.x, x)
    min.z = Math.min(min.z, z)
    max.x = Math.max(max.x, x)
    max.z = Math.max(max.z, z)
  }
  // The largest symbol is the arrow of a nodal force, 15 base units long, with
  // its value written above
  return zoomWindow(viewport, size, min, max, 15 * baseSize + TEXT_HEIGHT)
}

function limitScale(scale: number): number {
  return Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE)
}
