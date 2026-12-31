import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"
import { afterAll, beforeAll, expect, test } from "vitest"

const CLI = fileURLToPath(new URL("../../cli/jsbeam.ts", import.meta.url))
const MODELS = fileURLToPath(new URL("../reference/models/", import.meta.url))
const truss = join(MODELS, "truss.json")

let directory: string
beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "jsbeam-"))
})
afterAll(() => {
  rmSync(directory, { recursive: true })
})

function run(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [CLI, ...args],
    { encoding: "utf8" }
  )
  return { status, stdout, stderr }
}

test("writes text to the console", () => {
  const { status, stdout, stderr } = run("--show-all", truss)
  expect(stderr).toBe("")
  expect(status).toBe(0)
  const lines = stdout.split("\n")
  expect(lines.slice(0, 4)).toEqual([
    `Loading model from: ${truss}`,
    "Performing static analysis...",
    "Exporting results to console (format: text)",
    "JBeam Results",
  ])
  expect(lines.at(-2)).toBe("Analysis completed successfully.")
})

test("keeps JSON on standard output parseable", () => {
  const { status, stdout, stderr } = run("-f", "json", "-a", "modal", truss)
  expect(status).toBe(0)
  expect(JSON.parse(stdout)).toMatchObject({ analysis: "modal" })
  expect(stderr).toContain("Analysis completed successfully.")
})

test("reads compressed models and writes files", () => {
  const input = join(directory, "model.json.gz")
  const output = join(directory, "results.html")
  writeFileSync(input, gzipSync(readFileSync(truss)))
  const { status, stdout } = run(
    ...["-i", input, "-o", output, "-f", "html-classic", "-s"]
  )
  expect(status).toBe(0)
  expect(stdout).toContain(
    `Exporting results to: ${output} (format: html-classic)`
  )
  const expected = new URL(
    "../reference/results/truss.all.html",
    import.meta.url
  )
  expect(readFileSync(output, "utf8")).toBe(readFileSync(expected, "utf8"))
})

test("writes the same HTML page as the application, in light colours", () => {
  const frame = join(MODELS, "mixed-frame-loaded.json")
  const page = run("-f", "html", frame)
  expect(page.status).toBe(0)
  expect(page.stdout).toContain("<h1>JSBeam Results</h1>")
  expect(page.stdout).not.toContain("prefers-color-scheme")
  // Nothing has a label, so that everything is included
  expect(page.stdout).toContain('<th scope="row">node-6</th>')
  expect(page.stdout).toContain(">node-6</text>")

  const { stdout } = run("-f", "html", "-a", "modal", frame)
  expect(stdout).toMatch(/<p>Eigenmode 0, f = [\d.]+<\/p>/)
  expect(stdout).toContain('stroke="var(--drawing-displacement)"')
})

test("--show-all adds what has no label to the HTML page", () => {
  expect(run("-f", "html", truss).stdout).not.toContain("beam-1")
  expect(run("-f", "html", "-s", truss).stdout).toContain("beam-1")
})

test("shows warnings", () => {
  const model = JSON.parse(readFileSync(truss, "utf8")) as {
    beams: { material: { EA: number } }[]
  }
  model.beams[0].material.EA = 0
  const input = join(directory, "warning.json")
  writeFileSync(input, JSON.stringify(model))
  const { stdout } = run(input)
  expect(stdout).toContain(
    "Warning: Model loaded with 1 warning(s):\n" +
      "  - Truss beam-1 has non-positive EA: 0.0\n"
  )
})

test.each([
  [["-x"], "Unknown argument: -x"],
  [["a.json", "b.json"], "Unknown argument: b.json"],
  [
    ["-f", "pdf"],
    "Invalid output format: pdf. Use 'text', 'html', 'html-classic' or 'json'",
  ],
  [["-a"], "Missing analysis type after -a"],
  [["-s"], "No input file specified"],
  [["missing.json"], "Input file not found: missing.json"],
  [[CLI], "Only JSON files are supported in CLI mode"],
])("reports wrong arguments: %j", (args, message) => {
  const { status, stderr } = run(...args)
  expect(status).toBe(1)
  expect(stderr).toBe(`Error: ${message}\n`)
})

test("shows usage and version", () => {
  expect(run()).toMatchObject({ status: 1 })
  expect(run("-h")).toMatchObject({ status: 0 })
  expect(run("-h").stdout).toContain("--show-all")
  expect(run("-v").stdout).toMatch(/^JSBeam CLI v\d/)
})
