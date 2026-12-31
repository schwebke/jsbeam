// Ported from JBeam's View.paint.
import type { Results } from "../core/analysis.ts"
import type { Element, Model, Node } from "../core/model.ts"
import { elementName, nodeName } from "../core/names.ts"
import { drawElement } from "./draw-element.ts"
import { drawNode } from "./draw-node.ts"
import { drawElementResults } from "./draw-results.ts"
import type { Palette } from "./palette.ts"
import { Pen } from "./pen.ts"
import {
  elementsWithResults,
  type ResultKind,
  type ResultScales,
} from "./results.ts"
import {
  toScreen,
  toWorld,
  type ScreenPoint,
  type Size,
  type Viewport,
} from "./viewport.ts"

/** Shown while a tool waits for its second point. */
export interface RubberBand {
  readonly shape: "line" | "rectangle"
  readonly from: ScreenPoint
  readonly to: ScreenPoint
}

export interface SceneResults {
  readonly results: Results
  /** There is at least one. */
  readonly shown: ReadonlySet<ResultKind>
  readonly scales: ResultScales
}

export interface Scene {
  readonly model: Model
  /** Null if there are none, or none of them is shown. */
  readonly results: SceneResults | null
  /** Shows the names of objects without a label. */
  readonly showNames: boolean
  readonly selectedNodeIds: ReadonlySet<string>
  readonly selectedElementIds: ReadonlySet<string>
  /** The node that a click would use, if the active tool needs one. */
  readonly highlightedNodeId: string | null
  readonly viewport: Viewport
  readonly size: Size
  /** Spacing of the visible grid in the coordinates of the model. */
  readonly grid: number
  /** Size of symbols in pixels per base unit. */
  readonly baseSize: number
  readonly palette: Palette
  readonly rubberBand: RubberBand | null
  readonly formatNumber: (value: number) => string
}

/** `pixelRatio`: pixels of the canvas per CSS pixel. */
export function drawScene(
  context: CanvasRenderingContext2D,
  scene: Scene,
  pixelRatio: number
): void {
  const { model, viewport, size, palette } = scene
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.fillStyle = palette.background
  context.fillRect(0, 0, size.width, size.height)

  drawGrid(context, scene, pixelRatio)

  const pen = new Pen(context, viewport, scene.baseSize, palette, pixelRatio)
  const nodes = new Map(model.nodes.map((node) => [node.id, node]))
  const resultsById = new Map(
    scene.results
      ? elementsWithResults(model, scene.results.results).map(
          (e) => [e.element.id, e] as const
        )
      : []
  )
  // By object, as nodes and elements may have the same ids
  const names = new Map<Node | Element, string>(
    scene.showNames
      ? [
          ...model.nodes.map((node, i) => [node, nodeName(i)] as const),
          ...model.elements.map((e, i) => [e, elementName(i)] as const),
        ]
      : []
  )
  const nameOf = (object: Node | Element) => names.get(object) ?? null
  const drawObjects = (
    elements: readonly Element[],
    nodesToDraw: readonly Node[],
    withResults: boolean
  ) => {
    for (const element of elements) {
      const n1 = nodes.get(element.startNodeId)
      const n2 = nodes.get(element.endNodeId)
      if (n1 && n2) {
        const elementResults = resultsById.get(element.id)
        if (withResults && scene.results && elementResults) {
          const { shown, scales } = scene.results
          drawElementResults(pen, elementResults, shown, scales)
        }
        drawElement(
          pen,
          element,
          n1,
          n2,
          scene.results === null,
          nameOf(element)
        )
      }
    }
    for (const node of nodesToDraw) {
      drawNode(pen, node, scene.formatNumber, nameOf(node))
    }
  }
  drawObjects(model.elements, model.nodes, true)

  // Selected objects are drawn again on top
  pen.color = palette.selection
  drawObjects(
    model.elements.filter(({ id }) => scene.selectedElementIds.has(id)),
    model.nodes.filter(({ id }) => scene.selectedNodeIds.has(id)),
    false
  )

  const highlighted = nodes.get(scene.highlightedNodeId ?? "")
  if (highlighted) {
    pen.move(highlighted.x, highlighted.z)
    pen.drawBCircle(2)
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
