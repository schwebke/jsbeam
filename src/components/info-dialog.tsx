import type { InfoSection } from "@/app/info"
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

/** The results of a single object. */
export function InfoDialog({
  title,
  description,
  sections,
  onClose,
}: {
  title: string
  description?: string
  /** Null if there are no results. */
  sections: readonly InfoSection[] | null
  onClose: () => void
}) {
  const { texts, formatSignificant } = useLanguage()
  const { info } = texts
  const names: Readonly<Record<string, string>> = info.names
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {sections === null ? (
          <p className="text-xs/relaxed">{info.noResults}</p>
        ) : (
          <table className="w-full text-xs/relaxed">
            {sections.map(({ id, rows }) => (
              <tbody key={id}>
                <tr>
                  <th colSpan={4} scope="rowgroup" className="pt-2 text-left">
                    {info.sections[id]}
                  </th>
                </tr>
                {rows.map(({ name, value, at }) => (
                  <tr key={name}>
                    <th scope="row" className="w-28 text-left font-normal">
                      {names[name] ?? name}
                    </th>
                    <td className="text-right tabular-nums">
                      {formatSignificant(value)}
                    </td>
                    {at === undefined ? (
                      <td colSpan={2} />
                    ) : (
                      <>
                        <td className="px-2 text-muted-foreground">
                          {info.at}
                        </td>
                        <td className="text-right tabular-nums">
                          {formatSignificant(at)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        )}
        <DialogFooter>
          <DialogClose render={<Button />}>{texts.ok}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
