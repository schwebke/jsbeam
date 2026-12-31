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
import { version } from "../../package.json"

const REPOSITORY = "https://github.com/schwebke/jsbeam"

export function AboutDialog({ onClose }: { onClose: () => void }) {
  const { texts } = useLanguage()
  const { about } = texts
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{about.title}</DialogTitle>
          <DialogDescription>{about.version(version)}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 text-xs/relaxed">
          <p>{about.description}</p>
          <p>Copyright (C) Kai Gerd Schwebke</p>
          <p>{about.license}</p>
          <p>
            {about.source}:{" "}
            <a
              href={REPOSITORY}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-3"
            >
              {REPOSITORY}
            </a>
          </p>
        </div>
        <DialogFooter>
          <DialogClose render={<Button />}>{texts.ok}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
