import React, { useState } from 'react'
import { get, put, CLIENT_ID_SET_BY_USER_VAR_NAME } from 'utils'
import { useGlobalStore } from 'state'
import { usePageType } from 'contexts/page'
import { setAddressHash } from 'hooks/useBackToClose'
import {
  useSettings,
  changeSetting,
  Settings as SettingValues,
} from 'hooks/useSettings'
import useTheme, { Theme } from 'hooks/useTheme'
import { Icon } from 'components/ui/Icon'
import { NewWindowLink } from 'components/ui/Links'
import { Knob, Switch } from 'components/ui/Option'

const THEMES: Array<[Theme, string]> = [
  ['dark', 'Dark'],
  ['light', 'Light'],
  ['device', 'Like my device'],
]

const ApiKeyForm = () => {
  const savedKey = get(CLIENT_ID_SET_BY_USER_VAR_NAME, '')
  const [isOpen, setIsOpen] = useState(Boolean(savedKey))
  const handleSubmit = e => {
    e.preventDefault()
    const data = new FormData(e.target)
    const key = (data.get('clientid') as string).trim()
    put(CLIENT_ID_SET_BY_USER_VAR_NAME, key)
    // the page starts over with it, without this dialog
    setAddressHash('')
    window.location.reload()
  }
  return (
    <details
      className="api-key"
      open={isOpen}
      onToggle={e => setIsOpen(e.currentTarget.open)}
    >
      {/* The dialog keeps Tab inside, and knows a fold only by its tabIndex */}
      <summary tabIndex={0}>
        I have a Reddit API key
        <Icon name="down" small />
      </summary>
      {/* Not while it is folded: the dialog would count what is hidden */}
      {isOpen && (
        <>
          <p>
            Reddit no longer issues new ones (
            <NewWindowLink reddit="/1502sb3" short>
              the old steps
            </NewWindowLink>
            , should that change).
          </p>
          <form onSubmit={handleSubmit}>
            <label className="field">
              <input
                type="text"
                name="clientid"
                defaultValue={savedKey}
                placeholder="App ID"
                aria-label="App ID of your Reddit API key"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <button type="submit" className="btn">
              Save
            </button>
          </form>
        </>
      )}
    </details>
  )
}

const Settings = () => {
  const { theme, setTheme } = useTheme()
  const settings = useSettings()
  const page_type = usePageType()
  const global = useGlobalStore()
  const [hasChanged, setHasChanged] = useState(false)

  const renderSetting = (
    name: keyof SettingValues,
    title: string,
    help: string
  ) => (
    <Switch
      className="switch setting"
      checked={settings[name]}
      onChange={checked => {
        changeSetting(name, checked)
        if (page_type) {
          global.setStateFromCurrentURL(page_type)
        }
        setHasChanged(true)
      }}
    >
      <span className="words">
        <b>{title}</b>
        <span>{help}</span>
      </span>
      <Knob />
    </Switch>
  )

  return (
    <div className="settings">
      <p className="group-title">Everywhere</p>
      <div className="segments wide" role="group" aria-label="Theme">
        {THEMES.map(([value, name]) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            onClick={() => setTheme(value)}
          >
            {name}
          </button>
        ))}
      </div>
      {renderSetting(
        'showAccountInfo',
        'Show the age and karma of accounts',
        "Next to each name, and at the top of a user's page."
      )}
      <p className="group-title">In threads</p>
      {renderSetting(
        'limitCommentDepth',
        'Fold long chains of replies',
        'One click opens them.'
      )}
      {renderSetting(
        'showRelativeDatesInThreads',
        'Show how long after the comment above it a reply came',
        'For example "5 minutes later".'
      )}
      <ApiKeyForm />
      <p className="saved" role="status">
        {hasChanged && (
          <>
            <Icon name="check" small />
            Saved. Changes show at once.
          </>
        )}
      </p>
    </div>
  )
}

export default Settings
