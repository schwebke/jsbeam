#!/usr/bin/env node
/**
 * Command line interface: calculates a model file and writes the results. The
 * options and the text output are the same as those of JBeam's CLI. So is the
 * HTML output with the format "html-classic".
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { gunzipSync } from "node:zlib"
import packageJson from "../package.json" with { type: "json" }
import type { Calculated } from "../src/app/calculation.ts"
import { exportResults } from "../src/app/export-results.ts"
import { DEFAULT_VIEW_SETTINGS } from "../src/app/settings.ts"
import {
  calculateModal,
  calculateStatic,
  type ModalAnalysis,
  type StaticAnalysis,
} from "../src/core/analysis.ts"
import { FileFormatError, readModel } from "../src/core/file-format.ts"
import { formatMessage } from "../src/core/messages.ts"
import type { Model } from "../src/core/model.ts"
import { formatClassicHtml } from "../src/core/output/html-classic.ts"
import { formatJson } from "../src/core/output/json.ts"
import { formatText } from "../src/core/output/text.ts"
import { automaticScales } from "../src/drawing/results.ts"
import {
  createNumberFormatter,
  createSignificantFormatter,
  TEXTS,
} from "../src/i18n/language.ts"

const USAGE = `JSBeam CLI v${packageJson.version}
Usage: node cli/jsbeam.ts [OPTIONS] INPUT_FILE

OPTIONS:
  -i, --input FILE       Input JSON model file (.json or .json.gz)
  -o, --output FILE      Output results file (default: console)
  -f, --format FORMAT    Output format: text|html|html-classic|json
                         (default: text, html-classic looks as in JBeam)
  -a, --analysis TYPE    Analysis type: static|modal (default: static)
  -s, --show-all         Show all items including unlabeled ones with JSON IDs
                         (JSON output always contains all items)
  -v, --version          Show version information
  -h, --help             Show this help message

Examples:
  node cli/jsbeam.ts model.json
  node cli/jsbeam.ts -i model.json -o results.txt -f text -a static
  node cli/jsbeam.ts -i model.json -o results.html -f html -a modal
  node cli/jsbeam.ts -f json -a modal model.json  # Full precision, all eigenmodes
  node cli/jsbeam.ts --show-all model.json  # Include unlabeled items`

const FORMATS = ["text", "html", "html-classic", "json"] as const
type Format = (typeof FORMATS)[number]
type AnalysisType = "static" | "modal"

interface Options {
  input: string | null
  output: string | null
  format: Format
  analysis: AnalysisType
  showAll: boolean
  version: boolean
  help: boolean
}

function parseArguments(args: readonly string[]): Options {
  const options: Options = {
    input: null,
    output: null,
    format: "text",
    analysis: "static",
    showAll: false,
    version: false,
    help: false,
  }

  const rest = [...args]
  const valueAfter = (arg: string, name: string): string => {
    const value = rest.shift()
    if (value === undefined) {
      throw new Error(`Missing ${name} after ${arg}`)
    }
    return value
  }

  let arg: string | undefined
  while ((arg = rest.shift()) !== undefined) {
    switch (arg) {
      case "-h":
      case "--help":
        options.help = true
        break
      case "-v":
      case "--version":
        options.version = true
        break
      case "-i":
      case "--input":
        options.input = valueAfter(arg, "input file")
        break
      case "-o":
      case "--output":
        options.output = valueAfter(arg, "output file")
        break
      case "-f":
      case "--format": {
        const format = valueAfter(arg, "output format")
        const known = FORMATS.find((name) => name === format)
        if (known === undefined) {
          throw new Error(
            `Invalid output format: ${format}. Use 'text', 'html', 'html-classic' or 'json'`
          )
        }
        options.format = known
        break
      }
      case "-a":
      case "--analysis": {
        const analysis = valueAfter(arg, "analysis type")
        if (analysis !== "static" && analysis !== "modal") {
          throw new Error(
            `Invalid analysis type: ${analysis}. Use 'static' or 'modal'`
          )
        }
        options.analysis = analysis
        break
      }
      case "-s":
      case "--show-all":
        options.showAll = true
        break
      default:
        if (options.input !== null || arg.startsWith("-")) {
          throw new Error(`Unknown argument: ${arg}`)
        }
        options.input = arg
    }
  }
  return options
}

function run(args: readonly string[]): void {
  const options = parseArguments(args)
  if (options.version) {
    console.log(`JSBeam CLI v${packageJson.version}`)
    return
  }
  if (options.help) {
    console.log(USAGE)
    return
  }
  const { input, output, format, analysis } = options
  if (input === null) {
    throw new Error("No input file specified")
  }

  // Keep standard output parseable when it receives the JSON results
  const status =
    format === "json" && output === null ? console.error : console.log

  status(`Loading model from: ${input}`)
  const model = loadModel(input, status)

  status(`Performing ${analysis} analysis...`)
  const calculated =
    analysis === "modal" ? calculateModal(model) : calculateStatic(model)

  const target = output ?? "console"
  status(
    `Exporting results to${output === null ? "" : ":"} ${target} (format: ${format})`
  )
  const results = formatResults(model, calculated, format, options.showAll)
  if (output === null) {
    process.stdout.write(results)
  } else {
    writeFileSync(output, results)
  }

  status("Analysis completed successfully.")
}

function loadModel(path: string, status: (line: string) => void): Model {
  if (!existsSync(path)) {
    throw new Error(`Input file not found: ${path}`)
  }
  const isCompressed = /\.json\.gz$/i.test(path)
  if (!isCompressed && !/\.json$/i.test(path)) {
    throw new Error("Only JSON files are supported in CLI mode")
  }

  const content = readFileSync(path)
  const { model, warnings } = readModel(
    (isCompressed ? gunzipSync(content) : content).toString("utf8")
  )
  if (warnings.length > 0) {
    status(`Warning: Model loaded with ${warnings.length} warning(s):`)
    for (const warning of warnings) {
      status(`  - ${formatMessage(warning)}`)
    }
  }
  return model
}

function formatResults(
  model: Model,
  calculated: StaticAnalysis | ModalAnalysis,
  format: Format,
  showAll: boolean
): string {
  if (format === "json") {
    return formatJson(model, calculated)
  }
  // Like JBeam, text and HTML only show the first eigenmode
  const results =
    calculated.analysis === "modal" ? calculated.eigenmodes[0] : calculated
  switch (format) {
    case "html":
      return formatPage(model, calculated, showAll)
    case "html-classic":
      return formatClassicHtml(model, results, { showAll })
    case "text":
      return formatText(model, results, { showAll })
  }
}

/**
 * The same page as from the application, but always light. It shows the loads of a
 * static analysis, and the displacement of the first eigenmode.
 */
