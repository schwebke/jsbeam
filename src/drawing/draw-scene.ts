// Ported from JBeam's View.paint.
import { drawModel, drawRing, type ModelScene } from "./draw-model.ts"
import type { Palette } from "./palette.ts"
import { toScreen, toWorld, type ScreenPoint, type Size } from "./viewport.ts"

/** Shown while a tool waits for its second point. */
export interface RubberBand {
  readonly shape: "line" | "rectangle"
  readonly from: ScreenPoint
  readonly to: ScreenPoint
}

/** The model and what surrounds it in the drawing area. */
export interface Scene extends ModelScene {
  /** The node that a click would use, if the active tool needs one. */
  readonly highlightedNodeId: string | null
  readonly size: Size
  /** Spacing of the visible grid in the coordinates of the model. */
  readonly grid: number
  readonly rubberBand: RubberBand | null
}

/** `pixelRatio`: pixels of the canvas per CSS pixel. */
export function drawScene(
  context: CanvasRenderingContext2D,
  scene: Scene,
  pixelRatio: number
): void {
  const { model, size, palette } = scene
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.fillStyle = palette.background
  context.fillRect(0, 0, size.width, size.height)

  drawGrid(context, scene, pixelRatio)
  const pen = drawModel(context, scene, pixelRatio)

  const highlighted = model.nodes.find(
    ({ id }) => id === scene.highlightedNodeId
  )
  if (highlighted) {
    drawRing(pen, highlighted)
  }

  if (scene.rubberBand) {
    drawRubberBand(context, scene.rubberBand, palette)
  }
}

/** Draws nothing if the points would be too close to each other. */
function drawGrid(
  context: CanvasRenderingContext2D,
  { viewport, size, grid, palette }: Scene,
  pixelRatio: number
): void {
  const spacing = grid * viewport.scale
  if (!(spacing > 5)) {
    return
  }
  const start = toWorld(viewport, { x: 0, y: 0 })
  const origin = toScreen(viewport, {
    x: Math.round(start.x / grid) * grid,
    z: Math.round(start.z / grid) * grid,
  })
  const align = (value: number) => Math.floor(value * pixelRatio) / pixelRatio

  context.fillStyle = palette.standard
  for (let i = 0; origin.x + i * spacing <= size.width; i++) {
    const x = align(origin.x + i * spacing)
    for (let k = 0; origin.y + k * spacing <= size.height; k++) {
      context.fillRect(x, align(origin.y + k * spacing), 1, 1)
    }
  }
}

function drawRubberBand(
  context: CanvasRenderingContext2D,
  { shape, from, to }: RubberBand,
  palette: Palette
): void {
  context.strokeStyle = palette.rubberBand
  context.lineWidth = 1
  context.beginPath()
  if (shape === "line") {
    context.moveTo(from.x, from.y)
    context.lineTo(to.x, to.y)
  } else {
    context.rect(
      Math.floor(Math.min(from.x, to.x)) + 0.5,
      Math.floor(Math.min(from.y, to.y)) + 0.5,
      Math.round(Math.abs(to.x - from.x)),
      Math.round(Math.abs(to.y - from.y))
    )
  }
  context.stroke()
}
