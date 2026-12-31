import { describe, expect, it } from "vitest"
import {
  calculate,
  resultsOf,
  type Calculated,
} from "../../src/app/calculation.ts"
import { isEnabled, type Command } from "../../src/app/commands.ts"
import {
  exportResults,
  type PageOptions,
} from "../../src/app/export-results.ts"
import { infoSections } from "../../src/app/info.ts"
import { resultsPage } from "../../src/app/results-page.ts"
import { adjustEntries } from "../../src/app/settings.ts"
import {
  currentResults,
  INITIAL_STATE,
  reduce,
  resultScales,
  type AppAction,
  type AppState,
} from "../../src/app/state.ts"
import { deflection } from "../../src/core/deflection.ts"
import { moment } from "../../src/core/element.ts"
import type { Model } from "../../src/core/model.ts"
import { automaticScales } from "../../src/drawing/results.ts"
import { toScreen } from "../../src/drawing/viewport.ts"
import {
  createNumberFormatter,
  createSignificantFormatter,
  TEXTS,
  type Language,
} from "../../src/i18n/language.ts"
import { ebBeam, node, referenceModel, truss } from "../core/helpers.ts"

const command = (command: Command): AppAction => ({ type: "command", command })
const run = (state: AppState, ...actions: AppAction[]) =>
  actions.reduce(reduce, state)

/** Does what the web worker does. Its results are copies. */
function finish(state: AppState): AppState {
  const calculation = state.calculation!
  const outcome = structuredClone(calculate(structuredClone(calculation)))
  return run(state, { type: "calculation-finished", calculation, outcome })
}

function calculated(model: Model, analysis: "static" | "modal"): Calculated {
  const outcome = calculate({ analysis, model })
  if (outcome.type === "failed") {
    throw new Error("calculation failed")
  }
  return outcome.calculated
}

/** A cantilever. */
const MODEL: Model = {
  nodes: [node("a", 0, 0, "xzr"), node("b", 5, 0, "", { fz: 10 })],
  elements: [ebBeam("a", "b")],
}
const LOADED = run(INITIAL_STATE, {
  type: "resize",
  size: { width: 800, height: 600 },
})
const START: AppState = { ...LOADED, model: MODEL, savedModel: MODEL }
const STATIC = finish(run(START, command("calculate-static")))
const MODAL = finish(run(START, command("calculate-modal")))
const at = (x: number, z: number): AppAction => ({
  type: "click",
  point: toScreen(START.viewport, { x, z }),
})
const addNode = [command("node-free"), at(9, 9)]

describe("calculation", () => {
  it("shows the displacement if no kind of result is switched on", () => {
    expect([...STATIC.shownResults]).toEqual(["displacement"])
    expect(STATIC.calculation).toBeNull()
    expect(STATIC.status).toEqual({ code: "calculated" })
    const moment = run(START, command("show-moment"))
    const state = finish(run(moment, command("calculate-static")))
    expect([...state.shownResults]).toEqual(["moment"])
  })

  it("belongs to its model, also with undo and redo", () => {
    const edited = run(STATIC, ...addNode)
    expect(currentResults(edited)).toBeNull()
    const undone = run(edited, command("undo"))
    expect(currentResults(undone)).toBe(currentResults(STATIC))
    expect(currentResults(run(undone, command("redo")))).toBeNull()
  })

  it("keeps results of the earlier model if it is edited meanwhile", () => {
    const state = finish(run(START, command("calculate-static"), ...addNode))
    expect(state.status).toEqual({ code: "calculated-earlier-model" })
    expect(currentResults(state)).toBeNull()
    expect(currentResults(run(state, command("undo")))).not.toBeNull()
  })

  it("forgets results that undo and redo cannot reach", () => {
    // Supported nodes, so that the models can be calculated
    const add = (x: number) => [command("node-rxz"), at(x, 9)]
    const first = finish(run(STATIC, ...add(9), command("calculate-static")))
    expect([...first.calculated.keys()]).toEqual([MODEL, first.model])
    const other = run(first, command("undo"), ...add(3))
    const state = finish(run(other, command("calculate-static")))
    expect([...state.calculated.keys()]).toEqual([MODEL, state.model])
  })

  it("can be cancelled, before anything else", () => {
    const started = run(START, command("pan"), command("calculate-static"))
    for (const type of ["escape", "cancel-calculation"] as const) {
      const state = run(started, { type })
      expect(state.calculation).toBeNull()
      expect(state.tool).toMatchObject({ type: "pan" })
      expect(state.status).toEqual({ code: "calculation-cancelled" })
      // Its results may already be on the way
      const calculation = started.calculation!
      const outcome = calculate(calculation)
      const late: AppAction = {
        type: "calculation-finished",
        calculation,
        outcome,
      }
      expect(run(state, late)).toBe(state)
    }
  })

  it("stops when another model is opened", () => {
    const state = run(START, command("calculate-static"), command("new"))
    expect(state.calculation).toBeNull()
  })

  it("reports why it has failed", () => {
    const model = { ...MODEL, nodes: [node("a", 0, 0), node("b", 5, 0)] }
    const state = finish(run({ ...START, model }, command("calculate-static")))
    expect(state.status).toEqual({ code: "calculation-failed" })
    expect(state.notice).toMatchObject({
      type: "calculation-failed",
      detail: { code: "kinematic" },
    })
    expect(currentResults(state)).toBeNull()
  })

  it("selects what is the reason", () => {
    const [a, b] = MODEL.nodes
    const loose = { ...MODEL, nodes: [a, b, node("c", 9, 0, "xz")] }
    const [element] = MODEL.elements
    const cases: [Model, string[], string[]][] = [
      [loose, ["c"], []],
      // Nothing in particular, so the selection stays
      [{ ...MODEL, nodes: [node("a", 0, 0), b] }, ["a"], []],
      [{ ...MODEL, nodes: [a, { ...b, x: 0 }] }, [], [element.id]],
    ]
    for (const [model, nodeIds, elementIds] of cases) {
      const start = {
        ...START,
        model,
        selection: { nodeIds: new Set(["a"]), elementIds: new Set<string>() },
      }
      const { selection } = finish(run(start, command("calculate-static")))
      expect([...selection.nodeIds]).toEqual(nodeIds)
      expect([...selection.elementIds]).toEqual(elementIds)
    }
  })
})

