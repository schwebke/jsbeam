/** Where JSBeam differs from JBeam on purpose, see docs/adr/0001. */
import { describe, expect, test } from "vitest"
import {
  AnalysisError,
  calculateModal,
  calculateStatic,
} from "../../src/core/analysis.ts"
import { moment } from "../../src/core/element.ts"
import { formatMessage, type Message } from "../../src/core/messages.ts"
import { NO_HINGES, type Element, type Model } from "../../src/core/model.ts"
import { ebBeam, ebsBeam, node, referenceModel, truss } from "./helpers.ts"

function errorOf(calculate: () => unknown): Message {
  try {
    calculate()
  } catch (error) {
    if (error instanceof AnalysisError) {
      return error.detail
    }
    throw error
  }
  throw new Error("No error")
}

function movementsOf(model: Model): string[] {
  const error = errorOf(() => calculateStatic(model))
  if (error.code !== "kinematic") {
    throw new Error(`Unexpected error: ${error.code}`)
  }
  return error.movements.map(({ node, direction }) => `${node} ${direction}`)
}

describe("kinematic systems", () => {
  test("a beam without supports", () => {
    const model = {
      nodes: [node("a", 0, 0), node("b", 3, 4)],
      elements: [ebBeam("a", "b")],
    }
    expect(movementsOf(model)).toEqual([])
  })

  test("a beam that can only slide", () => {
    const model = {
      nodes: [node("a", 0, 0, "z"), node("b", 5, 0, "z")],
      elements: [ebBeam("a", "b")],
    }
    expect(movementsOf(model)).toEqual([])
  })

  test("a frame that can turn as a whole does not blame a node", () => {
    const frame = (support: string) => ({
      nodes: [
        node("a", -6, 4, "z"),
        node("b", -6, -2),
        node("c", 6, -2),
        node("d", 6, 4, support),
      ],
      elements: [ebBeam("a", "b"), ebBeam("b", "c"), ebBeam("c", "d")],
    })
    const error = errorOf(() => calculateStatic(frame("x")))
    expect(error).toEqual({ code: "kinematic", movements: [] })
    expect(formatMessage(error)).toBe(
      "The structure is kinematic: it can move without deforming"
    )
    expect(() => calculateStatic(frame("xz"))).not.toThrow()
  })

  test("a node connected to trusses only, with a free rotation", () => {
    const model = {
      nodes: [
        node("a", 0, 0, "xzr"),
        { ...node("b", 4, 0, "", { fz: 1 }), label: "top" },
        node("c", 2, 3, "xzr"),
      ],
      elements: [truss("a", "b"), truss("c", "b")],
    }
    const error = errorOf(() => calculateStatic(model))
    expect(error).toEqual({
      code: "kinematic",
      movements: [{ node: "'top' (node-2)", nodeId: "b", direction: "r" }],
    })
    expect(() => calculateStatic(model)).toThrow(
      "The structure is kinematic: 'top' (node-2) can rotate freely"
    )
  })

  test("a vertical truss does not hold its node sideways", () => {
    const model = {
      nodes: [node("a", 0, 0, "xzr"), node("b", 0, -3, "r")],
      elements: [truss("a", "b")],
    }
    expect(movementsOf(model)).toEqual(["node-2 x"])
  })

  test("hinges in a row", () => {
    const hinged = { hinges: { ...NO_HINGES, Mk: true } }
    const model = {
      nodes: [
        node("a", 0, 0, "xz"),
        node("b", 1, 0),
        node("c", 2, 0),
        node("d", 3, 0, "xz"),
      ],
      elements: [
        ebBeam("a", "b", hinged),
        ebBeam("b", "c", hinged),
        ebBeam("c", "d"),
      ],
    }
    expect(movementsOf(model)).toEqual([])
  })

  test("a hinge that lets a cantilever swing is not blamed", () => {
    // It may be intended, and a support missing
    const cantilever = (Mi: boolean, support = "") => ({
      nodes: [
        node("a", 0, 0, "xz"),
        node("b", 4, 0, "z"),
        node("c", 6, 0, support, { fz: 5 }),
      ],
      elements: [
        ebBeam("a", "b"),
        ebBeam("b", "c", { hinges: { ...NO_HINGES, Mi } }),
      ],
    })
    expect(movementsOf(cantilever(true))).toEqual([])
    expect(() => calculateStatic(cantilever(false))).not.toThrow()
    expect(() => calculateStatic(cantilever(true, "z"))).not.toThrow()
  })

  test("a node without elements", () => {
    const model = {
      nodes: [node("a", 0, 0, "xzr"), node("b", 1, 0), node("c", 9, 9, "z")],
      elements: [ebBeam("a", "b")],
    }
    expect(movementsOf(model)).toEqual(["node-3 x", "node-3 r"])
  })

  test("modal analysis reports them, too", () => {
    const model = {
      nodes: [node("a", 0, 0), node("b", 1, 0)],
      elements: [ebBeam("a", "b")],
    }
    expect(errorOf(() => calculateModal(model)).code).toBe("kinematic")
  })

  test("slender and stiff structures are not mistaken for them", () => {
    const count = 100
    const names = Array.from({ length: count + 1 }, (_, i) => `n${i}`)
    const model = {
      nodes: names.map((name, i) =>
        node(name, i * 0.1, i * 0.07, i === 0 ? "xzr" : "")
      ),
      elements: names.slice(1).map((name, i) =>
        ebBeam(names[i], name, {
          sectionalValues: { EA: i % 2 ? 1e10 : 1e5, EI: i % 3 ? 1 : 1e6 },
        })
      ),
    }
    expect(() => calculateStatic(model)).not.toThrow()
  })

  // Compares the rules for single elements with the stiffness of their hinges
  test("all combinations of hinges either work or are reported", () => {
    const fixed = [node("a", 0, 0, "xzr"), node("b", 3, 0, "xzr")]
    const free = node("c", 0, 9)
    for (const beam of [ebBeam, ebsBeam]) {
      for (let bits = 0; bits < 64; ++bits) {
        const [Ni, Vi, Mi, Nk, Vk, Mk] = [1, 2, 4, 8, 16, 32].map(
          (bit) => (bits & bit) !== 0
        )
        const element: Element = beam("a", "b", {
          hinges: { Ni, Vi, Mi, Nk, Vk, Mk },
          distributedLoad: { vi: 1, vk: 2, ni: 1, nk: 0 },
        })
        const model = {
          nodes: [...fixed, free],
          elements: [element, ebBeam("a", "c")],
        }
        // The released forces have to be independent of each other
        const works =
          !(Ni && Nk) &&
          !(Vi && Vk) &&
          [Vi, Vk, Mi, Mk].filter(Boolean).length < 3
        if (works) {
          const { elements } = calculateStatic(model)
          const forces = Object.entries({ Ni, Vi, Mi, Nk, Vk, Mk })
          for (const [name, released] of forces) {
            const force = elements[0][name as keyof typeof element.hinges]
            expect(Number.isFinite(force)).toBe(true)
            if (released) {
              expect(force).toBeCloseTo(0, 12)
            }
          }
        } else {
          expect(errorOf(() => calculateStatic(model)).code).toBe(
            "element-kinematic"
          )
        }
      }
    }
  })
})

