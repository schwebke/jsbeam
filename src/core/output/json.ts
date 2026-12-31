import type { ModalAnalysis, Results, StaticAnalysis } from "../analysis.ts"
import type { Model } from "../model.ts"
import { elementName, nodeName } from "../names.ts"
import { endValues } from "./content.ts"

const VERSION = "1.0"

/**
 * Results with full precision, all nodes and elements, all eigenmodes and the
 * element matrices. The format is the same as JBeam's, see docs/cli.md.
 */
export function formatJson(
  model: Model,
  analysis: StaticAnalysis | ModalAnalysis
): string {
  const { system } = analysis
  const json = {
    version: VERSION,
    analysis: analysis.analysis,
    dofCount: system.dofCount,
    ...(analysis.analysis === "modal"
      ? {
          eigenmodes: analysis.eigenmodes.map((eigenmode) => ({
            frequency: eigenmode.frequency,
            ...resultsJson(model, eigenmode),
          })),
        }
      : { results: resultsJson(model, analysis) }),
    elementMatrices: system.elements.map((element, i) => ({
      id: elementName(i),
      type: model.elements[i].type,
      length: element.length,
      locationVector: element.locationVector,
      transformation: element.a,
      localStiffness: element.Sl,
      globalStiffness: element.Sg,
      localMass: element.Ml,
      globalMass: element.Mg,
      globalLoad: element.Lg,
    })),
  }
  return JSON.stringify(json, null, 2) + "\n"
}

function resultsJson(model: Model, { nodes, elements }: Results) {
  return {
    nodes: nodes.map(({ dx, dz, dr, rfx, rfz, rm }, i) => ({
      id: nodeName(i),
      label: model.nodes[i].label,
      displacements: { dx, dz, dr },
      supportReactions: {
        ...(rfx !== null && { fx: rfx }),
        ...(rfz !== null && { fz: rfz }),
        ...(rm !== null && { m: rm }),
      },
    })),
    elements: elements.map((element, i) => {
      const { Ni, Vi, Mi, Nk, Vk, Mk } = endValues(element)
      return {
        id: elementName(i),
        label: model.elements[i].label,
        stressResultants:
          model.elements[i].type === "truss"
            ? { Ni, Nk }
            : { Ni, Vi, Mi, Nk, Vk, Mk },
      }
    }),
  }
}
