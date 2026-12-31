import {
  FileFormatError,
  readModel,
  type ReadResult,
} from "../core/file-format.ts"
import type { Message } from "../core/messages.ts"

/** Why a file cannot be opened. */
export type FileProblem =
  /** JBeam's older format, which only Java can read. */
  | { readonly code: "java-format" }
  | { readonly code: "unknown-format" }
  | { readonly code: "not-readable" }
  | { readonly code: "not-decompressible" }
  | { readonly code: "invalid-model"; readonly details: readonly Message[] }

export class ModelFileError extends Error {
  readonly problem: FileProblem

  constructor(problem: FileProblem) {
    super(problem.code)
    this.name = "ModelFileError"
    this.problem = problem
  }
}

export interface ModelFile extends ReadResult {
  /** The file's name without its extension. */
  readonly name: string
}

/** Reads `.json` and `.json.gz`. Throws a `ModelFileError` if that fails. */
export async function readModelFile(file: File): Promise<ModelFile> {
  if (/\.jbm$/i.test(file.name)) {
    throw new ModelFileError({ code: "java-format" })
  }
  const extension = /\.json(\.gz)?$/i.exec(file.name)
  if (!extension) {
    throw new ModelFileError({ code: "unknown-format" })
  }
  const isCompressed = extension[1] !== undefined

  let content: Blob
  try {
    content = new Blob([await file.arrayBuffer()])
  } catch {
    throw new ModelFileError({ code: "not-readable" })
  }
  const text = isCompressed ? await decompress(content) : await content.text()

  return readModelText(text, file.name.slice(0, extension.index))
}

/** Reads the content of a file. Throws a `ModelFileError` if that fails. */
export function readModelText(text: string, name: string): ModelFile {
  try {
    return { ...readModel(text), name }
  } catch (error) {
    if (error instanceof FileFormatError) {
      throw new ModelFileError({
        code: "invalid-model",
        details: error.details,
      })
    }
    throw error
  }
}

async function decompress(content: Blob): Promise<string> {
  try {
    const stream = content.stream().pipeThrough(new DecompressionStream("gzip"))
    return await new Response(stream).text()
  } catch {
    throw new ModelFileError({ code: "not-decompressible" })
  }
}
