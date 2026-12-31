import { describe, expect, it } from "vitest"
import { commandOfKey } from "../../src/app/commands.ts"
import { addNode, moveNodes } from "../../src/app/edit.ts"
import {
  findProblem,
  isZeroStiffness,
  readChanges,
  type Field,
} from "../../src/app/form.ts"
import { numberToInput, parseNumber } from "../../src/app/number-input.ts"
import {
  changeProperties,
  firstObjectName,
  propertyFields,
} from "../../src/app/properties.ts"
import { nodeAt, objectsAt, objectsInWindow } from "../../src/app/selection.ts"
import type { Model } from "../../src/core/model.ts"
import { ebBeam, ebsBeam, node } from "../core/helpers.ts"

describe("numbers", () => {
  it("are read with a point or a comma", () => {
    for (const [text, value] of [
      ["1.5", 1.5],
      ["1,5", 1.5],
      ["1.000", 1],
      [" -,5 ", -0.5],
      ["2,1e8", 2.1e8],
      ["1E-3", 0.001],
    ] as const) {
      expect(parseNumber(text)).toBe(value)
    }
  })

  it("are rejected with thousands separators or other text", () => {
    for (const text of [
      "1.000,5",
      "1,000.5",
      "1 000",
      "",
      "-",
      "0x10",
      "1e999",
      "NaN",
    ]) {
      expect(parseNumber(text)).toBeNull()
    }
  })

  it("keep all digits when shown and read again", () => {
    for (const value of [0.1 + 0.2, 1e15, 1.5e22, -1234567.891, 1e-9, 0]) {
      for (const language of ["en", "de"] as const) {
        expect(parseNumber(numberToInput(value, language))).toBe(value)
      }
    }
    expect(numberToInput(1234567.5, "de")).toBe("1234567,5")
    expect(numberToInput(1e15, "en")).toBe("1e15")
  })
})

describe("selection", () => {
  const sizes = { radius: 0.25, baseUnit: 0.2 }
  const model: Model = {
    nodes: [
      node("free", 0, 0),
      node("fixed", 10, 0, "xzr"),
      node("x", 0, 10, "x"),
      node("z", 10, 10, "z"),
    ],
    elements: [ebBeam("free", "fixed"), ebBeam("x", "z")],
  }
  const hits = (x: number, z: number) => {
    const { nodeIds, elementIds } = objectsAt(model, { x, z }, sizes)
    return [...nodeIds, ...elementIds]
  }

  it("finds nodes by the symbols of their supports", () => {
    expect(hits(0.2, 0)).toEqual(["free"])
    expect(hits(10.5, 0.7)).toEqual(["fixed"])
    expect(hits(-0.9, 10.3)).toEqual(["x"])
    expect(hits(9.6, 10.9)).toEqual(["z"])
    expect(hits(0, 0.7)).toEqual([])
  })

  it("finds elements only where there is no node", () => {
    expect(hits(5, 0.2)).toEqual(["free-fixed"])
    expect(hits(5, 0.3)).toEqual([])
    expect(hits(0, 0)).toEqual(["free"])
  })

  it("finds elements without length", () => {
    const point = { x: 1, z: 1 }
    const nodes = [node("a", 1, 1), node("b", 1, 1)]
    const short = { nodes, elements: [ebBeam("a", "b")] }
    const window = objectsInWindow(short, { x: 0, z: 0 }, { x: 2, z: 2 })
    expect(window.elementIds.size).toBe(1)
    expect(nodeAt(short, point, 0.1)?.id).toBe("a")
  })
})

describe("editing", () => {
  it("gives new nodes a unique id", () => {
    const model = { nodes: [node("node-2", 0, 0)], elements: [] }
    const position = { x: 1, z: 1 }
    const { nodes } = addNode(model, position, node("", 0, 0).constraints)
    expect(nodes.map(({ id }) => id)).toEqual(["node-2", "node-3"])
  })

  it("moves without adding digits", () => {
    const model = {
      nodes: [node("a", 0.1, 0), node("b", 1 / 3, 0)],
      elements: [],
    }
    const ids = new Set(["a", "b"])
    const { nodes } = moveNodes(model, ids, { x: 0, z: 0 }, { x: 0.2, z: 0 })
    expect(nodes[0].x).toBe(0.3)
    expect(nodes[1].x).toBe(1 / 3 + 0.2)
  })
})

