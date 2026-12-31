import type { Results, NodeResult } from "../analysis.ts"
import {
  moment,
  normalForce,
  shearForce,
  type ElementResult,
} from "../element.ts"
import type { Model } from "../model.ts"
import { displayName, elementName, hasLabel, nodeName } from "../names.ts"
import { formatNumber } from "./format-number.ts"

export interface OutputTexts {
  readonly title: string
  readonly supportReactions: string
  readonly node: string
  readonly nodalDisplacements: string
  readonly stressResultants: string
  readonly beam: string
  readonly truss: string
}

/** The texts of JBeam's CLI. */
export const CLI_TEXTS: OutputTexts = {
  title: "JBeam Results",
  supportReactions: "Support Reactions",
  node: "Node",
  nodalDisplacements: "Nodal Displacements",
  stressResultants: "Stress Resultants",
  beam: "EB-beam",
  truss: "Truss",
}

/** For the output of the application, which follows its language. */
export interface Localization {
  /** Language tag, such as "de". */
  readonly language: string
  readonly texts: OutputTexts
  readonly formatNumber: (value: number) => string
}

export interface OutputOptions {
  /** Include nodes and elements without a label. */
  readonly showAll: boolean
}

export interface LocalizedOptions extends OutputOptions {
  /** Written below the title. */
  readonly subtitle?: string
  /** Missing for the CLI, which has JBeam's English texts and numbers. */
  readonly localization?: Localization
}

export function localizationOf({ localization }: LocalizedOptions) {
  return localization ?? { language: "en", texts: CLI_TEXTS, formatNumber }
}

/** What the text and HTML output shows. */
export interface Content {
  readonly supports: readonly NodeOutput[]
  readonly nodes: readonly NodeOutput[]
  readonly beams: readonly ElementOutput[]
  readonly trusses: readonly ElementOutput[]
  /** Beams and trusses in the order of the model. */
  readonly elements: readonly ElementOutput[]
}

export interface NodeOutput {
  readonly name: string
  readonly result: NodeResult
}

export interface ElementOutput {
  readonly name: string
  readonly isTruss: boolean
  readonly result: ElementResult
}

export function collectContent(
  model: Model,
  results: Results,
  { showAll }: OutputOptions
): Content {
  const nodes = model.nodes.flatMap((node, i) =>
    showAll || hasLabel(node)
      ? [
          {
            name: displayName(node.label, nodeName(i)),
            result: results.nodes[i],
          },
        ]
      : []
  )
  const elements = model.elements.flatMap((element, i) =>
    showAll || hasLabel(element)
      ? [
          {
            name: displayName(element.label, elementName(i)),
            isTruss: element.type === "truss",
            result: results.elements[i],
          },
        ]
      : []
  )
  return {
    supports: nodes.filter(
      ({ result: { rfx, rfz, rm } }) =>
        rfx !== null || rfz !== null || rm !== null
    ),
    nodes,
    beams: elements.filter(({ isTruss }) => !isTruss),
    trusses: elements.filter(({ isTruss }) => isTruss),
    elements,
  }
}

/** Stress resultants at both ends, in the order of the output. */
export function endValues(result: ElementResult) {
  return {
    Ni: normalForce(result, 0),
    Vi: shearForce(result, 0),
    Mi: moment(result, 0),
    Nk: normalForce(result, 1),
    Vk: shearForce(result, 1),
    Mk: moment(result, 1),
  }
}