function formatPage(
  model: Model,
  analysis: StaticAnalysis | ModalAnalysis,
  showAll: boolean
): string {
  const texts = TEXTS.en
  const isModal = analysis.analysis === "modal"
  const calculated: Calculated = isModal
    ? { analysis: "modal", eigenmodes: analysis.eigenmodes, index: 0 }
    : { analysis: "static", results: analysis }
  const mode = isModal ? analysis.eigenmodes[0] : null
  const formatFrequency = createSignificantFormatter("en")
  return exportResults("html", model, calculated, {
    localization: {
      language: "en",
      texts: texts.output,
      formatNumber: createNumberFormatter("en"),
    },
    subtitle: mode
      ? texts.eigenmode(0, formatFrequency(mode.frequency))
      : undefined,
    showAll,
    page: {
      theme: "light",
      results: mode && {
        results: mode,
        shown: new Set(["displacement"]),
        scales: automaticScales(model, mode),
      },
      showNames: false,
      baseSize: DEFAULT_VIEW_SETTINGS.baseSize,
      label: texts.drawing,
    },
  })
}

const args = process.argv.slice(2)
if (args.length === 0) {
  console.log(USAGE)
  process.exitCode = 1
} else {
  try {
    run(args)
  } catch (error) {
    const { message } = error as Error
    console.error(
      error instanceof FileFormatError
        ? `Error: The model file is not valid:\n${message}`
        : `Error: ${message}`
    )
    process.exitCode = 1
  }
}
