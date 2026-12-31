import { formatMessageDe } from "./messages-de.ts"
import type { Texts } from "./texts.ts"

// Labels are the ones from JBeam's language file, as far as it has them
export const de: Texts = {
  menus: {
    file: "Datei",
    edit: "Bearbeiten",
    preferences: "Optionen",
    node: "Knoten",
    element: "Element",
    results: "Ergebnis",
    help: "?",
  },
  menuItems: {
    new: "Neu",
    open: "Öffnen",
    upload: "Hochladen",
    save: "Speichern",
    "save-as": "Speichern unter",
    "download-json": "Herunterladen",
    "download-json-gz": "Komprimiert herunterladen",
    undo: "Rückgängig",
    redo: "Wiederholen",
    select: "Selektieren",
    info: "Informationen",
    "select-window": "Selektieren im Fenster",
    properties: "Eigenschaften",
    move: "Verschieben",
    delete: "Löschen",
    "sectional-values": "Querschnittswerte",
    "snap-and-grid": "Fang- und Zeichenraster",
    view: "Anzeige",
    "zoom-in": "Größer",
    "zoom-out": "Kleiner",
    pan: "Schieben",
    "zoom-window": "Zoom Fenster",
    "show-all": "Zoom Alles",
    "node-free": "Frei",
    "node-x": "x festhalten",
    "node-z": "z festhalten",
    "node-xz": "xz festhalten",
    "node-r": "r festhalten",
    "node-rx": "rx festhalten",
    "node-rz": "rz festhalten",
    "node-rxz": "rxz festhalten",
    truss: "Stab",
    ebbeam: "EB Balken",
    ebsbeam: "EBS Balken",
    "calculate-static": "Statische Berechnung",
    "calculate-modal": "Modale Analyse",
    "show-displacement": "Verschiebung anzeigen",
    "show-moment": "Moment anzeigen",
    "show-normal-force": "Normalkraft anzeigen",
    "show-shear-force": "Querkraft anzeigen",
    "next-mode": "nächste Eigenform",
    "previous-mode": "vorige Eigenform",
    "animate-mode": "Eigenform animieren",
    "write-text": "ASCII-file ausgeben",
    "write-html": "HTML-file ausgeben",
    manual: "Handbuch",
    about: "Über",
  },
  toolbar: {
    label: "Werkzeugleiste",
    new: "neues Modell",
    open: "gespeichertes Modell öffnen",
    upload: "Modelldatei hochladen",
    save: "Speichern",
    "download-json": "Modelldatei herunterladen",
    undo: "Rückgängig",
    redo: "Wiederholen",
    select: "Selektieren",
    "select-window": "Selektieren im Fenster",
    properties: "Eigenschaften",
    move: "Verschieben",
    delete: "Löschen",
    info: "Informationen",
    "zoom-in": "Größer",
    "zoom-out": "Kleiner",
    pan: "Schieben",
    "zoom-window": "Zoom Fenster",
    "show-all": "Zoom Alles",
    "node-free": "freier Knoten",
    "node-r": "R gehaltener Knoten",
    truss: "Stab",
    ebbeam: "EB Balken",
    ebsbeam: "EBS Balken",
  },
  language: "Sprache",
  theme: "Farbschema",
  themes: { light: "Hell", dark: "Dunkel", system: "Wie im System" },
  drawing: "Zeichnung des Tragwerks",
  tool: (tool) => {
    switch (tool.type) {
      case "select":
        return "Selektieren"
      case "pan":
        return tool.from ? "Schieben: zweiter Punkt" : "Schieben: erster Punkt"
      case "zoom-window":
        return tool.from
          ? "Zoom Fenster: zweiter Punkt"
          : "Zoom Fenster: erster Punkt"
    }
  },
  status: (status) => {
    switch (status.code) {
      case "ready":
        return "bereit"
      case "reading":
        return "lese..."
      case "read":
        switch (status.warnings) {
          case 0:
            return "Lesen OK"
          case 1:
            return "Lesen OK (1 Warnung)"
          default:
            return `Lesen OK (${status.warnings} Warnungen)`
        }
      case "read-error":
        return "Lesefehler"
    }
  },
  ok: "OK",
  warnings: {
    title: "Warnungen zum Modell",
    description:
      "Das Modell wurde mit Warnungen geladen. Sie können damit weiterarbeiten.",
  },
  fileProblem: {
    title: (fileName) => `„${fileName}“ kann nicht geöffnet werden`,
    description: (problem) => {
      switch (problem.code) {
        case "java-format":
          return "Diese Datei hat das ältere Format von JBeam, das nur JBeam lesen kann. Zum Umwandeln öffnen Sie sie in JBeam ab Version 4.1 und speichern sie als JSON-Datei."
        case "unknown-format":
          return "JSBeam öffnet Modelldateien, die auf .json oder .json.gz enden."
        case "not-readable":
          return "Die Datei kann nicht gelesen werden. Prüfen Sie, ob sie noch vorhanden ist und ob Sie sie lesen dürfen."
        case "not-decompressible":
          return "Die Datei kann nicht entpackt werden. Sie ist beschädigt oder keine gzip-Datei."
        case "invalid-model":
          return "Die Datei ist keine gültige Modelldatei:"
      }
    },
  },
  about: {
    title: "Über JSBeam",
    version: (version) => `Version ${version}`,
    description:
      "Berechnung ebener Stabwerke und Fachwerke, die Webversion von JBeam.",
    license:
      "Freie Software unter der GNU General Public License, Version 3 oder später, ohne jede Gewährleistung.",
    source: "Quelltext",
  },
  message: formatMessageDe,
}