describe("models that cannot be calculated", () => {
  test("no node can move", () => {
    const nodes = [node("a", 0, 0, "xzr"), node("b", 1, 0, "xzr")]
    const model = { nodes, elements: [ebBeam("a", "b")] }
    expect(errorOf(() => calculateStatic(model)).code).toBe("no-dofs")
    const empty = { nodes: [], elements: [] }
    expect(errorOf(() => calculateStatic(empty)).code).toBe("no-dofs")
  })

  test("an element without length", () => {
    const model = {
      nodes: [node("a", 1, 1, "xzr"), node("b", 1, 1)],
      elements: [ebBeam("a", "b")],
    }
    expect(errorOf(() => calculateStatic(model))).toEqual({
      code: "element-without-length",
      element: "beam-1",
      elementId: model.elements[0].id,
    })
  })

  test("elements without stiffness", () => {
    const nodes = [node("a", 0, 0, "xzr"), node("b", 2, 0)]
    const withStiffness = (EA: number, EI: number, GAs: number) => ({
      nodes,
      elements: [ebsBeam("a", "b", { sectionalValues: { EA, EI, GAs } })],
    })
    expect(movementsOf(withStiffness(0, 1, 1))).toEqual(["node-2 x"])
    expect(movementsOf(withStiffness(1, 1, 0))).toEqual(["node-2 z"])
    expect(movementsOf(withStiffness(1, 0, 0))).toEqual([
      "node-2 z",
      "node-2 r",
    ])
  })

  test("modal analysis without mass", () => {
    const model = {
      nodes: [node("a", 0, 0, "xzr"), node("b", 2, 0)],
      elements: [ebBeam("a", "b", { mass: 0 })],
    }
    expect(() => calculateStatic(model)).not.toThrow()
    expect(errorOf(() => calculateModal(model)).code).toBe("no-mass")
  })
})

