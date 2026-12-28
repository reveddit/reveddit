import { useRef, useCallback } from 'react'

declare const TURNSTILE_SITEKEY: string

interface TurnstileInstance {
  render: (container: HTMLElement, options: Record<string, any>) => string
  execute: (widgetId: string) => void
  remove: (widgetId: string) => void
  reset: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileInstance
  }
}

// Turnstile can stall silently (widget never renders, challenge never
// resolves): thread and history pages used to hang blank behind it. Give up
// after this long; callers treat a rejection as "no token" and proceed.
const TURNSTILE_TIMEOUT_MS = 9000

// Its script stands in index.html and can arrive after the page has started.
// Without it, e.g. for a content blocker, this ends with the page's loading.
const scriptIsDone = (): Promise<void> =>
  new Promise(resolve => {
    if (window.turnstile || document.readyState === 'complete') {
      resolve()
      return
    }
    const script = document.querySelector('script[src*="/turnstile/"]')
    script?.addEventListener('load', () => resolve(), { once: true })
    window.addEventListener('load', () => resolve(), { once: true })
  })

export const useTurnstile = () => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const widgetIdRef = useRef<string | null>(null)
  const callbackRef = useRef<((token: string) => void) | null>(null)
  const errorRef = useRef<(() => void) | null>(null)

  const getToken = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      let settled = false
      const settle = (fn: () => void) => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        callbackRef.current = null
        errorRef.current = null
        fn()
      }
      const timer = window.setTimeout(
        () => settle(() => reject(new Error('Turnstile timed out'))),
        TURNSTILE_TIMEOUT_MS
      )
      const startCheck = () => {
        if (settled) return
        if (!window.turnstile) {
          throw new Error('Turnstile not loaded')
        }
        if (!containerRef.current) {
          const div = document.createElement('div')
          div.style.display = 'none'
          document.body.appendChild(div)
          containerRef.current = div
        }
        callbackRef.current = token => settle(() => resolve(token))
        errorRef.current = () =>
          settle(() => reject(new Error('Turnstile verification failed')))
        if (widgetIdRef.current) {
          window.turnstile.reset(widgetIdRef.current)
          window.turnstile.execute(widgetIdRef.current)
        } else {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: TURNSTILE_SITEKEY,
            size: 'flexible',
            callback: (token: string) => callbackRef.current?.(token),
            'error-callback': () => errorRef.current?.(),
          })
        }
      }
      scriptIsDone()
        .then(startCheck)
        .catch(error => settle(() => reject(error)))
    })
  }, [])

  return { getToken }
}