describe("eigenmodes", () => {
  it("are shown one after the other, in both directions", () => {
    const indexOf = (state: AppState) => {
      const c = state.calculated.get(state.model)
      return c?.analysis === "modal" ? c.index : null
    }
    // Only the two displacements of the free node have mass
    expect(indexOf(MODAL)).toBe(0)
    expect(indexOf(run(MODAL, command("next-mode")))).toBe(1)
    expect(indexOf(run(MODAL, command("previous-mode")))).toBe(1)
    const around = run(MODAL, command("next-mode"), command("next-mode"))
    expect(indexOf(around)).toBe(0)
    expect(run(STATIC, command("next-mode")).calculated).toEqual(
      STATIC.calculated
    )
  })

  it("are discarded by a static calculation", () => {
    const state = finish(run(MODAL, command("calculate-static")))
    expect(state.calculated.get(MODEL)?.analysis).toBe("static")
  })
})

describe("animation", () => {
  it("needs results and shows the displacement", () => {
    expect(run(START, command("animate-mode")).isAnimated).toBe(false)
    const hidden = run(MODAL, command("show-displacement"))
    expect(hidden.shownResults.size).toBe(0)
    const state = run(hidden, command("animate-mode"))
    expect(state.isAnimated).toBe(true)
    expect([...state.shownResults]).toEqual(["displacement"])
    expect(run(state, command("animate-mode")).isAnimated).toBe(false)
  })

  it("stops when the model or its view changes", () => {
    const state = run(MODAL, command("animate-mode"))
    for (const actions of [addNode, [command("view")], [command("new")]]) {
      expect(run(state, ...actions).isAnimated).toBe(false)
    }
    expect(run(state, command("next-mode")).isAnimated).toBe(true)
  })
})

describe("commands", () => {
  it("are available as far as there are results", () => {
    const availability = {
      canUndo: false,
      canRedo: false,
      hasResults: true,
      hasEigenmodes: false,
    }
    expect(isEnabled("write-text", availability)).toBe(true)
    expect(isEnabled("next-mode", availability)).toBe(false)
    const none = { ...availability, hasResults: false }
    expect(isEnabled("animate-mode", none)).toBe(false)
    expect(isEnabled("show-moment", none)).toBe(true)
  })

  it("start afresh with another model", () => {
    const state = run(STATIC, command("new"))
    expect(state.shownResults.size).toBe(0)
    expect(state.calculated.size).toBe(0)
  })
})

