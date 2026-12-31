import type { Expected, Message, Movement } from "../core/messages.ts"

/** The German counterpart of `formatMessage`. */
export function formatMessageDe(m: Message): string {
  switch (m.code) {
    case "invalid-json":
      return `Keine gültige JSON-Datei: ${m.detail}`
    case "missing-field":
      return `${m.path} fehlt`
    case "unknown-field":
      return `${m.path} ist kein bekanntes Feld`
    case "invalid-value": {
      // The core's name for the file as a whole
      const path = m.path === "File" ? "Die Datei" : m.path
      return `${path} muss ${formatExpected(m.expected)} sein`
    }
    case "empty-id":
      return `${m.item === "node" ? "Ein Knoten" : "Ein Element"} hat keine ID`
    case "duplicate-id":
      return `${m.item === "node" ? "Knoten-ID" : "Element-ID"} mehrfach vorhanden: ${m.id}`
    case "unknown-node":
      return `Element ${m.elementId} verweist auf einen Knoten, den es nicht gibt: ${m.nodeId}`
    case "no-nodes":
      return "Das Modell enthält keine Knoten"
    case "no-elements":
      return "Das Modell enthält keine Elemente"
    case "same-node-twice":
      return `Element ${m.elementId} verweist zweimal auf denselben Knoten`
    case "non-positive-stiffness": {
      const type = m.elementType === "truss" ? "Stab" : "Balken"
      const value = String(m.value).replace(".", ",")
      return `${type} ${m.elementId}: ${m.field} ist nicht positiv: ${value}`
    }
    case "unconnected-node":
      return `Knoten ${m.nodeId} ist mit keinem Element verbunden`
    case "coincident-nodes":
      return `Die Knoten ${m.nodeIds[0]} und ${m.nodeIds[1]} haben dieselben Koordinaten`
    case "no-dofs":
      return "Es gibt nichts zu berechnen: kein Knoten kann sich bewegen"
    case "element-without-length":
      return `${m.element} hat keine Länge: seine Knoten liegen an derselben Stelle`
    case "element-kinematic":
      return `${m.element} ist kinematisch: mit seinen Gelenken kann es sich ohne seine Knoten bewegen`
    case "kinematic":
      return (
        "Das System ist kinematisch: " +
        (m.movements.length === 0
          ? "es kann sich bewegen, ohne sich zu verformen"
          : m.movements.map(formatMovement).join(", "))
      )
    case "no-mass":
      return "Die modale Analyse braucht Massen auf Elementen, die sich bewegen können"
    case "not-solvable":
      return "Die Berechnung ist fehlgeschlagen, vermutlich weil sehr große und sehr kleine Steifigkeiten zusammentreffen"
  }
}

function formatMovement({ node, direction }: Movement): string {
  return direction === "r"
    ? `${node} kann sich frei drehen`
    : `${node} kann sich in ${direction}-Richtung frei verschieben`
}

function formatExpected(expected: Expected): string {
  if (typeof expected === "object") {
    return expected.oneOf.map((value) => `"${value}"`).join(" oder ")
  }
  switch (expected) {
    case "object":
      return "ein Objekt"
    case "array":
      return "eine Liste"
    case "string":
      return "ein Text"
    case "number":
      return "eine Zahl"
    case "non-negative number":
      return "eine nicht negative Zahl"
    case "boolean":
      return "true oder false"
    case "two node ids":
      return "eine Liste mit zwei Knoten-IDs"
  }
}
