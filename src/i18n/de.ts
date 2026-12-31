import { formatMessageDe } from "./messages-de.ts"
import type { Texts } from "./texts.ts"

const OBJECTS = {
  node: ["Knoten", "Knoten"],
  truss: ["Stab", "Stäbe"],
  ebbeam: ["EB Balken", "EB Balken"],
  ebsbeam: ["EBS Balken", "EBS Balken"],
} as const

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`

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
    "show-names": "Namen anzeigen",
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
    "write-text": "Ergebnisse als Text",
    "write-html": "Ergebnisse als HTML",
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
  shortcuts: { undo: "Strg+Z", redo: "Strg+Y", save: "Strg+S", delete: "Entf" },
  language: "Sprache",
  theme: "Farbschema",
  themes: { light: "Hell", dark: "Dunkel", system: "Wie im System" },
  drawing: "Zeichnung des Tragwerks",
  tool: (tool) => {
    switch (tool.type) {
      case "select":
        return "Selektieren"
      case "info":
        return "Informationen"
      case "node":
        return `Neuer Knoten: ${de.menuItems[tool.command]}`
      case "element": {
        const element = de.menuItems[tool.elementType]
        return tool.from === null
          ? `${element}: erster Knoten`
          : `${element}: zweiter Knoten`
      }
      case "select-window":
        return tool.from
          ? "Selektieren im Fenster: zweiter Punkt"
          : "Selektieren im Fenster: erster Punkt"
      case "move":
        return tool.from
          ? "Verschieben: zweiter Punkt"
          : "Verschieben: erster Punkt"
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
      case "saved":
        return "gespeichert"
      case "save-error":
        return "nicht gespeichert"
      case "added":
        return "OK"
      case "occupied":
        return "Fehler: Stelle bereits belegt"
      case "node-chosen":
        return "Knoten gewählt"
      case "no-node":
        return "Fehler: kein Knoten gefunden"
      case "same-node":
        return "Fehler: zweimal derselbe Knoten"
      case "nothing-selected":
        return "nichts selektiert"
      case "selection":
        return `${count(status.count, "Objekt", "Objekte")} selektiert`
      case "deleted":
        return `${count(status.count, "Objekt", "Objekte")} gelöscht`
      case "moved":
        return `${count(status.count, "Knoten", "Knoten")} verschoben`
      case "calculated":
        return "Berechnung fertig"
      case "calculated-earlier-model":
        return "Berechnet, aber Modell geändert"
      case "calculation-failed":
        return "Berechnung fehlgeschlagen"
      case "calculation-cancelled":
        return "Berechnung abgebrochen"
      case "nothing-found":
        return "Info: nichts gefunden"
      case "several-found":
        return "Info: mehr als ein Objekt gefunden"
      case "written":
        return "Schreiben OK"
    }
  },
  calculating: "berechne...",
  cancelCalculation: "Berechnung abbrechen",
  eigenmode: (index, frequency) => `Eigenform ${index}, f = ${frequency}`,
  ok: "OK",
  cancel: "Abbrechen",
  untitled: "unbenannt",
  unsavedChanges: "nicht gespeicherte Änderungen",
  fields: {
    constraintX: "Verschiebung X festhalten",
    constraintZ: "Verschiebung Z festhalten",
    constraintR: "Verdrehung festhalten",
    x: "X",
    z: "Z",
    fx: "Kraft X",
    fz: "Kraft Z",
    m: "Moment",
    hingeNi: "Ni Gelenk",
    hingeVi: "Vi Gelenk",
    hingeMi: "Mi Gelenk",
    hingeNk: "Nk Gelenk",
    hingeVk: "Vk Gelenk",
    hingeMk: "Mk Gelenk",
    EA: "EA",
    EI: "EI",
    GAs: "GAs",
    mass: "Massenbelegung",
    vi: "vi",
    vk: "vk",
    ni: "ni",
    nk: "nk",
    label: "Bezeichner",
    grid: "Anzeigenraster",
    snapGrid: "Fangraster",
    checkRadius: "Selektionsradius",
    baseSize: "Basisgröße",
    automaticScales: "Ergebnisse automatisch skalieren",
    displacementScale: "Skalierung Verschiebungsfigur",
    momentScale: "Skalierung Momentenverlauf",
    normalForceScale: "Skalierung Normalkraftverlauf",
    shearForceScale: "Skalierung Querkraftverlauf",
    defaultEA: "Vorgabewert EA",
    defaultEI: "Vorgabewert EI",
    defaultGAs: "Vorgabewert GAs",
    defaultMass: "Vorgabewert m",
  },
  various: "verschieden",
  fieldProblem: (problem) => {
    switch (problem) {
      case "not-a-number":
        return "Bitte eine gültige Zahl ohne Tausendertrennzeichen eingeben"
      case "negative-stiffness":
        return "Eine Steifigkeit kann nicht negativ sein"
      case "negative":
        return "Darf nicht negativ sein"
      case "not-positive":
        return "Muss größer als null sein"
    }
  },
  zeroStiffness: "Warnung: ohne Steifigkeit kann die Berechnung fehlschlagen",
  settings: {
    "sectional-values": "Querschnittswerte neuer Elemente",
    "snap-and-grid": "Fang- und Zeichenraster",
    view: "Anzeige",
  },
  properties: {
    title: (type) => `${OBJECTS[type][0]} bearbeiten`,
    description: (type, n, first) => {
      const objects = `${n} ${OBJECTS[type][1]}`
      const onlyFirst = {
        node: "Bezeichner und Koordinaten gelten",
        truss: "Der Bezeichner gilt",
        ebbeam: "Bezeichner und Gelenke gelten",
        ebsbeam: "Bezeichner und Gelenke gelten",
      }[type]
      return `Geänderte Felder gelten für alle ${objects}, die übrigen bleiben, wie sie sind. ${onlyFirst} nur für ${first}.`
    },
  },
  info: {
    title: (type, name) => `${OBJECTS[type][0]} ${name}`,
    noResults: "Keine Ergebnisse verfügbar",
    sections: {
      displacements: "Verschiebungen",
      supportReactions: "Auflagerkräfte",
      moments: "Momente",
      shearForces: "Querkräfte",
      normalForces: "Normalkräfte",
    },
    names: { maxDeflection: "max. Versch.", minDeflection: "min. Versch." },
    at: "bei",
  },
  output: {
    title: "JSBeam Ergebnisse",
    supportReactions: "Auflagerkräfte",
    node: "Knoten",
    nodalDisplacements: "Knotenverschiebungen",
    stressResultants: "Schnittgrößen",
    beam: "EB Balken",
    truss: "Stab",
  },
  downloadResults: "Herunterladen",
  calculationFailed: {
    title: "Berechnungsfehler",
    description: "Das Modell kann nicht berechnet werden:",
    unknown:
      "Die Berechnung wurde unerwartet beendet. Vielleicht ist das Modell zu groß.",
  },
  discard: {
    title: "Nicht gespeicherte Änderungen verwerfen?",
    description:
      "Das aktuelle Modell hat Änderungen, die weder gespeichert noch heruntergeladen wurden.",
    confirm: "Änderungen verwerfen",
  },
  replace: {
    title: (name) => `„${name}“ ersetzen?`,
    description: "Es gibt bereits ein gespeichertes Modell mit diesem Namen.",
    confirm: "Ersetzen",
  },
  saveAs: { title: "Modell speichern unter", name: "Name", save: "Speichern" },
  open: {
    title: "Gespeicherte Modelle",
    description:
      "Diese Modelle gibt es nur in diesem Browser. Sie gehen verloren, wenn dessen Daten für diese Website gelöscht werden. Laden Sie herunter, was Sie behalten möchten.",
    empty: "Es gibt noch keine gespeicherten Modelle.",
    open: (name) => `„${name}“ öffnen`,
    rename: (name) => `„${name}“ umbenennen`,
    newName: "Neuer Name",
    nameInUse: "Es gibt bereits ein gespeichertes Modell mit diesem Namen",
    delete: (name) => `„${name}“ löschen`,
    confirmDelete: (name) =>
      `„${name}“ löschen? Das kann nicht rückgängig gemacht werden.`,
    deleteNow: "Löschen",
    saveAs: "Aktuelles Modell speichern unter",
    downloadAll: "Alle herunterladen",
    close: "Schließen",
  },
  storageFull: {
    title: "Der Speicher des Browsers ist voll",
    description:
      "Das Modell konnte nicht gespeichert werden, und Änderungen gehen verloren, wenn Sie diese Seite schließen oder neu laden. Laden Sie das Modell herunter oder löschen Sie gespeicherte Modelle, die Sie nicht mehr brauchen.",
  },
  workDamaged: {
    title: "Das letzte Modell konnte nicht wiederhergestellt werden",
    description:
      "Was der Browser von Ihrer aktuellen Arbeit aufbewahrt hat, ist nicht lesbar. Gespeicherte Modelle sind nicht betroffen.",
  },
  outdated: {
    title: "Das Modell wurde in einem anderen Tab geändert",
    description:
      "Nur ein Stand kann als aktuelle Arbeit erhalten bleiben. Mit welchem möchten Sie weiterarbeiten? Der andere geht verloren, wenn er nicht gespeichert wurde.",
    load: "Anderen Stand übernehmen",
    keep: "Diesen Stand behalten",
  },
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
