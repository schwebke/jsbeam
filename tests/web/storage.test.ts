import { gunzipSync, strFromU8, unzipSync } from "fflate"
import { describe, expect, it } from "vitest"
import { readModelText } from "../../src/app/read-model-file.ts"
import { DEFAULT_VIEW_SETTINGS } from "../../src/app/settings.ts"
import {
  CurrentWorkStorage,
  StoredModels,
  type CurrentWork,
} from "../../src/app/storage.ts"
import { compress, fileNameOf, zipModels } from "../../src/app/write-files.ts"
import { writeModel } from "../../src/core/file-format.ts"
import { DEFAULT_VIEWPORT } from "../../src/drawing/viewport.ts"
import { referenceModel } from "../core/helpers.ts"

/** Local storage for a limited number of characters. */
class FakeStorage implements Storage {
  private readonly items = new Map<string, string>()
  capacity = Infinity

  get length() {
    return this.items.size
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null
  }
  getItem(key: string) {
    return this.items.get(key) ?? null
  }
  setItem(key: string, value: string) {
    if (value.length > this.capacity) {
      throw new DOMException("full", "QuotaExceededError")
    }
    this.items.set(key, value)
  }
  removeItem(key: string) {
    this.items.delete(key)
  }
  clear() {
    this.items.clear()
  }
}

const model = referenceModel("mixed-frame-loaded")
const WORK: CurrentWork = {
  model,
  modelName: "frame",
  isStored: true,
  hasUnsavedChanges: true,
}

describe("current work", () => {
  it("survives a reload", () => {
    const storage = new FakeStorage()
    expect(new CurrentWorkStorage(storage).load()).toBeNull()
    expect(new CurrentWorkStorage(storage).save(WORK)).toBe("ok")
    const loaded = new CurrentWorkStorage(storage).load() as CurrentWork
    expect({ ...loaded, model: null }).toEqual({ ...WORK, model: null })
    expect(writeModel(loaded.model)).toBe(writeModel(model))
  })

  it("is not overwritten after a change in another tab", () => {
    const storage = new FakeStorage()
    const older = new CurrentWorkStorage(storage)
    older.save(WORK)
    const newer = new CurrentWorkStorage(storage)
    newer.load()
    expect(newer.save(WORK)).toBe("ok")
    expect(older.isChangedElsewhere()).toBe(false)

    newer.save({ ...WORK, modelName: "other" })
    expect(older.isChangedElsewhere()).toBe(true)
    expect(older.save({ ...WORK, modelName: "mine" })).toBe("changed-elsewhere")
    older.acceptOther()
    expect(older.save({ ...WORK, modelName: "mine" })).toBe("ok")
    expect(newer.isChangedElsewhere()).toBe(true)
  })

  it("reports a full storage and damaged content", () => {
    const storage = new FakeStorage()
    storage.capacity = 10
    expect(new CurrentWorkStorage(storage).save(WORK)).toBe("failed")
    storage.setItem("current-work", "{")
    expect(new CurrentWorkStorage(storage).load()).toBe("damaged")
  })

  it("keeps the view, and replaces what makes no sense", () => {
    const storage = new FakeStorage()
    const work = new CurrentWorkStorage(storage)
    const defaults = {
      viewport: DEFAULT_VIEWPORT,
      viewSettings: DEFAULT_VIEW_SETTINGS,
    }
    expect(work.loadView()).toEqual(defaults)
    const view = {
      viewport: { scale: 7, originX: 1, originY: 2 },
      viewSettings: {
        ...DEFAULT_VIEW_SETTINGS,
        defaultEA: 3,
        automaticScales: false,
        showNames: true,
      },
    }
    work.saveView(view)
    expect(work.loadView()).toEqual(view)
    storage.setItem(
      "current-view",
      '{"viewport":{"scale":-1},"viewSettings":3}'
    )
    expect(work.loadView()).toEqual(defaults)
  })
})

describe("stored models", () => {
  it("are saved, renamed and deleted", () => {
    const storage = new FakeStorage()
    storage.setItem("language", "de")
    const models = new StoredModels(storage)
    models.save("b 10", model)
    models.save("b 9", model)
    const names = () => models.list().map(({ name }) => name)
    expect(names()).toEqual(["b 9", "b 10"])
    expect(models.list()[0].savedAt).toBeInstanceOf(Date)
    expect(models.load("b 9")).toBe(writeModel(model))

    models.rename("b 9", "b 10")
    expect(names()).toEqual(["b 9", "b 10"])
    models.rename("b 9", "a")
    models.delete("b 10")
    expect(names()).toEqual(["a"])
    expect(readModelText(models.load("a"), "a").name).toBe("a")
  })
})

describe("files", () => {
  it("get a name that is allowed everywhere", () => {
    expect(fileNameOf("a/b: c?")).toBe("a_b_ c_")
    expect(fileNameOf(null)).toBe("model")
    expect(fileNameOf("..")).toBe("model")
  })

  it("can be compressed", async () => {
    const blob = await compress("täxt")
    const bytes = new Uint8Array(await blob.arrayBuffer())
    expect(strFromU8(gunzipSync(bytes))).toBe("täxt")
  })

  it("are put into one archive with different names", async () => {
    const blob = zipModels([
      { name: "a/b", text: "1" },
      { name: "A:b", text: "2" },
      { name: "Brücke", text: "3" },
    ])
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()))
    expect(
      Object.entries(files).map(([name, data]) => [name, strFromU8(data)])
    ).toEqual([
      ["a_b.json", "1"],
      ["A_b (2).json", "2"],
      ["Brücke.json", "3"],
    ])
  })
})
