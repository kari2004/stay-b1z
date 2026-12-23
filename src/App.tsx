import { lazy, Suspense, useEffect, useState } from 'react'
import { MotionConfig } from 'motion/react'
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
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <Loader2 className="size-6 animate-spin text-foreground" />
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

  let content = (
    <Suspense fallback={<RouteFallback />}>
      <StudioView />
    </Suspense>
  )

  if (route.kind === 'guest-live') {
    content = <GuestView mode="live" slug={route.slug} search={route.search} />
  } else if (route.kind === 'guest-static') {
    content = <GuestView mode="static" search={route.search} />
  } else if (route.kind === 'admin') {
    content = (
      <Suspense fallback={<RouteFallback />}>
        <AdminView slug={route.slug} />
      </Suspense>
    )
  }

  return <MotionConfig reducedMotion="user">{content}</MotionConfig>
}
