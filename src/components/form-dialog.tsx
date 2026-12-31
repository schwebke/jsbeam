import * as React from "react"

import {
  findProblem,
  initialText,
  isZeroStiffness,
  readChanges,
  type Changes,
  type Entries,
  type Field,
} from "@/app/form"
import type { PropertyId } from "@/app/properties"
import type { SettingId } from "@/app/settings"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type FormField = Field<PropertyId | SettingId>
type Entry = string | boolean | undefined

/** Edits values, and reports only those that the user has changed. */
export function FormDialog({
  title,
  description,
  fields,
  adjustEntries,
  onSubmit,
  onCancel,
}: {
  title: string
  description?: string
  fields: readonly FormField[]
  /** Lets an entry have an effect on other fields. */
  adjustEntries?: (entries: Entries, changedId: string) => Entries
  onSubmit: (changes: Changes) => void
  onCancel: () => void
}) {
  const { texts, language } = useLanguage()
  const [entries, setEntries] = React.useState<Entries>({})
  // Not while the user is still typing for the first time
  const [showProblems, setShowProblems] = React.useState(false)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const changes = readChanges(fields, entries, language)
    if (changes === null) {
      setShowProblems(true)
    } else {
      onSubmit(changes)
    }
  }
  const fieldProps = (field: FormField) => ({
    entry: entries[field.id],
    onChange: (entry: string | boolean) =>
      setEntries((previous) => {
        const next = { ...previous, [field.id]: entry }
        return adjustEntries ? adjustEntries(next, field.id) : next
      }),
  })
  const switches = fields.filter((field) => field.type === "switch")
  const inputs = fields.filter((field) => field.type !== "switch")

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md"
      >
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && (
              <DialogDescription className="wrap-anywhere">
                {description}
              </DialogDescription>
            )}
          </DialogHeader>
          {switches.length > 0 && (
            <div
              className={cn(
                "grid gap-3",
                // Two columns for the hinges, one for each end
                switches.length >= 3 && "grid-flow-col grid-rows-3"
              )}
            >
              {switches.map((field) => (
                <SwitchField
                  key={field.id}
                  field={field}
                  {...fieldProps(field)}
                />
              ))}
            </div>
          )}
          <div className="grid gap-2">
            {inputs.map((field) => (
              <InputField
                key={field.id}
                field={field}
                showProblem={showProblems}
                {...fieldProps(field)}
              />
            ))}
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {texts.cancel}
            </DialogClose>
            <Button type="submit">{texts.ok}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function SwitchField({
  field,
  entry,
  onChange,
}: {
  field: Extract<FormField, { type: "switch" }>
  entry: Entry
  onChange: (entry: boolean) => void
}) {
  const { texts } = useLanguage()
  const isVarious = field.value === null && entry === undefined
  return (
    <Label className="leading-normal">
      <Checkbox
        checked={typeof entry === "boolean" ? entry : field.value === true}
        indeterminate={isVarious}
        onCheckedChange={(checked) => onChange(checked)}
      />
      <span>
        {texts.fields[field.id]}
        {isVarious && (
          <span className="text-muted-foreground"> ({texts.various})</span>
        )}
      </span>
    </Label>
  )
}

function InputField({
  field,
  entry,
  showProblem,
  onChange,
}: {
  field: Exclude<FormField, { type: "switch" }>
  entry: Entry
  showProblem: boolean
  onChange: (entry: string) => void
}) {
  const { texts, language } = useLanguage()
  const id = React.useId()
  const problem = showProblem ? findProblem(field, entry, language) : null
  const initial =
    field.type === "text" ? field.value : initialText(field.value, language)
  const message =
    problem !== null
      ? texts.fieldProblem(problem)
      : isZeroStiffness(field, entry)
        ? texts.zeroStiffness
        : null
  return (
    <div className="grid grid-cols-[2fr_3fr] items-center gap-x-3 gap-y-1">
      <Label htmlFor={id} className="leading-normal">
        {texts.fields[field.id]}
      </Label>
      <Input
        id={id}
        value={typeof entry === "string" ? entry : initial}
        placeholder={field.value === null ? texts.various : undefined}
        inputMode={field.type === "number" ? "decimal" : undefined}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={problem !== null}
        aria-describedby={message === null ? undefined : `${id}-message`}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onChange(event.target.value)}
      />
      {message !== null && (
        <p
          id={`${id}-message`}
          role={problem === null ? undefined : "alert"}
          className={
            problem === null
              ? "col-start-2 text-xs text-muted-foreground"
              : "col-start-2 text-xs text-destructive"
          }
        >
          {message}
        </p>
      )}
    </div>
  )
}
