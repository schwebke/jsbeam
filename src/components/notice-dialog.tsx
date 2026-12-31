import type { Notice } from "@/app/state"
import { useLanguage } from "@/components/language-provider"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { Message } from "@/core/messages"
import type { Texts } from "@/i18n/texts"

/** Tells the user about problems with files, storage and calculations. */
export function NoticeDialog({
  notice,
  onClose,
}: {
  notice: Notice
  onClose: () => void
}) {
  const { texts } = useLanguage()
  const { title, description, details } = describe(notice, texts)
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {details.length > 0 && (
          <ul className="max-h-60 list-disc overflow-y-auto pl-4 text-xs/relaxed wrap-anywhere">
            {details.map((message, i) => (
              <li key={i}>{texts.message(message)}</li>
            ))}
          </ul>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel variant="default">{texts.ok}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function describe(
  notice: Notice,
  texts: Texts
): { title: string; description: string; details: readonly Message[] } {
  switch (notice.type) {
    case "warnings":
      return { ...texts.warnings, details: notice.warnings }
    case "file-problem": {
      const { fileName, problem } = notice
      return {
        title: texts.fileProblem.title(fileName),
        description: texts.fileProblem.description(problem),
        details: problem.code === "invalid-model" ? problem.details : [],
      }
    }
    case "storage-full":
      return { ...texts.storageFull, details: [] }
    case "calculation-failed": {
      const { title, description, unknown } = texts.calculationFailed
      return notice.detail === null
        ? { title, description: unknown, details: [] }
        : { title, description, details: [notice.detail] }
    }
    case "work-damaged":
      return { ...texts.workDamaged, details: [] }
  }
}
