import { formatMessage } from "../core/messages.ts"
import type { Texts } from "./texts.ts"

// Labels are the ones from JBeam's language file, as far as it has them
export const en: Texts = {
  menus: {
    file: "File",
    edit: "Edit",
    preferences: "Preferences",
    node: "Node",
    element: "Element",
    results: "Results",
    help: "?",
  },
  menuItems: {
    new: "new",
    open: "open",
    upload: "upload",
    save: "save",
    "save-as": "save as",
    "download-json": "download",
    "download-json-gz": "download compressed",
    undo: "undo",
    redo: "redo",
    select: "select",
    info: "show information",
    "select-window": "select window",
    properties: "properties",
    move: "move",
    delete: "delete",
    "sectional-values": "sectional values",
    "snap-and-grid": "snap and grid",
    view: "view",
    "zoom-in": "zoom in",
    "zoom-out": "zoom out",
    pan: "pan",
    "zoom-window": "zoom window",
    "show-all": "show all",
    "node-free": "free",
    "node-x": "x constrained",
    "node-z": "z constrained",
    "node-xz": "xz constrained",
    "node-r": "r constrained",
    "node-rx": "rx constrained",
    "node-rz": "rz constrained",
    "node-rxz": "rxz constrained",
    truss: "truss",
    ebbeam: "EB beam",
    ebsbeam: "EBS beam",
    "calculate-static": "calculate static",
    "calculate-modal": "modal analysis",
    "show-displacement": "show displacement",
    "show-moment": "show moment",
    "show-normal-force": "show normal force",
    "show-shear-force": "show shear force",
    "next-mode": "show next mode",
    "previous-mode": "show previous mode",
    "animate-mode": "animate mode",
    "write-text": "write to ASCII-file",
    "write-html": "write to HTML-file",
    manual: "manual",
    about: "about",
  },
  toolbar: {
    label: "Toolbar",
    new: "new model",
    open: "open stored model",
    upload: "upload model file",
    save: "save current model",
    "download-json": "download model file",
    undo: "undo",
    redo: "redo",
    select: "select mode",
    "select-window": "select window",
    properties: "change properties of selected objects",
    move: "move selected objects",
    delete: "delete selected objects",
    info: "show information",
    "zoom-in": "zoom in",
    "zoom-out": "zoom out",
    pan: "pan",
    "zoom-window": "zoom window",
    "show-all": "show all",
    "node-free": "add free node",
    "node-r": "add r constrained node",
    truss: "add truss element",
    ebbeam: "add EB beam element",
    ebsbeam: "add EBS beam element",
  },
  language: "language",
  theme: "theme",
  themes: { light: "light", dark: "dark", system: "as in system" },
  drawing: "Drawing of the structure",
  tool: (tool) => {
    switch (tool.type) {
      case "select":
        return "select"
      case "pan":
        return tool.from ? "pan: second point" : "pan: first point"
      case "zoom-window":
        return tool.from
          ? "zoom window: second point"
          : "zoom window: first point"
    }
  },
  status: (status) => {
    switch (status.code) {
      case "ready":
        return "ready"
      case "reading":
        return "reading..."
      case "read":
        switch (status.warnings) {
          case 0:
            return "read OK"
          case 1:
            return "read OK (1 warning)"
          default:
            return `read OK (${status.warnings} warnings)`
        }
      case "read-error":
        return "read error"
    }
  },
  ok: "OK",
  warnings: {
    title: "Model Warnings",
    description:
      "The model has been loaded with warnings. You can continue working with it.",
  },
  fileProblem: {
    title: (fileName) => `Cannot open "${fileName}"`,
    description: (problem) => {
      switch (problem.code) {
        case "java-format":
          return "This is a file in JBeam's older format, which only JBeam can read. To convert it, open it in JBeam 4.1 or later and save it as a JSON file."
        case "unknown-format":
          return "JSBeam opens model files that end in .json or .json.gz."
        case "not-readable":
          return "The file cannot be read. Check if it still exists and if you have permission to read it."
        case "not-decompressible":
          return "The file cannot be decompressed. It is damaged or not a gzip file."
        case "invalid-model":
          return "The file is not a valid model file:"
      }
    },
  },
  about: {
    title: "about JSBeam",
    version: (version) => `Version ${version}`,
    description:
      "Structural analysis of plane frames and trusses, the web version of JBeam.",
    license:
      "Free software under the GNU General Public License, version 3 or later, without any warranty.",
    source: "Source code",
  },
  message: formatMessage,
}
