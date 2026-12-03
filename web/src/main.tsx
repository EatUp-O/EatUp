import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { ApiError } from './api'
import { AuthGate } from './features/auth/AuthGate'
import { accountKey } from './features/auth/session'
import { keepAppUpdated } from './lib/appUpdates'
import '@fontsource/caveat-brush/400.css'
import '@fontsource/shantell-sans/400.css'
import '@fontsource/shantell-sans/600.css'
import '@fontsource/shantell-sans/700.css'
import './index.css'

registerSW({
  immediate: true,
  onRegisteredSW: (_url, registration) => {
    if (registration) keepAppUpdated(registration)
  },
})

const queryClient: QueryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
  // A session that ended (logged out in another tab, expired) shows the login page again.
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (error instanceof ApiError && error.status === 401 && query.queryKey[0] !== accountKey[0])
        void queryClient.invalidateQueries({ queryKey: accountKey })
    },
  }),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthGate>
          <App />
        </AuthGate>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