describe("scales", () => {
  it.each(["steel-frame", "mixed-frame-loaded", "truss"])(
    "make the results of %s fit the structure",
    (name) => {
      const model = referenceModel(name)
      const results = resultsOf(calculated(model, "static"))
      const scales = automaticScales(model, results)
      const xs = model.nodes.map(({ x }) => x)
      const zs = model.nodes.map(({ z }) => z)
      const size = Math.max(
        Math.max(...xs) - Math.min(...xs),
        Math.max(...zs) - Math.min(...zs)
      )
      const largest = Math.max(
        ...results.elements.map((e) => Math.max(Math.abs(e.Ni), Math.abs(e.Nk)))
      )
      expect((largest * scales.normalForceScale) / size).toBeCloseTo(0.15, 2)
    }
  )

  it("do not blow up rounding errors", () => {
    const model: Model = {
      nodes: [node("a", 0, 0, "xzr"), node("b", 3, 4, "", { fx: 3, fz: 4 })],
      elements: [ebBeam("a", "b")],
    }
    const { momentScale, shearForceScale, normalForceScale } = automaticScales(
      model,
      resultsOf(calculated(model, "static"))
    )
    expect(momentScale).toBe(1)
    expect(shearForceScale).toBe(1)
    expect(normalForceScale).toBe(0.12)
  })

  it("stay as they are once the user enters one", () => {
    const automatic = resultScales(STATIC)
    const dialog = run(STATIC, command("view"))
    const state = run(dialog, {
      type: "settings-entered",
      changes: { automaticScales: false, momentScale: 7 },
    })
    expect(resultScales(state)).toMatchObject({ ...automatic, momentScale: 7 })
    const back = run(state, {
      type: "settings-entered",
      changes: { automaticScales: true },
    })
    expect(resultScales(back)).toEqual(automatic)
  })

  it("switch automatic off when entered, and are dropped by it", () => {
    const entered = adjustEntries({ momentScale: "7" }, "momentScale")
    expect(entered).toEqual({ momentScale: "7", automaticScales: false })
    expect(
      adjustEntries({ ...entered, automaticScales: true }, "automaticScales")
    ).toEqual({ automaticScales: true })
    expect(adjustEntries({ baseSize: "7" }, "baseSize")).toEqual({
      baseSize: "7",
    })
  })
})

describe("info", () => {
  it("opens for a single object and stays active", () => {
    const state = run(STATIC, at(5, 0), command("info"), at(2, 0))
    expect(state.dialog).toEqual({
      type: "info",
      group: { type: "ebbeam", ids: ["a-b"] },
    })
    expect(state.selection.nodeIds.size).toBe(0)
    expect(state.tool).toEqual({ type: "info" })
    const nothing = run(STATIC, command("info"), at(2, 3))
    expect(nothing.status).toEqual({ code: "nothing-found" })
  })

  it("shows displacements where a node can move, reactions elsewhere", () => {
    const results = currentResults(STATIC)!
    const sections = (id: string) =>
      infoSections(MODEL, results, { type: "node", ids: [id] })
    expect(sections("a").map(({ id }) => id)).toEqual(["supportReactions"])
    expect(sections("b").map(({ id }) => id)).toEqual(["displacements"])
    const [{ rows }] = sections("a")
    expect(rows[1].name).toBe("Fz")
    expect(rows[1].value).toBeCloseTo(-10)
  })

  it("shows extreme values and displacements in the directions of X and Z", () => {
    const model: Model = {
      nodes: [node("a", 0, 0, "xzr"), node("b", 0, 5, "", { fx: 10 })],
      elements: [ebBeam("a", "b")],
    }
    const results = resultsOf(calculated(model, "static"))
    const [element] = model.elements
    const sections = infoSections(model, results, {
      type: "ebbeam",
      ids: [element.id],
    })
    const valueOf = (name: string) =>
      sections.flatMap(({ rows }) => rows).find((row) => row.name === name)!
    expect(valueOf("dX2").value).toBeCloseTo(results.nodes[1].dx, 12)
    expect(valueOf("dZ2").value).toBeCloseTo(0, 12)
    const [e] = results.elements
    expect(valueOf("minDeflection")).toMatchObject({
      value: deflection(element, e, 1),
      at: 5,
    })
    expect(valueOf("Mmax").value).toBe(Math.max(moment(e, 0), moment(e, 1)))
  })

  it("has four significant digits", () => {
    const en = createSignificantFormatter("en")
    expect([1234.56, -0.00123456, 0, -0, 1e-17].map(en)).toEqual([
      "1,235",
      "-0.001235",
      "0.000",
      "0.000",
      "0.000",
    ])
    expect(createSignificantFormatter("de")(12.3456)).toBe("12,35")
  })
})

