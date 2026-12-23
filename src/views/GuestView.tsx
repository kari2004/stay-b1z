import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { GuestConciergeCard } from '../components/GuestConciergeCard.tsx'
import { ApiError, fetchHotel } from '../lib/api.ts'
import { decodeStaticGuestParams } from '../shared/staticLink.ts'
import type { HotelConfig } from '../shared/types.ts'

interface GuestViewProps {
  mode: 'live' | 'static'
  slug?: string
  search: string
}

interface LiveState {
  slug: string
  config: HotelConfig | null
  error: string | null
}

export function GuestView({ mode, slug = '', search }: GuestViewProps) {
  const [liveState, setLiveState] = useState<LiveState | null>(null)

  const staticData = useMemo(() => {
    if (mode !== 'static') return null
    return decodeStaticGuestParams(search)
  }, [mode, search])

  const room = useMemo(() => {
    if (staticData) return staticData.room
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
    return params.get('r')?.trim() ?? ''
  }, [search, staticData])

  useEffect(() => {
    if (staticData) {
      document.title = `${staticData.config.hotelName} — Guest Concierge`
      return
    }

    let cancelled = false
    fetchHotel(slug)
      .then((hotel) => {
        if (cancelled) return
        setLiveState({ slug, config: hotel, error: null })
        document.title = `${hotel.hotelName} — Guest Concierge`
      })
      .catch((err) => {
        if (cancelled) return
        const message =
          err instanceof ApiError
            ? err.message
            : 'Unable to load hotel concierge right now. Please try again.'
        setLiveState({ slug, config: null, error: message })
      })

    return () => {
      cancelled = true
    }
  }, [slug, staticData])

  const loading = mode === 'live' && liveState?.slug !== slug
  const error = mode === 'live' && liveState?.slug === slug ? liveState.error : null
  const config = staticData ? staticData.config : liveState?.slug === slug ? liveState.config : null
  const brand = config?.brandColor || '#1E3A34'

  return (
    <main className="relative min-h-screen overflow-hidden bg-canvas px-4 py-6 sm:py-10">
      {/* Subtle ambient hotel brand glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -top-28 -z-0 mx-auto h-72 max-w-lg rounded-full opacity-[0.14] blur-3xl transition-colors duration-700"
        style={{ backgroundColor: brand }}
      />
      <div aria-hidden="true" className="dot-grid pointer-events-none fixed inset-0 -z-0 opacity-40" />

      <div className="relative z-10">
        {loading && (
          <div className="mx-auto flex max-w-[440px] flex-col items-center justify-center rounded-[26px] border border-hairline bg-card px-6 py-16 text-center shadow-card">
            <Loader2 className="size-6 animate-spin text-foreground" />
            <p className="mt-3 text-sm font-medium text-muted-foreground">
              Loading your concierge…
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto max-w-[440px] rounded-[26px] border border-hairline bg-card px-6 py-12 text-center shadow-card">
            <AlertCircle className="mx-auto size-8 text-amber-600" />
            <h1 className="font-display mt-3 text-2xl font-semibold text-foreground">
              Concierge Unavailable
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <a
              href="/"
              className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground shadow-card transition hover:-translate-y-px hover:shadow-lift"
            >
              Open Stay by b1z Studio
            </a>
          </div>
        )}

        {!loading && !error && config && <GuestConciergeCard config={config} room={room} />}
      </div>
    </main>
  )
}
