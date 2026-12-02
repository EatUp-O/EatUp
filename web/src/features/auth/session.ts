import { useCallback, useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../../api'
import { accountChanged } from '../../lib/accountChange'
import { forgetLoggedOut, rememberLoggedOut, signedInAccount } from '../../lib/session'
import { thisDeviceEndpoint } from '../push/push'

export const accountKey = ['account']
export const authConfigKey = ['auth-config']
const sessionKeys = new Set([accountKey[0], authConfigKey[0]])
const channelName = 'eatup-session'

// Checked again on focus, so a tab notices a log-in or log-out in another tab even where BroadcastChannel is missing.
export function useAccount() {
  return useQuery({ queryKey: accountKey, queryFn: () => signedInAccount(api.auth), retry: false, staleTime: 0, refetchOnWindowFocus: true })
}

/** After a log-in: nothing cached from another account may show, so everything is loaded again. */
export function useSignedIn() {
  const queryClient = useQueryClient()
  return useCallback(async () => {
    forgetLoggedOut()
    await startOver(queryClient)
    tellOtherTabs()
  }, [queryClient])
}

export function useLogOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => api.auth.logOut(await thisDeviceEndpoint()),
    onSuccess: () => {
      rememberLoggedOut()
      removeAccountData(queryClient)
      queryClient.setQueryData(accountKey, null)
      tellOtherTabs()
    },
  })
}

/** Keeps every tab on the account the shared cookie belongs to, and drops data cached for any other. */
export function useSessionSync(email: string | null | undefined) {
  const queryClient = useQueryClient()
  const shown = useRef(email)

  useEffect(() => {
    if (accountChanged(shown.current, email)) removeAccountData(queryClient)
    shown.current = email
  }, [email, queryClient])

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const channel = new BroadcastChannel(channelName)
    channel.onmessage = () => void followOtherTab(queryClient)
    return () => channel.close()
  }, [queryClient])
}

async function startOver(queryClient: QueryClient) {
  removeAccountData(queryClient)
  await queryClient.invalidateQueries({ queryKey: accountKey })
}

// The shared cookie changed: show nothing of the old account until this tab knows who is signed in now.
async function followOtherTab(queryClient: QueryClient) {
  removeAccountData(queryClient)
  await queryClient.resetQueries({ queryKey: accountKey })
}

function tellOtherTabs() {
  if (typeof BroadcastChannel === 'undefined') return
  const channel = new BroadcastChannel(channelName)
  channel.postMessage('changed')
  channel.close()
}

// The login page's own queries aren't account data and stay, or it would lose them while on screen.
function removeAccountData(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: (query) => !sessionKeys.has(String(query.queryKey[0])) })
}
