import { lazy, Suspense, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { GuestView } from './views/GuestView.tsx'

const StudioView = lazy(() =>
  import('./views/StudioView.tsx').then((mod) => ({ default: mod.StudioView })),
)
const AdminView = lazy(() =>
  import('./views/AdminView.tsx').then((mod) => ({ default: mod.AdminView })),
)

type Route =
  | { kind: 'studio' }
  | { kind: 'guest-live'; slug: string; search: string }
  | { kind: 'guest-static'; search: string }
  | { kind: 'admin'; slug: string }

function parseRoute(pathname: string, search: string): Route {
  const cleanPath = pathname.replace(/\/+$/, '') || '/'

  if (cleanPath === '/g') {
    return { kind: 'guest-static', search }
  }

  const hotelMatch = /^\/h\/([^/]+)$/.exec(cleanPath)
  if (hotelMatch) {
    try {
      return { kind: 'guest-live', slug: decodeURIComponent(hotelMatch[1]).toLowerCase(), search }
    } catch {
      return { kind: 'studio' }
    }
  }

  const adminMatch = /^\/admin\/([^/]+)$/.exec(cleanPath)
  if (adminMatch) {
    try {
      return { kind: 'admin', slug: decodeURIComponent(adminMatch[1]).toLowerCase() }
    } catch {
      return { kind: 'studio' }
    }
  }

  return { kind: 'studio' }
}

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F3EE]">
      <Loader2 className="h-6 w-6 animate-spin text-[#1E3A34]" />
    </div>
  )
}

export default function App() {
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.pathname, window.location.search),
  )

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname, window.location.search))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  if (route.kind === 'guest-live') {
    return <GuestView mode="live" slug={route.slug} search={route.search} />
  }

  if (route.kind === 'guest-static') {
    return <GuestView mode="static" search={route.search} />
  }

  if (route.kind === 'admin') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminView slug={route.slug} />
      </Suspense>
    )
  }

  return (
    <Suspense fallback={<RouteFallback />}>
      <StudioView />
    </Suspense>
  )
}
