import * as React from "react"

import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function SaveAsDialog({
  initialName,
  onSave,
  onCancel,
}: {
  initialName: string
  onSave: (name: string) => void
  onCancel: () => void
}) {
  const { texts } = useLanguage()
  const id = React.useId()
  const [name, setName] = React.useState(initialName)
  const trimmed = name.trim()
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent showCloseButton={false}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (trimmed !== "") {
              onSave(trimmed)
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{texts.saveAs.title}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor={id}>{texts.saveAs.name}</Label>
            <Input
              id={id}
              value={name}
              autoComplete="off"
              onFocus={(event) => event.target.select()}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {texts.cancel}
            </DialogClose>
            <Button type="submit" disabled={trimmed === ""}>
              {texts.saveAs.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
