/**
 * Nodes and elements are identified by their position in the model, starting
 * with 1, whatever ids the model uses. The names are the ones JBeam writes to
 * files and results.
 */
export function nodeName(index: number): string {
  return `node-${index + 1}`
}

export function elementName(index: number): string {
  return `beam-${index + 1}`
}

export function hasLabel(item: { readonly label: string }): boolean {
  return item.label.trim() !== ""
}

/** The label, if there is one, and the name. */
export function displayName(label: string, name: string): string {
  return hasLabel({ label }) ? `'${label}' (${name})` : name
}
