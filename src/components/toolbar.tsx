import * as React from "react"

import { isEnabled, type Command } from "@/app/commands"
import type { Tool } from "@/app/state"
import { COMMAND_ICONS } from "@/components/icons"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { ToolbarCommand } from "@/i18n/texts"

const GROUPS: readonly (readonly ToolbarCommand[])[] = [
  ["new", "open", "save"],
  ["upload", "download-json"],
  ["undo", "redo"],
  ["select", "select-window", "properties", "move", "delete"],
  ["info"],
  ["zoom-in", "zoom-out", "pan", "zoom-window", "show-all"],
  ["node-free", "node-r"],
  ["truss", "ebbeam", "ebsbeam"],
]

/** The commands that choose a tool, whose button shows if it is active. */
const TOOLS: ReadonlySet<Command> = new Set<Command>([
  "select",
  "pan",
  "zoom-window",
] satisfies Tool["type"][])

export const Toolbar = React.memo(function Toolbar({
  activeTool,
  onCommand,
}: {
  activeTool: Tool["type"]
  onCommand: (command: Command) => void
}) {
  const { texts } = useLanguage()
  return (
    <div
      role="toolbar"
      aria-label={texts.toolbar.label}
      className="flex flex-wrap items-center gap-1 px-1"
    >
      {GROUPS.map((commands, i) => (
        <React.Fragment key={commands[0]}>
          {i > 0 && <Separator orientation="vertical" className="my-1" />}
          {commands.map((command) => (
            <CommandButton
              key={command}
              command={command}
              pressed={TOOLS.has(command) ? command === activeTool : undefined}
              onCommand={onCommand}
            />
          ))}
        </React.Fragment>
      ))}
    </div>
  )
})

function CommandButton({
  command,
  pressed,
  onCommand,
}: {
  command: ToolbarCommand
  pressed: boolean | undefined
  onCommand: (command: Command) => void
}) {
  const { texts } = useLanguage()
  const label = texts.toolbar[command]
  const Icon = COMMAND_ICONS[command]
  const button = (
    <Button
      variant={pressed ? "secondary" : "ghost"}
      size="icon"
      aria-label={label}
      aria-pressed={pressed}
      disabled={!isEnabled(command)}
      onClick={() => onCommand(command)}
    >
      <Icon />
    </Button>
  )
  return (
    <Tooltip>
      {/* Disabled buttons get no mouse events, so the tooltip needs a wrapper */}
      <TooltipTrigger
        render={isEnabled(command) ? button : <span>{button}</span>}
      />
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}
