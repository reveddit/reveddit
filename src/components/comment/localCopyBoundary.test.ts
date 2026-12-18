import { describe, it, expect } from 'vitest'
import client from '../../api/reddit/localCopies.ts?raw'
import box from './LocalCopy.tsx?raw'
import allowlist from './localCopyHTML.ts?raw'

// A local copy stays out of the site's comment data: the code that asks for
// it, holds it and draws it reaches none of the site's stores, storage, URL or
// requests, so nothing sent to api.reveddit.com (known_removed_ids,
// submitMissingComments) can depend on it. A new import here needs a reason.

const SOURCES = { client, box, allowlist }

const ALLOWED_IMPORTS = new Set([
  'react',
  'react-router-dom',
  './bridge',
  './extensionStatus',
  'utils',
  'components/common/Time',
  'api/reddit/localCopies',
  'components/comment/localCopyHTML',
])

const importsOf = (source: string) =>
  Array.from(source.matchAll(/import\s+([\s\S]*?)\s+from\s+'([^']+)'/g)).map(
    ([, names, from]) => ({ names, from })
  )

describe("the local copy's code", () => {
  it.each(Object.entries(SOURCES))(
    '%s imports only what it needs',
    (_, source) => {
      expect(importsOf(source).length).toBeGreaterThan(0)
      for (const { names, from } of importsOf(source)) {
        expect(ALLOWED_IMPORTS).toContain(from)
        if (from === 'utils') {
          expect(names).toBe('{ prettyScore }')
        }
      }
    }
  )

  it.each(Object.entries(SOURCES))(
    '%s touches no store, storage, address or request',
    (_, source) => {
      const code = source.replace(/^\s*\/\/.*$/gm, '')
      for (const word of [
        'itemsLookup',
        'useGlobalStore',
        'localStorage',
        'sessionStorage',
        'indexedDB',
        'caches',
        'history',
        'fetch(',
        'XMLHttpRequest',
        'sendBeacon',
        'innerHTML',
        'dangerouslySetInnerHTML',
      ]) {
        expect(code).not.toContain(word)
      }
    }
  )
})
