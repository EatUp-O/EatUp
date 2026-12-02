import { Fragment, type ReactNode } from 'react'
import { strings } from '../../strings'
import { LoginPage } from './LoginPage'
import { useAccount, useSessionSync } from './session'

/** Shows the app to a signed-in user and the login page to everyone else. */
export function AuthGate({ children }: { children: ReactNode }) {
  const account = useAccount()
  useSessionSync(account.data === undefined ? undefined : (account.data?.email ?? null))

  if (account.isPending) return null
  // A failed re-check (offline on focus) keeps the app on screen; only a first check that failed has nothing to show.
  if (account.isError && account.data === undefined) return <ConnectionProblem message={account.error.message} onRetry={() => account.refetch()} />
  if (!account.data) return <LoginPage />
  // A fresh app per account, so work started for the previous account stops with it.
  return <Fragment key={account.data.email}>{children}</Fragment>
}

function ConnectionProblem({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 pt-16">
      <p className="text-danger">{message}</p>
      <button className="btn-secondary" onClick={onRetry}>{strings.auth.retry}</button>
    </main>
  )
}