describe("support reactions", () => {
  test("balance all loads", () => {
    const model = referenceModel("constraints")
    const { nodes } = calculateStatic(model)
    const sum = (values: (number | null)[]) =>
      values.reduce<number>((total, value) => total + (value ?? 0), 0)
    // The elements of this model have no distributed loads
    expect(sum(nodes.map((n) => n.rfx))).toBeCloseTo(
      -sum(model.nodes.map((n) => n.loads.fx)),
      9
    )
    expect(sum(nodes.map((n) => n.rfz))).toBeCloseTo(
      -sum(model.nodes.map((n) => n.loads.fz)),
      9
    )
  })
})

describe("modal analysis", () => {
  test("does not depend on loads", () => {
    const loaded = calculateModal(referenceModel("mixed-frame-loaded"))
    const unloaded = calculateModal(referenceModel("mixed-frame"))
    expect(loaded.eigenmodes).toEqual(unloaded.eigenmodes)
  })

  test("only has eigenmodes with mass", () => {
    const { eigenmodes, system } = calculateModal(
      referenceModel("example-frame")
    )
    expect(system.dofCount).toBe(12)
    expect(eigenmodes).toHaveLength(7)
  })

  test("finds the correct frequencies of a stiff structure", () => {
    const { eigenmodes } = calculateModal(referenceModel("steel-frame"))
    // See tests/reference/README.md
    const expected = [
      10.0564912354, 34.9458588173, 154.787127359, 155.69371547, 219.987590556,
      361.221083996,
    ]
    expect(eigenmodes).toHaveLength(expected.length)
    eigenmodes.forEach(({ frequency }, i) => {
      expect(Math.abs(frequency / expected[i] - 1)).toBeLessThan(1e-10)
    })
  })

  test("does not depend on the units", () => {
    const { nodes, elements } = referenceModel("example-frame")
    const scaled = (factor: number): Model => ({
      nodes,
      elements: elements.map((element) => ({
        ...element,
        mass: element.mass * factor,
        sectionalValues: Object.fromEntries(
          Object.entries(element.sectionalValues).map(([name, value]) => [
            name,
            (value as number) * factor,
          ])
        ),
      })) as Element[],
    })
    const frequencies = (factor: number) =>
      calculateModal(scaled(factor)).eigenmodes.map((mode) => mode.frequency)
    const expected = frequencies(1)
    for (const factor of [1e-9, 1e9]) {
      frequencies(factor).forEach((frequency, i) => {
        expect(Math.abs(frequency / expected[i] - 1)).toBeLessThan(1e-10)
      })
    }
  })
})

describe("known solutions", () => {
  // Beam on two supports with a uniform load, once by constraints and once by
  // hinges: maximum moment ql²/8, rotation at the ends ql³/(24 EI)
  test.each([
    ["constraints", "xz", NO_HINGES],
    ["hinges", "xzr", { ...NO_HINGES, Mi: true, Mk: true }],
  ])("simple beam by %s", (_, support, hinges) => {
    const [q, l, EI] = [6, 4, 1e4]
    const model = {
      // The cantilever only makes sure that there is a DOF
      nodes: [
        node("a", 0, 0, support),
        node("b", l, 0, support),
        node("c", 0, 9, "xz"),
      ],
      elements: [
        ebBeam("a", "b", {
          hinges,
          distributedLoad: { vi: q, vk: q, ni: 0, nk: 0 },
        }),
        ...(support === "xzr" ? [ebBeam("a", "c")] : []),
      ],
    }
    if (support !== "xzr") {
      model.nodes.pop()
    }
    const [beam] = calculateStatic(model).elements
    expect(moment(beam, 0.5)).toBeCloseTo((q * l * l) / 8, 9)
    const rotation = (q * l * l * l) / (24 * EI)
    expect(Math.abs(beam.endDisplacements[2])).toBeCloseTo(rotation, 12)
    expect(beam.endDisplacements[5]).toBeCloseTo(-beam.endDisplacements[2], 12)
  })
})
