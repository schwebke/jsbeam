/**
 * Compares the calculation with JBeam's results. See
 * tests/reference/README.md for the files and the intended differences.
 */
import { readdirSync } from "node:fs"
import { describe, expect, test } from "vitest"
import { calculateModal, calculateStatic } from "../../src/core/analysis.ts"
import { JBEAM_STOP_CONDITIONS } from "../../src/core/math/eigen.ts"
import type { Model } from "../../src/core/model.ts"
import { formatClassicHtml } from "../../src/core/output/html-classic.ts"
import { formatJson } from "../../src/core/output/json.ts"
import { formatText } from "../../src/core/output/text.ts"
import { readReference, referenceModel } from "./helpers.ts"

const RELATIVE = 1e-9
/** Limit for values near zero, relative to the largest value of their kind. */
const NEAR_ZERO = 1e-12

interface ResultsJson {
  nodes: {
    id: string
    label: string
    displacements: Record<string, number>
    supportReactions: Record<string, number>
  }[]
  elements: {
    id: string
    label: string
    stressResultants: Record<string, number>
  }[]
}

interface AnalysisJson {
  version: string
  analysis: string
  dofCount: number
  results: ResultsJson
  eigenmodes: ({ frequency: number | null } & ResultsJson)[]
  elementMatrices: Record<string, unknown>[]
}

function referenceResults(name: string): AnalysisJson {
  return JSON.parse(readReference(`results/${name}.json`)) as AnalysisJson
}

const models = readdirSync(new URL("../reference/models", import.meta.url))
  .filter((file) => file.endsWith(".json"))
  .map((file) => file.replace(".json", ""))

const modalModels = readdirSync(
  new URL("../reference/results", import.meta.url)
)
  .filter((file) => file.endsWith(".modal.json"))
  .map((file) => file.replace(".modal.json", ""))

/** All numbers in a JSON value, with the path that leads to them. */
function numbers(value: unknown, path = ""): [string, number][] {
  if (typeof value === "number") {
    return [[path, value]]
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, item]) =>
      numbers(item, `${path}/${key}`)
    )
  }
  return []
}

function expectClose(actual: unknown, expected: unknown, nearZero = NEAR_ZERO) {
  const expectedNumbers = numbers(expected)
  const actualNumbers = new Map(numbers(actual))
  expect([...actualNumbers.keys()]).toEqual(
    expectedNumbers.map(([path]) => path)
  )

  const largest = Math.max(...expectedNumbers.map(([, v]) => Math.abs(v)), 0)
  const different = expectedNumbers.flatMap(([path, value]) => {
    const other = actualNumbers.get(path)!
    const limit = RELATIVE * Math.abs(value) + nearZero * largest
    return Math.abs(other - value) <= limit ? [] : [{ path, value, other }]
  })
  expect(different).toEqual([])
}

const names = ({ nodes, elements }: ResultsJson) =>
  [...nodes, ...elements].map(({ id, label }) => ({ id, label }))

function expectResults(
  actual: ResultsJson,
  expected: ResultsJson,
  nearZero?: number
) {
  expect(names(actual)).toEqual(names(expected))
  const displacements = (r: ResultsJson) => r.nodes.map((n) => n.displacements)
  const forces = (r: ResultsJson) => [
    r.nodes.map((n) => n.supportReactions),
    r.elements.map((e) => e.stressResultants),
  ]
  expectClose(displacements(actual), displacements(expected), nearZero)
  expectClose(forces(actual), forces(expected), nearZero)
}

/** JBeam leaves loads in constrained directions out of the reactions. */
function includeLoads(results: ResultsJson, model: Model): ResultsJson {
  return {
    ...results,
    nodes: results.nodes.map((node, i) => ({
      ...node,
      supportReactions: Object.fromEntries(
        Object.entries(node.supportReactions).map(([direction, reaction]) => [
          direction,
          reaction -
            model.nodes[i].loads[direction as keyof Model["nodes"][0]["loads"]],
        ])
      ),
    })),
  }
}

/** Multiplies all displacements and forces by a factor. */
function scale<T>(value: T, factor: number): T {
  return JSON.parse(JSON.stringify(value), (_, item: unknown) =>
    typeof item === "number" ? item * factor : item
  ) as T
}

describe("static analysis", () => {
  test.each(models)("%s", (name) => {
    const model = referenceModel(name)
    const expected = referenceResults(`${name}.static`)
    const actual = JSON.parse(
      formatJson(model, calculateStatic(model))
    ) as AnalysisJson

    expect(Object.keys(actual)).toEqual(Object.keys(expected))
    expect(actual.version).toBe(expected.version)
    expect(actual.analysis).toBe("static")
    expect(actual.dofCount).toBe(expected.dofCount)
    expectResults(actual.results, includeLoads(expected.results, model))

    actual.elementMatrices.forEach((matrices, i) => {
      const reference = expected.elementMatrices[i]
      expect(Object.keys(matrices)).toEqual(Object.keys(reference))
      expect(matrices.id).toEqual(reference.id)
      expect(matrices.type).toEqual(reference.type)
      expect(matrices.locationVector).toEqual(reference.locationVector)
      for (const [name, matrix] of Object.entries(matrices)) {
        expectClose(matrix, reference[name])
      }
    })
    expect(actual.elementMatrices.length).toBe(expected.elementMatrices.length)
  })
})

describe("modal analysis with JBeam's stop conditions", () => {
  test.each(modalModels)("%s", (name) => {
    const model = referenceModel(name)
    const expected = referenceResults(`${name}.modal`)
    const actual = JSON.parse(
      formatJson(model, calculateModal(model, JBEAM_STOP_CONDITIONS))
    ) as AnalysisJson

    expect(actual.analysis).toBe("modal")
    expect(actual.dofCount).toBe(expected.dofCount)
    // Only translations have mass
    const translations = model.nodes.flatMap(({ constraints: { x, z } }) =>
      [x, z].filter((constrained) => !constrained)
    )
    expect(actual.eigenmodes.length).toBe(translations.length)

    const meaningful = expected.eigenmodes.slice(0, actual.eigenmodes.length)
    const frequencies = (modes: { frequency: number | null }[]) =>
      modes.map(({ frequency }) => frequency)
    expectClose(frequencies(actual.eigenmodes), frequencies(meaningful))

    actual.eigenmodes.forEach((eigenmode, i) => {
      if (name === "coinciding-frequencies") {
        return // The eigenmodes are not unique
      }
      const signs = eigenmode.nodes.flatMap((node, n) =>
        Object.entries(node.displacements).map(
          ([direction, d]) =>
            d * meaningful[i].nodes[n].displacements[direction]
        )
      )
      const sign = Math.sign(signs.reduce((sum, value) => sum + value))
      expectResults(scale(eigenmode, sign), meaningful[i], 1e-9)
    })
  })
})

describe("text and classic HTML output", () => {
  test.each([
    "ebbeam-hinges",
    "example-tutorial1",
    "mixed-frame-loaded",
    "truss",
  ])("%s", (name) => {
    const model = referenceModel(name)
    const results = calculateStatic(model)
    // Whether a rounding error is positive or negative does not matter
    const normalize = (text: string) => text.replaceAll("-0.000", "0.000")

    for (const [selection, showAll] of [
      ["labeled", false],
      ["all", true],
    ] as const) {
      const expected = (extension: string) =>
        normalize(readReference(`results/${name}.${selection}.${extension}`))
      expect(normalize(formatText(model, results, { showAll }))).toBe(
        expected("txt")
      )
      expect(normalize(formatClassicHtml(model, results, { showAll }))).toBe(
        expected("html")
      )
    }
  })
})
