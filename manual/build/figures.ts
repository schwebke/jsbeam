// The drawings of the manual, made from models with the application's own code.
import { readFileSync } from "node:fs"

import {
  resultsOf,
  type Calculated,
  type Calculation,
} from "../../src/app/calculation.ts"
import { addElement, addNode } from "../../src/app/edit.ts"
import {
  DEFAULT_VIEW_SETTINGS,
  elementDefaults,
} from "../../src/app/settings.ts"
import { NODE_CONSTRAINTS, type NodeCommand } from "../../src/app/state.ts"
import { calculateModal, calculateStatic } from "../../src/core/analysis.ts"
import { readModel } from "../../src/core/file-format.ts"
import type { Constraints, Model } from "../../src/core/model.ts"
import { automaticScales, type ResultKind } from "../../src/drawing/results.ts"
import { drawingSvg } from "../../src/drawing/scene-svg.ts"
import type { Size } from "../../src/drawing/viewport.ts"
import {
  createNumberFormatter,
  TEXTS,
  type Language,
} from "../../src/i18n/language.ts"

const { free, clamped } = {
  free: NODE_CONSTRAINTS["node-free"],
  clamped: NODE_CONSTRAINTS["node-rxz"],
}

/** The model of the first chapter. */
export const EXAMPLE: Model = readModel(
  readFileSync(new URL("../models/example.json", import.meta.url), "utf8")
).model

/** The frame of the chapter on modal analysis. */
export function modalFrame(elementLength: number): Model {
  return withElements(
    polyline([-4, 4], [-4, 0], [4, 0], [4, 4]).flatMap(([from, to]) =>
      divide(from, to, elementLength)
    )
  )
}

const TOWER = withElements([
  ...divide([-3, 5], [-3, 0], 1),
  ...divide([3, 5], [3, 0], 1),
  ...divide([-3, 3], [3, 3], 1),
  ...divide([-3, 0], [3, 0], 1),
  ...divide([-2, 0], [-2, -2], 1),
  ...divide([2, 0], [2, -2], 1),
  [
    [-2, -2],
    [-1, -3],
  ],
  ...divide([-1, -3], [1, -3], 1),
  [
    [1, -3],
    [2, -2],
  ],
])

const FIGURES = {
  /** The problem as a sketch, which is not a drawing of the application. */
  task: () =>
    readFileSync(new URL("../models/task.svg", import.meta.url), "utf8"),
  "example-structure": (language) =>
    draw(language, withoutLabels(withoutLoads(EXAMPLE))),
  "example-load": (language) => draw(language, EXAMPLE),
  "example-displacement": (language) =>
    draw(language, EXAMPLE, { show: "displacement" }),
  "example-moment": (language) => draw(language, EXAMPLE, { show: "moment" }),
  "example-shear-force": (language) =>
    draw(language, EXAMPLE, { show: "shear-force" }),
  nodes: (language) =>
    draw(language, nodeSymbols(language), {
      size: { width: 600, height: 420 },
    }),
  "modal-coarse": (language) =>
    draw(language, modalFrame(2), { show: "displacement", size: HALF_WIDTH }),
  "modal-fine": (language) =>
    draw(language, modalFrame(1), { show: "displacement", size: HALF_WIDTH }),
  "modal-animation": (language) => animate(language, TOWER),
} satisfies Record<string, (language: Language) => string>

export type Figure = keyof typeof FIGURES

export function isFigure(name: string): name is Figure {
  return Object.hasOwn(FIGURES, name)
}

export function figure(name: Figure, language: Language): string {
  return FIGURES[name](language)
}

type Point = readonly [x: number, z: number]
type Line = readonly [from: Point, to: Point]

function polyline(...points: readonly Point[]): readonly Line[] {
  return points.slice(1).map((point, i) => [points[i], point])
}

function divide(from: Point, to: Point, length: number): readonly Line[] {
  const count = Math.round(
    Math.hypot(to[0] - from[0], to[1] - from[1]) / length
  )
  const at = (i: number): Point => [
    from[0] + ((to[0] - from[0]) * i) / count,
    from[1] + ((to[1] - from[1]) * i) / count,
  ]
  return Array.from({ length: count }, (_, i) => [at(i), at(i + 1)])
}