describe("export", () => {
  const write = (
    format: "text" | "html",
    model: Model,
    analysis: "static" | "modal",
    language: Language,
    subtitle?: string,
    page?: Partial<PageOptions>
  ) =>
    exportResults(format, model, calculated(model, analysis), {
      localization: {
        language,
        texts: TEXTS[language].output,
        formatNumber: createNumberFormatter(language),
      },
      subtitle,
      showAll: false,
      page: {
        theme: "system",
        results: null,
        showNames: false,
        baseSize: 5,
        label: "Drawing",
        ...page,
      },
    })

  it("follows the language", () => {
    const loads = { fx: 0, fz: 12345, m: 0 }
    const model = {
      ...MODEL,
      nodes: [MODEL.nodes[0], { ...MODEL.nodes[1], loads }],
    }
    const text = write("text", model, "static", "de")
    expect(text).toContain("Auflagerkräfte")
    expect(text).toContain("EB Balken beam-1")
    expect(text).toContain("Fz = -12.345,000")
    const html = write("html", model, "static", "de")
    expect(html).toContain('<html lang="de">')
    expect(html).toContain('<meta charset="utf-8">')
  })

  it("has all objects only if none has a label", () => {
    expect(write("text", MODEL, "static", "en")).toContain("node-2")
    const [a, b] = MODEL.nodes
    const labelled = { ...MODEL, nodes: [{ ...a, label: "A" }, b] }
    const text = write("text", labelled, "static", "en")
    expect(text).toContain("'A' (node-1)")
    expect(text).not.toContain("node-2")
    expect(text).not.toContain("beam-1")
  })

  it("has a drawing in HTML, with the names used in the tables", () => {
    const html = write("html", MODEL, "static", "en")
    expect(html).toContain('aria-label="Drawing"')
    for (const name of ["node-1", "node-2", "beam-1", "10.000"]) {
      expect(html).toContain(`>${name}</text>`)
    }
    expect(html).not.toMatch(/NaN|Infinity|undefined/)
    expect(write("text", MODEL, "static", "en")).not.toContain("svg")

    const [a, b] = MODEL.nodes
    const labelled = { ...MODEL, nodes: [{ ...a, label: "<A>" }, b] }
    const some = write("html", labelled, "static", "en")
    expect(some).toContain(">&lt;A&gt;</text>")
    expect(some).not.toContain(">node-2</text>")
    const all = write("html", labelled, "static", "en", undefined, {
      showNames: true,
    })
    expect(all).toContain(">node-2</text>")
  })

  it("is light, unless it should follow the system", () => {
    const dark = "prefers-color-scheme: dark"
    expect(write("html", MODEL, "static", "en")).toContain(dark)
    const page = { theme: "light" } as const
    const light = write("html", MODEL, "static", "en", undefined, page)
    expect(light).toContain("color-scheme: light;")
    expect(light).not.toContain(dark)
  })

  it("has the diagrams that are shown, cut off if they are huge", () => {
    const results = resultsOf(calculated(MODEL, "static"))
    const heightWith = (momentScale: number) => {
      const scales = { ...automaticScales(MODEL, results), momentScale }
      const html = write("html", MODEL, "static", "en", undefined, {
        results: { results, scales, shown: new Set(["moment"]) },
      })
      expect(html).toContain('fill="var(--drawing-stressResultantFill)"')
      const [, height] = /<svg .* height="(\d+)"/.exec(html)!
      return Number(height)
    }
    const normal = heightWith(automaticScales(MODEL, results).momentScale)
    expect(heightWith(1e9)).toBeGreaterThan(normal)
    expect(heightWith(1e9)).toBeLessThan(1700)
  })

  it("can be shown on a page, whatever is in the labels", () => {
    const content = "</script><b>$&"
    const name = "a<b.txt"
    const page = resultsPage({ format: "text", name, content }, "en", "Get")
    expect(page).toContain("<pre>\n&lt;/script&gt;&lt;b&gt;$&amp;</pre>")
    expect(page.match(/<\/script>/g)).toHaveLength(1)

    const html = write("html", MODEL, "static", "en")
    const file = { format: "html", name: "a.html", content: html } as const
    const shown = resultsPage(file, "en", "Get")
    expect(shown.match(/<body>/g)).toHaveLength(1)
    const [literal] = /"\\u003c!doctype.*?(?<!\\)"/.exec(shown)!
    expect(JSON.parse(literal)).toBe(html)
  })

  it("names the eigenmode", () => {
    const subtitle = TEXTS.en.eigenmode(0, "2.262")
    for (const format of ["text", "html"] as const) {
      expect(write(format, MODEL, "modal", "en", subtitle)).toContain(
        "Eigenmode 0, f = 2.262"
      )
    }
  })
})

it("trusses have no moment, but are part of the scales", () => {
  const model: Model = {
    nodes: [node("a", 0, 0, "xzr"), node("b", 4, 0, "zr", { fx: 2 })],
    elements: [truss("a", "b")],
  }
  const scales = automaticScales(model, resultsOf(calculated(model, "static")))
  expect(scales.normalForceScale).toBe(0.3)
  expect(scales.displacementScale).toBe(5000)
})
