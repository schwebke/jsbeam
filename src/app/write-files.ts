import { strToU8, zipSync } from "fflate"

const DEFAULT_FILE_NAME = "model"

/** A file's name without extension, for a model that may have none. */
export function fileNameOf(modelName: string | null): string {
  const name = (modelName ?? "")
    // Not allowed on Windows
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .replace(/^[. ]+|[. ]+$/g, "")
  return name === "" ? DEFAULT_FILE_NAME : name
}

export async function compress(text: string): Promise<Blob> {
  const stream = new Blob([text])
    .stream()
    .pipeThrough(new CompressionStream("gzip"))
  return new Response(stream).blob()
}

/** A `.zip` with a `.json` file for each model. */
export function zipModels(
  models: readonly { readonly name: string; readonly text: string }[]
): Blob {
  const files: Record<string, Uint8Array> = {}
  // Different names can lead to the same file, also if only the case differs
  const used = new Set<string>()
  for (const { name, text } of models) {
    const base = fileNameOf(name)
    let fileName = base
    for (let i = 2; used.has(fileName.toLowerCase()); i++) {
      fileName = `${base} (${i})`
    }
    used.add(fileName.toLowerCase())
    files[`${fileName}.json`] = strToU8(text)
  }
  return new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], {
    type: "application/zip",
  })
}

export function download(content: Blob, fileName: string): void {
  const url = URL.createObjectURL(content)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  // Some browsers start reading only after the click has been handled
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