describe("properties of several objects", () => {
  const model: Model = {
    nodes: [
      { ...node("a", 0, 0, "x", { fz: 5 }), label: "A" },
      node("b", 1, 0, "", { fz: 5 }),
      node("c", 2, 0, "", { fx: 1 }),
    ],
    elements: [ebsBeam("a", "b"), ebsBeam("b", "c")],
  }
  const nodes = { type: "node", ids: ["a", "b"] } as const

  it("are shown if they are the same", () => {
    const values = Object.fromEntries(
      propertyFields(model, nodes).map(({ id, value }) => [id, value])
    )
    expect(values).toMatchObject({
      constraintX: null,
      constraintZ: false,
      fz: 5,
      fx: 0,
      x: 0,
      label: "A",
    })
    expect(firstObjectName(model, nodes)).toBe("'A' (node-1)")
  })

  it("change only where the user has changed them", () => {
    const changed = changeProperties(model, nodes, {
      constraintZ: true,
      label: "B",
      x: 7,
    })
    expect(changed.nodes).toEqual([
      { ...node("a", 7, 0, "xz", { fz: 5 }), label: "B" },
      node("b", 1, 0, "z", { fz: 5 }),
      model.nodes[2],
    ])
    expect(changed.nodes[2]).toBe(model.nodes[2])
  })

  it("change hinges only for the first element", () => {
    const group = { type: "ebsbeam", ids: ["b-c", "a-b"] } as const
    const changes = { hingeMi: true, GAs: 3, vi: 2 }
    const [ab, bc] = changeProperties(model, group, changes).elements
    expect(ab).toMatchObject({
      hinges: { Mi: false },
      sectionalValues: { EA: 1e5, EI: 1e4, GAs: 3 },
      distributedLoad: { vi: 2, vk: 0 },
    })
    expect(bc).toMatchObject({ hinges: { Mi: true, Mk: false } })
  })

  it("return the same model without a difference", () => {
    expect(changeProperties(model, nodes, { fz: 5 })).toBe(model)
  })
})

describe("form", () => {
  const EA: Field = { id: "EA", type: "number", rule: "stiffness", value: 5 }
  const various: Field = { ...EA, id: "EI", value: null }

  it("reports only what has been changed", () => {
    const fields = [EA, various]
    expect(readChanges(fields, {}, "en")).toEqual({})
    expect(readChanges(fields, { EA: "5", EI: "" }, "en")).toEqual({})
    expect(readChanges(fields, { EA: "6,5", EI: "0" }, "en")).toEqual({
      EA: 6.5,
      EI: 0,
    })
  })

  it("reports problems, and a stiffness of zero as a warning", () => {
    expect(findProblem(EA, "", "en")).toBe("not-a-number")
    expect(findProblem(EA, "-1", "en")).toBe("negative-stiffness")
    expect(readChanges([EA], { EA: "-1" }, "en")).toBeNull()
    expect(findProblem(EA, "0", "en")).toBeNull()
    expect(isZeroStiffness(EA, "0")).toBe(true)
    expect(isZeroStiffness(EA, "-1")).toBe(false)
    expect(isZeroStiffness(EA, undefined)).toBe(false)
  })
})

describe("shortcuts", () => {
  const press = (key: string, modifiers = {}) =>
    commandOfKey({
      key,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      ...modifiers,
    })

  it("are recognized", () => {
    expect(press("z", { ctrlKey: true })).toBe("undo")
    expect(press("Z", { ctrlKey: true, shiftKey: true })).toBe("redo")
    expect(press("y", { ctrlKey: true })).toBe("redo")
    expect(press("s", { metaKey: true })).toBe("save")
    expect(press("Delete")).toBe("delete")
    expect(press("z")).toBeNull()
    expect(press("s", { ctrlKey: true, altKey: true })).toBeNull()
  })
})
