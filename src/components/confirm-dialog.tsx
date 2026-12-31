import { useLanguage } from "@/components/language-provider"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

/** Asks before something is lost. */
export function ConfirmDialog({
  title,
  description,
  confirm,
  onConfirm,
  onCancel,
}: {
  title: string
  description: string
  confirm: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const { texts } = useLanguage()
  return (
    <AlertDialog open onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{texts.cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Another tab has changed the Current Work. There is no way around a choice. */
export function OutdatedDialog({
  onLoad,
  onKeep,
}: {
  onLoad: () => void
  onKeep: () => void
}) {
  const { outdated } = useLanguage().texts
  return (
    <AlertDialog open>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{outdated.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {outdated.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onKeep}>
            {outdated.keep}
          </Button>
          <Button onClick={onLoad}>{outdated.load}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
