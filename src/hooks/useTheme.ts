import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light' | 'device'
export type ShownTheme = Exclude<Theme, 'device'>

// Also read by the script in index.html, which sets the theme before the first
// paint
const STORAGE_KEY = 'reveddit-theme'

const deviceIsLight = window.matchMedia('(prefers-color-scheme: light)')
const listeners = new Set<() => void>()

const getTheme = (): Theme => {
  const theme = localStorage.getItem(STORAGE_KEY)
  return theme === 'light' || theme === 'device' ? theme : 'dark'
}

const getShownTheme = (): ShownTheme => {
  const theme = getTheme()
  if (theme === 'device') {
    return deviceIsLight.matches ? 'light' : 'dark'
  }
  return theme
}

const show = () => {
  document.documentElement.setAttribute('data-theme', getShownTheme())
  listeners.forEach(listener => listener())
}

deviceIsLight.addEventListener('change', show)
// another tab changed it
window.addEventListener('storage', e => {
  if (e.key === STORAGE_KEY) {
    show()
  }
})

const setTheme = (theme: Theme) => {
  localStorage.setItem(STORAGE_KEY, theme)
  show()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const useTheme = () => ({
  theme: useSyncExternalStore(subscribe, getTheme),
  shownTheme: useSyncExternalStore(subscribe, getShownTheme),
  setTheme,
})

export default useTheme
