import { PencilIcon, Trash2Icon } from "lucide-react"
import * as React from "react"

import type { StoredModelInfo, StoredModels } from "@/app/storage"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

/** Lists the Stored Models. Renames and deletes them on the spot. */
export function OpenDialog({
  storedModels,
  onOpen,
  onRenamed,
  onDeleted,
  onStorageFull,
  onDownloadAll,
  onSaveAs,
  onClose,
}: {
  storedModels: StoredModels
  onOpen: (name: string) => void
  onRenamed: (name: string, newName: string) => void
  onDeleted: (name: string) => void
  onStorageFull: () => void
  onDownloadAll: () => void
  /** Asks for a name to save the current model under. */
  onSaveAs: () => void
  onClose: () => void
}) {
  const { texts } = useLanguage()
  const [models, setModels] = React.useState(() => storedModels.list())
  const [active, setActive] = React.useState<{
    readonly name: string
    readonly action: "rename" | "delete"
  } | null>(null)

  const finish = () => {
    setActive(null)
    setModels(storedModels.list())
  }
  const rename = (name: string, newName: string) => {
    try {
      storedModels.rename(name, newName)
      onRenamed(name, newName)
    } catch {
      onStorageFull()
    }
    finish()
  }
  const remove = (name: string) => {
    storedModels.delete(name)
    onDeleted(name)
    finish()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{texts.open.title}</DialogTitle>
          <DialogDescription>{texts.open.description}</DialogDescription>
        </DialogHeader>
        {models.length === 0 ? (
          <p>{texts.open.empty}</p>
        ) : (
          <ul className="-mx-1 max-h-80 divide-y overflow-y-auto border-y px-1">
            {models.map((model) => {
              const { name } = model
              const action = active?.name === name ? active.action : null
              return (
                <li key={name} className="flex items-center gap-1 py-1">
                  {action === "rename" ? (
                    <RenameForm
                      name={name}
                      isInUse={(newName) => storedModels.has(newName)}
                      onRename={(newName) => rename(name, newName)}
                      onCancel={() => setActive(null)}
                    />
                  ) : action === "delete" ? (
                    <>
                      <span className="flex-1 px-2 wrap-anywhere">
                        {texts.open.confirmDelete(name)}
                      </span>
                      <Button variant="outline" onClick={() => setActive(null)}>
                        {texts.cancel}
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => remove(name)}
                      >
                        {texts.open.deleteNow}
                      </Button>
                    </>
                  ) : (
                    <ModelRow
                      model={model}
                      onOpen={() => onOpen(name)}
                      onRename={() => setActive({ name, action: "rename" })}
                      onDelete={() => setActive({ name, action: "delete" })}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
        <DialogFooter>
          <Button variant="outline" className="sm:mr-auto" onClick={onSaveAs}>
            {texts.open.saveAs}
          </Button>
          <Button
            variant="outline"
            disabled={models.length === 0}
            onClick={onDownloadAll}
          >
            {texts.open.downloadAll}
          </Button>
          <DialogClose render={<Button />}>{texts.open.close}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ModelRow({
  model: { name, savedAt },
  onOpen,
  onRename,
  onDelete,
}: {
  model: StoredModelInfo
  onOpen: () => void
  onRename: () => void
  onDelete: () => void
}) {
  const { texts, language } = useLanguage()
  const date = savedAt?.toLocaleString(language, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  return (
    <>
      <Button
        variant="ghost"
        className="min-w-0 flex-1 justify-between px-2"
        aria-label={texts.open.open(name)}
        onClick={onOpen}
      >
        <span className="truncate" title={name}>
          {name}
        </span>
        <span className="font-normal text-muted-foreground">{date}</span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={texts.open.rename(name)}
        title={texts.open.rename(name)}
        onClick={onRename}
      >
        <PencilIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={texts.open.delete(name)}
        title={texts.open.delete(name)}
        onClick={onDelete}
      >
        <Trash2Icon />
      </Button>
    </>
  )
}

function RenameForm({
  name,
  isInUse,
  onRename,
  onCancel,
}: {
  name: string
  isInUse: (name: string) => boolean
  onRename: (newName: string) => void
  onCancel: () => void
}) {
  const { texts } = useLanguage()
  const [newName, setNewName] = React.useState(name)
  const trimmed = newName.trim()
  const hasProblem = trimmed !== name && isInUse(trimmed)
  return (
    <form
      className="flex flex-1 flex-wrap items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault()
        if (trimmed === name) {
          onCancel()
        } else if (trimmed !== "" && !hasProblem) {
          onRename(trimmed)
        }
      }}
    >
      <Input
        autoFocus
        className="w-auto flex-1"
        value={newName}
        autoComplete="off"
        aria-label={texts.open.newName}
        aria-invalid={hasProblem}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setNewName(event.target.value)}
      />
      <Button type="button" variant="outline" onClick={onCancel}>
        {texts.cancel}
      </Button>
      <Button type="submit" disabled={trimmed === "" || hasProblem}>
        {texts.ok}
      </Button>
      {hasProblem && (
        <p role="alert" className="w-full text-xs text-destructive">
          {texts.open.nameInUse}
        </p>
      )}
    </form>
  )
}
