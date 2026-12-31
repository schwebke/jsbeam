// Ported from JBeam's View.paint. Needs no browser, as the CLI uses it, too.
import type { Results } from "../core/analysis.ts"
import type { Element, Model, Node } from "../core/model.ts"
import { elementName, nodeName } from "../core/names.ts"
import { drawElement } from "./draw-element.ts"
import { drawNode } from "./draw-node.ts"
import { drawElementResults } from "./draw-results.ts"
import type { Palette } from "./palette.ts"
import { Pen, type DrawingContext } from "./pen.ts"
import {
  elementsWithResults,
  type ResultKind,
  type ResultScales,
} from "./results.ts"
import type { Viewport } from "./viewport.ts"

export interface SceneResults {
  readonly results: Results
  /** There is at least one. */
  readonly shown: ReadonlySet<ResultKind>
  readonly scales: ResultScales
}

/** What is drawn of the model. */
export interface ModelScene {
  readonly model: Model
  /** Null if there are none, or none of them is shown. */
  readonly results: SceneResults | null
  /** Shows the names of objects without a label. */
  readonly showNames: boolean
  readonly selectedNodeIds: ReadonlySet<string>
  readonly selectedElementIds: ReadonlySet<string>
  readonly viewport: Viewport
  /** Size of symbols in pixels per base unit. */
  readonly baseSize: number
  readonly palette: Palette
  readonly formatNumber: (value: number) => string
}

/** Returns the pen, which has the colour of the selection. */
export function drawModel(
  context: DrawingContext,
  scene: ModelScene,
  pixelRatio: number
): Pen {
  const { model, viewport, palette } = scene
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
  const selectedNodes = model.nodes.filter(({ id }) =>
    scene.selectedNodeIds.has(id)
  )
  pen.color = palette.selection
  drawObjects(
    model.elements.filter(({ id }) => scene.selectedElementIds.has(id)),
    selectedNodes,
    false
  )
  // The symbol of a node can be too small to notice its colour
  selectedNodes.forEach((node) => drawRing(pen, node))
  return pen
}

export function drawRing(pen: Pen, { x, z }: Node): void {
  pen.move(x, z)
  pen.drawBCircle(2)
}
