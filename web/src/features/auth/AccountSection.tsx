import { strings } from '../../strings'
import { useAccount, useLogOut } from './session'

export function AccountSection() {
  const account = useAccount()
  const logOut = useLogOut()

  return (
    <section className="space-y-2">
      <h2 className="font-display text-[28px] leading-none font-normal">{strings.auth.account}</h2>
      {account.data && <p className="text-sm">{strings.auth.signedInAs(account.data.email)}</p>}
      <button className="btn-secondary" disabled={logOut.isPending} onClick={() => logOut.mutate()}>{strings.auth.logOut}</button>
      {logOut.isError && <p className="text-sm text-danger">{logOut.error.message}</p>}
    </section>
  )
}
