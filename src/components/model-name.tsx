import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

/** Opens the Stored Models. Shows nothing for a new model. */
export function ModelName({
  name,
  isUnsaved,
  onClick,
}: {
  name: string | null
  isUnsaved: boolean
  onClick: () => void
}) {
  const { texts } = useLanguage()
  if (name === null && !isUnsaved) {
    return null
  }
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="xs"
            className="min-w-0 shrink font-normal text-muted-foreground"
            onClick={onClick}
          >
            <span className="truncate">
              {name ?? texts.untitled}
              {isUnsaved && ` (${texts.unsavedChanges})`}
            </span>
          </Button>
        }
      />
      <TooltipContent side="bottom">{texts.toolbar.open}</TooltipContent>
    </Tooltip>
  )
}
