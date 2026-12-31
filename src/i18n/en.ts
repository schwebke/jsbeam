import { formatMessage } from "../core/messages.ts"
import type { Texts } from "./texts.ts"

const OBJECTS = {
  node: ["Node", "nodes"],
  truss: ["Truss", "trusses"],
  ebbeam: ["EB Beam", "EB beams"],
  ebsbeam: ["EBS Beam", "EBS beams"],
} as const

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`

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
    "show-names": "show names",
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
  shortcuts: { undo: "Ctrl+Z", redo: "Ctrl+Y", save: "Ctrl+S", delete: "Del" },
  language: "language",
  theme: "theme",
  themes: { light: "light", dark: "dark", system: "as in system" },
  drawing: "Drawing of the structure",
  tool: (tool) => {
    switch (tool.type) {
      case "select":
        return "select"
      case "info":
        return "info"
      case "node":
        return `add node: ${en.menuItems[tool.command]}`
      case "element": {
        const element = en.menuItems[tool.elementType]
        return tool.from === null
          ? `add ${element}: first node`
          : `add ${element}: second node`
      }
      case "select-window":
        return tool.from
          ? "select window: second point"
          : "select window: first point"
      case "move":
        return tool.from ? "move: second point" : "move: first point"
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
      case "saved":
        return "saved"
      case "save-error":
        return "not saved"
      case "added":
        return "OK"
      case "occupied":
        return "Error: location already occupied"
      case "node-chosen":
        return "node selected"
      case "no-node":
        return "Error: no node found"
      case "same-node":
        return "Error: node 1 and 2 are equal"
      case "nothing-selected":
        return "nothing selected"
      case "selection":
        return `${count(status.count, "object", "objects")} selected`
      case "deleted":
        return `${count(status.count, "object", "objects")} deleted`
      case "moved":
        return `${count(status.count, "node", "nodes")} moved`
      case "calculated":
        return "calculation complete"
      case "calculated-earlier-model":
        return "calculated, but model has changed"
      case "calculation-failed":
        return "calculation failed"
      case "calculation-cancelled":
        return "calculation cancelled"
      case "nothing-found":
        return "Info: nothing found"
      case "several-found":
        return "Info: more than one object found"
      case "written":
        return "write OK"
    }
  },
  calculating: "calculating...",
  cancelCalculation: "Cancel calculation",
  eigenmode: (index, frequency) => `Eigenmode ${index}, f = ${frequency}`,
  ok: "OK",
  cancel: "Cancel",
  untitled: "untitled",
  unsavedChanges: "unsaved changes",
  fields: {
    constraintX: "constrain X displacement",
    constraintZ: "constrain Z displacement",
    constraintR: "constrain rotation",
    x: "X",
    z: "Z",
    fx: "Force X",
    fz: "Force Z",
    m: "Moment",
    hingeNi: "Ni hinge",
    hingeVi: "Vi hinge",
    hingeMi: "Mi hinge",
    hingeNk: "Nk hinge",
    hingeVk: "Vk hinge",
    hingeMk: "Mk hinge",
    EA: "EA",
    EI: "EI",
    GAs: "GAs",
    mass: "Distributed Mass",
    vi: "vi",
    vk: "vk",
    ni: "ni",
    nk: "nk",
    label: "Label",
    grid: "Visible grid",
    snapGrid: "Snap grid",
    checkRadius: "Check radius",
    baseSize: "Base size",
    automaticScales: "automatic result scales",
    displacementScale: "displacement scale",
    momentScale: "moment scale",
    normalForceScale: "normal force scale",
    shearForceScale: "shear force scale",
    defaultEA: "Default EA",
    defaultEI: "Default EI",
    defaultGAs: "Default GAs",
    defaultMass: "Default m",
  },
  various: "various",
  fieldProblem: (problem) => {
    switch (problem) {
      case "not-a-number":
        return "Please enter a valid number, without thousands separators"
      case "negative-stiffness":
        return "A stiffness cannot be negative"
      case "negative":
        return "Cannot be negative"
      case "not-positive":
        return "Must be greater than zero"
    }
  },
  zeroStiffness: "Warning: without stiffness, the calculation may fail",
  settings: {
    "sectional-values": "Sectional values of new elements",
    "snap-and-grid": "Snap and grid",
    view: "View",
  },
  properties: {
    title: (type) => `Edit ${OBJECTS[type][0]}`,
    description: (type, n, first) => {
      const objects = `${n} ${OBJECTS[type][1]}`
      const onlyFirst = {
        node: "Label and coordinates apply",
        truss: "The label applies",
        ebbeam: "Label and hinges apply",
        ebsbeam: "Label and hinges apply",
      }[type]
      return `Fields you change apply to all ${objects}, the others stay as they are. ${onlyFirst} only to ${first}.`
    },
  },
  info: {
    title: (type, name) => `${OBJECTS[type][0]} ${name}`,
    noResults: "no results available",
    sections: {
      displacements: "Displacements",
      supportReactions: "Support Reactions",
      moments: "Moments",
      shearForces: "Shear Forces",
      normalForces: "Normal Forces",
    },
    names: { maxDeflection: "max. displace", minDeflection: "min. displace" },
    at: "at",
  },
  output: {
    title: "JSBeam Results",
    supportReactions: "Support Reactions",
    node: "Node",
    nodalDisplacements: "Nodal Displacements",
    stressResultants: "Stress Resultants",
    beam: "EB-beam",
    truss: "Truss",
  },
  downloadResults: "Download",
  calculationFailed: {
    title: "Calculation Error",
    description: "The model cannot be calculated:",
    unknown:
      "The calculation has stopped unexpectedly. The model may be too large.",
  },
  discard: {
    title: "Discard unsaved changes?",
    description:
      "The current model has changes that have been neither saved nor downloaded.",
    confirm: "Discard changes",
  },
  replace: {
    title: (name) => `Replace "${name}"?`,
    description: "There is already a stored model with this name.",
    confirm: "Replace",
  },
  saveAs: { title: "Save model as", name: "Name", save: "Save" },
  open: {
    title: "Stored models",
    description:
      "These models exist only in this browser. They are lost when its data for this website is deleted. Download the ones you want to keep.",
    empty: "There are no stored models yet.",
    open: (name) => `open "${name}"`,
    rename: (name) => `rename "${name}"`,
    newName: "New name",
    nameInUse: "There is already a stored model with this name",
    delete: (name) => `delete "${name}"`,
    confirmDelete: (name) => `Delete "${name}"? This cannot be undone.`,
    deleteNow: "Delete",
    saveAs: "Save current model as",
    downloadAll: "Download all",
    close: "Close",
  },
  storageFull: {
    title: "The browser's storage is full",
    description:
      "The model could not be stored, and changes are lost when you close or reload this page. Download the model, or delete stored models you no longer need.",
  },
  workDamaged: {
    title: "The last model could not be restored",
    description:
      "What the browser has kept of your current work cannot be read. Stored models are not affected.",
  },
  outdated: {
    title: "The model has been changed in another tab",
    description:
      "Only one version can be kept as the current work. Which one do you want to go on with? The other one is lost, unless it has been saved.",
    load: "Take over the other version",
    keep: "Keep this version",
  },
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
