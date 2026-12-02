import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../../api'
import { language, strings } from '../../strings'

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void
      renderButton: (element: HTMLElement, options: Record<string, string | number>) => void
    }
  }
}

const scriptUrl = 'https://accounts.google.com/gsi/client'

/** Google's own button, loaded only when the server has a Google client ID. */
export function GoogleButton({ clientId, onSignedIn }: { clientId: string; onSignedIn: () => Promise<void> }) {
  const container = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    loadGoogle()
      .then((google) => {
        if (!active || !container.current) return
        google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => api.auth.google(credential).then(onSignedIn, (e: unknown) => setError(googleError(e))),
        })
        google.accounts.id.renderButton(container.current, { theme: 'outline', size: 'large', width: 320, locale: googleLocale() })
      })
      .catch(() => active && setError(strings.auth.googleFailed))
    return () => {
      active = false
    }
  }, [clientId, onSignedIn])

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={container} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  )
}

// The email already belongs to an account made with a password, which Google can't open (see AuthEndpoints).
function googleError(error: unknown): string {
  return error instanceof ApiError && error.status === 409 ? strings.auth.googleEmailTaken : strings.auth.googleFailed
}

let loading: Promise<GoogleIdentity> | null = null

function loadGoogle(): Promise<GoogleIdentity> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = scriptUrl
    script.async = true
    script.onload = () => resolve((window as unknown as { google: GoogleIdentity }).google)
    script.onerror = () => {
      loading = null
      reject(new Error('Google sign-in could not load'))
    }
    document.head.appendChild(script)
  })
  return loading
}

function googleLocale(): string {
  return { English: 'en', Norwegian: 'no', Finnish: 'fi' }[language]
}
