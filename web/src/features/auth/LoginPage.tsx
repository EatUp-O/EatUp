import { useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api, ApiError, type Credentials } from '../../api'
import { strings } from '../../strings'
import { Logo } from '../../icons'
import { GoogleButton } from './GoogleButton'
import { authConfigKey, useSignedIn } from './session'

type Mode = 'logIn' | 'register'

export function LoginPage() {
  const [mode, setMode] = useState<Mode>('logIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const config = useQuery({ queryKey: authConfigKey, queryFn: api.auth.config })
  const signedIn = useSignedIn()
  const submit = useMutation({
    mutationFn: (credentials: Credentials) => (mode === 'logIn' ? api.auth.logIn(credentials) : api.auth.register(credentials)),
    onSuccess: signedIn,
  })
  const continueAsDemo = useMutation({ mutationFn: api.auth.demo, onSuccess: signedIn })

  const signUpsEnabled = config.data?.signUpsEnabled ?? false
  const registering = mode === 'register' && signUpsEnabled
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    submit.mutate({ email, password })
  }
  const switchTo = (next: Mode) => {
    submit.reset()
    setMode(next)
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 pt-[calc(env(safe-area-inset-top)+40px)] pb-12">
      <div className="mb-6 flex items-center gap-2">
        <Logo width={50} />
        <span className="font-display text-[42px] leading-none">{strings.appName}</span>
      </div>
      <h1 className="page-title">{registering ? strings.auth.registerTitle : strings.auth.logInTitle}</h1>
      <p className="mt-2 mb-6 text-muted">{strings.auth.welcome}</p>

      <form className="card space-y-4 p-5" onSubmit={onSubmit}>
        <div>
          <label className="label" htmlFor="email">{strings.auth.email}</label>
          <input id="email" type="email" className="input" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">{strings.auth.password}</label>
          <input id="password" type="password" className="input" required minLength={registering ? 8 : undefined}
            autoComplete={registering ? 'new-password' : 'current-password'} value={password}
            onChange={(e) => setPassword(e.target.value)} />
          {registering && <p className="mt-1 text-xs text-muted">{strings.auth.passwordHint}</p>}
        </div>
        {submit.isError && <p role="alert" className="text-sm text-danger">{errorMessage(submit.error, registering)}</p>}
        <button type="submit" className="btn-primary w-full" disabled={submit.isPending}>
          {registering ? strings.auth.register : strings.auth.logIn}
        </button>
      </form>

      {config.data?.googleClientId && (
        <div className="mt-6 space-y-3">
          <p className="text-center text-sm text-muted">{strings.auth.or}</p>
          <GoogleButton clientId={config.data.googleClientId} onSignedIn={signedIn} />
        </div>
      )}

      {config.data?.demoAutoSignIn && (
        <div className="mt-6 space-y-2">
          <button className="btn-secondary w-full" disabled={continueAsDemo.isPending} onClick={() => continueAsDemo.mutate()}>
            {strings.auth.continueAsDemo}
          </button>
          {continueAsDemo.isError && <p role="alert" className="text-sm text-danger">{continueAsDemo.error.message}</p>}
        </div>
      )}

      {signUpsEnabled && (
        <button className="mt-6 w-full text-center text-sm font-semibold underline" onClick={() => switchTo(registering ? 'logIn' : 'register')}>
          {registering ? strings.auth.toLogIn : strings.auth.toRegister}
        </button>
      )}
    </main>
  )
}

// The login answer is the same for a wrong email and a wrong password, so nobody can probe which emails have accounts.
function errorMessage(error: Error, registering: boolean): string {
  if (!(error instanceof ApiError)) return error.message
  if (error.status === 401) return strings.auth.wrongPassword
  if (error.status === 403 && registering) return strings.auth.signUpsClosed
  return error.message
}
