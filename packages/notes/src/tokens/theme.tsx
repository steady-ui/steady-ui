import { createContext, useContext, type ComponentPropsWithoutRef } from 'react'
import './tokens.css'

export type NotesColorTheme = 'light' | 'dark'
export type NotesPreset = 'swiss' | 'pure'
export type NotesThemeValue = { theme: NotesColorTheme; preset: NotesPreset }
export type NotesThemeProps = ComponentPropsWithoutRef<'div'> & Partial<NotesThemeValue>
export type ThemeProps = NotesThemeProps

const NotesThemeContext = createContext<NotesThemeValue>({ theme: 'light', preset: 'swiss' })

export function Theme({ theme, preset, className, children, ...props }: NotesThemeProps) {
  const parent = useNotesTheme()
  const value = { theme: theme ?? parent.theme, preset: preset ?? parent.preset }
  return <NotesThemeContext.Provider value={value}>
    <div {...props} className={['jn-theme', className].filter(Boolean).join(' ')} data-theme={value.theme} data-preset={value.preset}>
      {children}
    </div>
  </NotesThemeContext.Provider>
}

export function useNotesTheme() {
  return useContext(NotesThemeContext)
}

export { Theme as NotesTheme, useNotesTheme as useTheme }