/** EBS beams with the default values. The lowest nodes are clamped. */
function withElements(lines: readonly Line[]): Model {
  const bottom = Math.max(...lines.flat().map(([, z]) => z))
  let model: Model = { nodes: [], elements: [] }
  const nodeAt = ([x, z]: Point): string => {
    const find = () => model.nodes.find((n) => n.x === x && n.z === z)?.id
    if (find() === undefined) {
      const constraints: Constraints = z === bottom ? clamped : free
      model = addNode(model, { x, z }, constraints)
    }
    return find()!
  }
  const defaults = elementDefaults(DEFAULT_VIEW_SETTINGS)
  for (const [from, to] of lines) {
    const [start, end] = [nodeAt(from), nodeAt(to)]
    model = addElement(model, "ebsbeam", start, end, defaults)
  }
  return model
}

function withoutLabels({ nodes, elements }: Model): Model {
  return {
    nodes: nodes.map((node) => ({ ...node, label: "" })),
    elements: elements.map((element) => ({ ...element, label: "" })),
  }
}

function withoutLoads({ nodes, elements }: Model): Model {
  const distributedLoad = { vi: 0, vk: 0, ni: 0, nk: 0 }
  return {
    nodes,
    elements: elements.map((element) =>
      element.type === "truss" ? element : { ...element, distributedLoad }
    ),
  }
}

function nodeSymbols(language: Language): Model {
  const commands = Object.keys(NODE_CONSTRAINTS) as NodeCommand[]
  return {
    nodes: commands.map((command, i) => ({
      id: command,
      label: TEXTS[language].menuItems[command],
      x: 6 * Math.floor(i / 4),
      z: 2 * (i % 4),
      constraints: NODE_CONSTRAINTS[command],
      loads: { fx: 0, fz: 0, m: 0 },
    })),
    elements: [],
  }
}

export function calculate({ analysis, model }: Calculation): Calculated {
  return analysis === "static"
    ? { analysis, results: calculateStatic(model) }
    : { analysis, eigenmodes: calculateModal(model).eigenmodes, index: 0 }
}

const HALF_WIDTH: Size = { width: 440, height: 340 }

interface DrawOptions {
  /** Models without loads show their first eigenmode. */
  readonly show?: ResultKind
  readonly size?: Size
  readonly factor?: number
}

function draw(
  language: Language,
  model: Model,
  { show, size, factor = 1 }: DrawOptions = {}
): string {
  const analysis = model === EXAMPLE ? "static" : "modal"
  const results = show ? resultsOf(calculate({ analysis, model })) : null
  const scales = results && automaticScales(model, results)
  const scene = {
    model,
    results:
      show && results && scales
        ? {
            results,
            shown: new Set([show]),
            scales: {
              ...scales,
              displacementScale: factor * scales.displacementScale,
            },
          }
        : null,
    showNames: false,
    selectedNodeIds: new Set<string>(),
    selectedElementIds: new Set<string>(),
    baseSize: DEFAULT_VIEW_SETTINGS.baseSize,
    formatNumber: createNumberFormatter(language),
  }
  return drawingSvg(scene, TEXTS[language].drawing, size)
}

/** Like "animate mode", also in its duration. The curve is close to a sine. */
function animate(language: Language, model: Model): string {
  const at = (factor: number) =>
    draw(language, model, { show: "displacement", factor }).split("\n")
  const [left, right] = [at(-1), at(1)]
  const pathOf = (line: string) => /^<path d="([^"]*)"/.exec(line)?.[1]
  return right
    .map((line, i) => {
      const [from, to] = [pathOf(left[i]), pathOf(line)]
      return from === undefined || from === to
        ? line
        : line.replace(
            "/>",
            `><animate attributeName="d" dur="2s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.37 0 0.63 1;0.37 0 0.63 1" values="${from};${to};${from}"/></path>`
          )
    })
    .join("\n")
}
