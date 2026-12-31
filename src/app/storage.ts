// Keeps models in the browser's local storage: the Current Work and the Stored
// Models. Models are written in the same format as files.
import { readModel, writeModel } from "../core/file-format.ts"
import type { Model } from "../core/model.ts"
import { DEFAULT_VIEWPORT, type Viewport } from "../drawing/viewport.ts"
import { DEFAULT_VIEW_SETTINGS, type ViewSettings } from "./settings.ts"

const WORK_KEY = "current-work"
const VIEW_KEY = "current-view"
const STORED_MODEL_PREFIX = "stored-model:"

export interface CurrentWork {
  readonly model: Model
  /** Null as long as the model has none. */
  readonly modelName: string | null
  /** True if there is a Stored Model with this name that "save" updates. */
  readonly isStored: boolean
  readonly hasUnsavedChanges: boolean
}

/** Kept with the Current Work, but never written to files. */
export interface CurrentView {
  readonly viewport: Viewport
  readonly viewSettings: ViewSettings
}

type JsonObject = Readonly<Record<string, unknown>>

/**
 * Knows what it has read or written last. If something else is in the storage,
 * another tab has changed the Current Work, and it is not overwritten.
 */
export class CurrentWorkStorage {
  private readonly storage: Storage
  private lastSeen: string | null = null

  constructor(storage: Storage) {
    this.storage = storage
  }

  /** Null if there is none, `"damaged"` if it cannot be read. */
  load(): CurrentWork | "damaged" | null {
    this.acceptOther()
    if (this.lastSeen === null) {
      return null
    }
    try {
      const work = JSON.parse(this.lastSeen) as JsonObject
      return {
        model: readModel(String(work.model)).model,
        modelName: typeof work.modelName === "string" ? work.modelName : null,
        isStored: work.isStored === true,
        hasUnsavedChanges: work.hasUnsavedChanges !== false,
      }
    } catch {
      return "damaged"
    }
  }

  save(work: CurrentWork): "ok" | "changed-elsewhere" | "failed" {
    const { modelName, isStored, hasUnsavedChanges } = work
    const text = JSON.stringify({
      modelName,
      isStored,
      hasUnsavedChanges,
      model: writeModel(work.model),
    })
    if (this.isChangedElsewhere()) {
      return "changed-elsewhere"
    }
    if (text !== this.lastSeen) {
      try {
        this.storage.setItem(WORK_KEY, text)
      } catch {
        return "failed"
      }
      this.lastSeen = text
    }
    return "ok"
  }

  isChangedElsewhere(): boolean {
    const current = this.storage.getItem(WORK_KEY)
    return current !== null && current !== this.lastSeen
  }

  /** Allows to overwrite what another tab has written. */
  acceptOther(): void {
    this.lastSeen = this.storage.getItem(WORK_KEY)
  }

  /** Uses the default for everything that is missing or makes no sense. */
  loadView(): CurrentView {
    let view: JsonObject = {}
    try {
      view = objectOf(JSON.parse(this.storage.getItem(VIEW_KEY) ?? "{}"))
    } catch {
      // Not worth telling the user
    }
    const viewport = valuesOf(view.viewport, DEFAULT_VIEWPORT)
    const viewSettings = valuesOf(view.viewSettings, DEFAULT_VIEW_SETTINGS)
    return {
      viewport: viewport.scale > 0 ? viewport : DEFAULT_VIEWPORT,
      viewSettings:
        viewSettings.baseSize > 0 ? viewSettings : DEFAULT_VIEW_SETTINGS,
    }
  }

  saveView({ viewport, viewSettings }: CurrentView): void {
    try {
      this.storage.setItem(VIEW_KEY, JSON.stringify({ viewport, viewSettings }))
    } catch {
      // If the storage is full, saving the model reports it
    }
  }
}

function objectOf(value: unknown): JsonObject {
  return typeof value === "object" && value !== null
    ? (value as JsonObject)
    : {}
}

/** Takes over finite numbers and booleans, where the defaults have them, too. */
function valuesOf<T extends object>(value: unknown, defaults: T): T {
  const object = objectOf(value)
  const values = Object.entries(defaults)
    .map(([key, standard]) => [key, object[key], typeof standard] as const)
    .filter(
      ([, value, type]) =>
        typeof value === type && (type !== "number" || Number.isFinite(value))
    )
    .map(([key, value]) => [key, value] as const)
  return { ...defaults, ...Object.fromEntries(values) }
}

export interface StoredModelInfo {
  readonly name: string
  /** Null if unknown. */
  readonly savedAt: Date | null
}

/** Methods that write throw an error if the storage is full. */
export class StoredModels {
  private readonly storage: Storage

  constructor(storage: Storage) {
    this.storage = storage
  }

  /** Sorted by name. */
  list(): readonly StoredModelInfo[] {
    return Array.from({ length: this.storage.length }, (_, i) =>
      this.storage.key(i)
    )
      .filter((key) => key !== null && key.startsWith(STORED_MODEL_PREFIX))
      .map((key) => {
        const savedAt = new Date(String(this.read(key!).savedAt))
        return {
          name: key!.slice(STORED_MODEL_PREFIX.length),
          savedAt: Number.isNaN(savedAt.getTime()) ? null : savedAt,
        }
      })
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true })
      )
  }

  has(name: string): boolean {
    return this.storage.getItem(STORED_MODEL_PREFIX + name) !== null
  }

  /** The model as the text of a file. */
  load(name: string): string {
    return String(this.read(STORED_MODEL_PREFIX + name).model)
  }

  /** Replaces the model that has this name. */
  save(name: string, model: Model): void {
    this.storage.setItem(
      STORED_MODEL_PREFIX + name,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        model: writeModel(model),
      })
    )
  }

  /** The new name must not be in use. */
  rename(name: string, newName: string): void {
    const content = this.storage.getItem(STORED_MODEL_PREFIX + name)
    if (content === null || this.has(newName)) {
      return
    }
    // Deleted first, as a full storage may have no room for both
    this.storage.removeItem(STORED_MODEL_PREFIX + name)
    try {
      this.storage.setItem(STORED_MODEL_PREFIX + newName, content)
    } catch (error) {
      this.storage.setItem(STORED_MODEL_PREFIX + name, content)
      throw error
    }
  }

  delete(name: string): void {
    this.storage.removeItem(STORED_MODEL_PREFIX + name)
  }

  private read(key: string): JsonObject {
    try {
      return objectOf(JSON.parse(this.storage.getItem(key) ?? "{}"))
    } catch {
      return {}
    }
  }
}
