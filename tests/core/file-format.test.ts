import { readdirSync } from "node:fs"
import { describe, expect, test } from "vitest"
import {
  FileFormatError,
  readModel,
  writeModel,
} from "../../src/core/file-format.ts"
import type { Message } from "../../src/core/messages.ts"
import { readReference } from "./helpers.ts"

/* eslint-disable @typescript-eslint/no-explicit-any */

/** The example frame after a change to its JSON. */
function changed(change: (json: any) => void): string {
  const json = JSON.parse(readReference("models/mixed-frame.json"))
  change(json)
  return JSON.stringify(json)
}

function errorsOf(text: string): readonly Message[] {
  try {
    readModel(text)
  } catch (error) {
    if (error instanceof FileFormatError) {
      return error.details
    }
    throw error
  }
  return []
}

const files = readdirSync(new URL("../reference/models", import.meta.url))

test.each(files)("%s stays the same when read and written", (file) => {
  const { model } = readModel(readReference(`models/${file}`))
  const written = writeModel(model)
  expect(readModel(written).model).toEqual(model)
})

test("translates field names to glossary terms", () => {
  const { model } = readModel(
    changed((json) => {
      json.beams[1].material.GA = 7
      json.beams[1].internalHinges.mk = true
    })
  )
  const element = model.elements[1]
  expect(element).toMatchObject({
    type: "ebsbeam",
    sectionalValues: { GAs: 7 },
    hinges: { Mi: false, Mk: true },
  })
})

test("writes the fields of the schema, numbered by position", () => {
  const { model } = readModel(
    changed((json) => {
      json.nodes[0].id = "first"
      json.beams[0].nodeIds[0] = "first"
      json.beams[0].id = "column"
    })
  )
  const original = JSON.parse(readReference("models/mixed-frame.json"))
  expect(JSON.parse(writeModel(model))).toEqual(original)
})

test("optional fields have defaults", () => {
  const { model } = readModel(
    changed((json) => {
      const { id, type, nodeIds, material } = json.beams[0]
      json.beams[0] = { id, type, nodeIds, material }
      delete json.nodes[0].label
    })
  )
  expect(model.nodes[0].label).toBe("")
  expect(model.elements[0]).toMatchObject({
    label: "",
    mass: 0,
    distributedLoad: { vi: 0, vk: 0, ni: 0, nk: 0 },
    hinges: { Ni: false, Mk: false },
  })
})

describe("errors", () => {
  test("not JSON", () => {
    expect(errorsOf("{")).toMatchObject([{ code: "invalid-json" }])
  })

  test.each(["null", "[]", "1"])("%s is not a model", (text) => {
    expect(errorsOf(text)).toContainEqual({
      code: "invalid-value",
      path: "File",
      expected: "object",
    })
  })

  test("all problems are reported at once", () => {
    const text = changed((json) => {
      json.version = "2.0"
      delete json.nodes[1].loads
      json.nodes[2].coordinates.x = "6"
      json.nodes[3].constraints.y = true
      json.beams[0].material.EI = -1
      json.beams[1].type = "beam"
      json.beams[2].nodeIds.pop()
      json.beams[3] = null
      json.beams[4].distributedLoads = {}
    })
    expect(errorsOf(text)).toEqual([
      {
        code: "invalid-value",
        path: "version",
        expected: { oneOf: ["1.0"] },
      },
      { code: "missing-field", path: "nodes[1].loads" },
      {
        code: "invalid-value",
        path: "nodes[2].coordinates.x",
        expected: "number",
      },
      { code: "unknown-field", path: "nodes[3].constraints.y" },
      {
        code: "invalid-value",
        path: "beams[0].material.EI",
        expected: "non-negative number",
      },
      {
        code: "invalid-value",
        path: "beams[1].type",
        expected: { oneOf: ["truss", "ebbeam", "ebsbeam"] },
      },
      {
        code: "invalid-value",
        path: "beams[2].nodeIds",
        expected: "two node ids",
      },
      { code: "invalid-value", path: "beams[3]", expected: "object" },
      { code: "unknown-field", path: "beams[4].distributedLoads" },
    ])
  })

  test("numbers too large for double precision", () => {
    const text = readReference("models/truss.json").replace(
      /"x": [\d.-]+/,
      '"x": 1e999'
    )
    expect(errorsOf(text)).toMatchObject([{ code: "invalid-value" }])
  })

  test("wrong references", () => {
    const text = changed((json) => {
      json.nodes[5].id = "node-1"
      json.beams[1].id = " "
      json.beams[2].nodeIds = ["node-3", "node-9"]
    })
    expect(errorsOf(text)).toEqual([
      { code: "duplicate-id", item: "node", id: "node-1" },
      { code: "empty-id", item: "beam" },
      { code: "unknown-node", elementId: "beam-3", nodeId: "node-9" },
      { code: "unknown-node", elementId: "beam-5", nodeId: "node-6" },
      { code: "unknown-node", elementId: "beam-6", nodeId: "node-6" },
    ])
  })
})

test("warnings", () => {
  const { warnings } = readModel(
    changed((json) => {
      json.nodes.push({ ...json.nodes[0], id: "extra" })
      json.beams[0].nodeIds = ["node-1", "node-1"]
      json.beams[0].material.EA = 0
    })
  )
  expect(warnings).toEqual([
    { code: "same-node-twice", elementId: "beam-1" },
    {
      code: "non-positive-stiffness",
      elementId: "beam-1",
      elementType: "beam",
      field: "EA",
      value: 0,
    },
    { code: "unconnected-node", nodeId: "extra" },
    { code: "coincident-nodes", nodeIds: ["node-1", "extra"] },
  ])

  const empty = {
    version: "1.0",
    modelType: "structural",
    nodes: [],
    beams: [],
  }
  expect(readModel(JSON.stringify(empty)).warnings).toEqual([
    { code: "no-nodes" },
    { code: "no-elements" },
  ])
})
