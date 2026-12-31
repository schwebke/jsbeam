import * as React from "react"

import { isEnabled, type Availability, type Command } from "@/app/commands"
import { useLanguage } from "@/components/language-provider"
import { useTheme } from "@/components/theme-provider"
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from "@/components/ui/menubar"
import { isLanguage, LANGUAGE_NAMES } from "@/i18n/language"
import type { Menu } from "@/i18n/texts"

/** The commands of each menu, in groups divided by separators. */
const MENUS: readonly (readonly [Menu, readonly (readonly Command[])[]])[] = [
  [
    "file",
    [
      ["new", "open", "save", "save-as"],
      ["upload", "download-json", "download-json-gz"],
    ],
  ],
  [
    "edit",
    [
      ["undo", "redo"],
      ["select", "info", "select-window", "properties", "move", "delete"],
    ],
  ],
  [
    "preferences",
    [
      ["sectional-values", "snap-and-grid", "view"],
      ["zoom-in", "zoom-out", "pan", "zoom-window", "show-all"],
      ["show-names"],
    ],
  ],
  [
    "node",
    [
      ["node-free", "node-x", "node-z", "node-xz"],
      ["node-r", "node-rx", "node-rz", "node-rxz"],
    ],
  ],
  ["element", [["truss", "ebbeam", "ebsbeam"]]],
  [
    "results",
    [
      ["calculate-static", "calculate-modal"],
      [
        "show-displacement",
        "show-moment",
        "show-normal-force",
        "show-shear-force",
      ],
      ["next-mode", "previous-mode", "animate-mode"],
      ["write-text", "write-html"],
    ],
  ],
  ["help", [["manual", "about"]]],
]

/** Commands that are switched on and off. */
const SWITCHES: ReadonlySet<Command> = new Set<Command>([
  "show-names",
  "show-displacement",
  "show-moment",
  "show-normal-force",
  "show-shear-force",
  "animate-mode",
])

export const MainMenu = React.memo(function MainMenu({
  availability,
  switchedOn,
  onCommand,
}: {
  availability: Availability
  /** The switches that are on. */
  switchedOn: ReadonlySet<Command>
  onCommand: (command: Command) => void
}) {
  const { texts } = useLanguage()
  return (
    <Menubar className="border-none">
      {MENUS.map(([menu, groups]) => (
        <MenubarMenu key={menu}>
          <MenubarTrigger>{texts.menus[menu]}</MenubarTrigger>
          <MenubarContent className="w-auto">
            {groups.map((commands, i) => (
              <React.Fragment key={commands[0]}>
                {i > 0 && <MenubarSeparator />}
                <MenubarGroup>
                  {commands.map((command) => (
                    <CommandItem
                      key={command}
                      command={command}
                      disabled={!isEnabled(command, availability)}
                      checked={switchedOn.has(command)}
                      onCommand={onCommand}
                    />
                  ))}
                </MenubarGroup>
              </React.Fragment>
            ))}
            {menu === "preferences" && (
              <>
                <MenubarSeparator />
                <MenubarGroup>
                  <LanguageMenu />
                  <ThemeMenu />
                </MenubarGroup>
              </>
            )}
          </MenubarContent>
        </MenubarMenu>
      ))}
    </Menubar>
  )
})

function CommandItem({
  command,
  disabled,
  checked,
  onCommand,
}: {
  command: Command
  disabled: boolean
  /** For switches. */
  checked: boolean
  onCommand: (command: Command) => void
}) {
  const { texts } = useLanguage()
  const label = texts.menuItems[command]
  const shortcuts: Partial<Record<Command, string>> = texts.shortcuts
  const shortcut = shortcuts[command]
  return SWITCHES.has(command) ? (
    <MenubarCheckboxItem
      checked={checked}
      disabled={disabled}
      closeOnClick
      onCheckedChange={() => onCommand(command)}
    >
      {label}
    </MenubarCheckboxItem>
  ) : (
    <MenubarItem disabled={disabled} onClick={() => onCommand(command)}>
      {label}
      {shortcut && (
        <MenubarShortcut className="pl-4 tracking-normal">
          {shortcut}
        </MenubarShortcut>
      )}
    </MenubarItem>
  )
}

function LanguageMenu() {
  const { language, setLanguage, texts } = useLanguage()
  return (
    <MenubarSub>
      <MenubarSubTrigger>{texts.language}</MenubarSubTrigger>
      <MenubarSubContent>
        <MenubarRadioGroup
          value={language}
          onValueChange={(value: unknown) => {
            if (isLanguage(value)) {
              setLanguage(value)
            }
          }}
        >
          {Object.entries(LANGUAGE_NAMES).map(([value, name]) => (
            <MenubarRadioItem key={value} value={value} lang={value}>
              {name}
            </MenubarRadioItem>
          ))}
        </MenubarRadioGroup>
      </MenubarSubContent>
    </MenubarSub>
  )
}

const THEMES = ["light", "dark", "system"] as const

function ThemeMenu() {
  const { texts } = useLanguage()
  const { theme, setTheme } = useTheme()
  return (
    <MenubarSub>
      <MenubarSubTrigger>{texts.theme}</MenubarSubTrigger>
      <MenubarSubContent>
        <MenubarRadioGroup value={theme} onValueChange={setTheme}>
          {THEMES.map((value) => (
            <MenubarRadioItem key={value} value={value}>
              {texts.themes[value]}
            </MenubarRadioItem>
          ))}
        </MenubarRadioGroup>
      </MenubarSubContent>
    </MenubarSub>
  )
}
