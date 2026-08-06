import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from './components/Toast'
import App from './App.jsx'
import './index.css'

// PWA installability is scoped to the dashboard app (owner/cashier), not the
// public landing page. vite-plugin-pwa always injects <link rel="manifest">
// into index.html at build time — since that shell is shared by every route,
// strip it back out here for non-dashboard paths so marketing visitors never
// see an install prompt. Dashboard.jsx re-injects it for the routes that need it.
if (window.location.pathname.startsWith('/dashboard')) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({ immediate: true });
  });
} else {
  document.querySelectorAll('link[rel="manifest"]').forEach((el) => el.remove());
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </QueryClientProvider>
  </React.StrictMode>,
)
