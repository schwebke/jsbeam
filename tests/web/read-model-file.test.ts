import { gzipSync } from "node:zlib"
import { describe, expect, it } from "vitest"
import {
  ModelFileError,
  readModelFile,
  type FileProblem,
} from "../../src/app/read-model-file.ts"
import { readReference, referenceModel } from "../core/helpers.ts"

const TEXT = readReference("models/truss.json")

async function problemOf(file: File): Promise<FileProblem> {
  const error: unknown = await readModelFile(file).catch((e: unknown) => e)
  if (error instanceof ModelFileError) {
    return error.problem
  }
  throw new Error("Expected a ModelFileError")
}

describe("readModelFile", () => {
  it("reads .json", async () => {
    const { model, name } = await readModelFile(
      new File([TEXT], "my.truss.json")
    )
    expect(model).toEqual(referenceModel("truss"))
    expect(name).toBe("my.truss")
  })

  it("reads .json.gz", async () => {
    const { model, name } = await readModelFile(
      new File([new Uint8Array(gzipSync(TEXT))], "Truss.JSON.GZ")
    )
    expect(model).toEqual(referenceModel("truss"))
    expect(name).toBe("Truss")
  })

  it("recognizes JBeam's older format", async () => {
    expect(await problemOf(new File(["x"], "frame.jbm"))).toEqual({
      code: "java-format",
    })
  })

  it("rejects other files", async () => {
    expect(await problemOf(new File([TEXT], "truss.txt"))).toEqual({
      code: "unknown-format",
    })
  })

  it("reports damaged compressed files", async () => {
    const damaged = new Uint8Array(gzipSync(TEXT).subarray(0, 100))
    for (const content of [TEXT, damaged]) {
      expect(await problemOf(new File([content], "truss.json.gz"))).toEqual({
        code: "not-decompressible",
      })
    }
  })

  it("reports what is wrong with a model", async () => {
    expect(await problemOf(new File(["[]"], "a.json"))).toMatchObject({
      code: "invalid-model",
      details: [{ code: "invalid-value" }],
    })
  })
})
