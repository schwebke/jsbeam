import * as React from "react"

import {
  createNumberFormatter,
  createSignificantFormatter,
  initialLanguage,
  TEXTS,
  type Language,
} from "@/i18n/language"
import type { Texts } from "@/i18n/texts"

const STORAGE_KEY = "language"

interface LanguageContextValue {
  readonly language: Language
  readonly setLanguage: (language: Language) => void
  readonly texts: Texts
  /** Three decimals. */
  readonly formatNumber: (value: number) => string
  /** Four significant digits. */
  readonly formatSignificant: (value: number) => string
}

const LanguageContext = React.createContext<LanguageContextValue | undefined>(
  undefined
)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = React.useState(() =>
    initialLanguage(localStorage.getItem(STORAGE_KEY), navigator.language)
  )

  React.useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const value = React.useMemo(
    () => ({
      language,
      setLanguage: (next: Language) => {
        localStorage.setItem(STORAGE_KEY, next)
        setLanguageState(next)
      },
      texts: TEXTS[language],
      formatNumber: createNumberFormatter(language),
      formatSignificant: createSignificantFormatter(language),
    }),
    [language]
  )

  return <LanguageContext value={value}>{children}</LanguageContext>
}

export function useLanguage(): LanguageContextValue {
  const context = React.useContext(LanguageContext)
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}
