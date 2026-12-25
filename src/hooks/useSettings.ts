import { create } from 'zustand'
import { get, put } from 'utils'

// What is set in the settings dialog. It stays in this browser, and a change
// shows at once.

const DEFAULTS = {
  showAccountInfo: false,
  limitCommentDepth: true,
  showRelativeDatesInThreads: false,
}

export type Settings = typeof DEFAULTS

const readSettings = () => {
  const settings = { ...DEFAULTS }
  for (const name of Object.keys(DEFAULTS)) {
    settings[name] = get(name, DEFAULTS[name])
  }
  return settings
}

export const useSettings = create<Settings>()(readSettings)

export const getSettings = useSettings.getState

export const changeSetting = (name: keyof Settings, value: boolean) => {
  put(name, value)
  useSettings.setState({ [name]: value })
}
