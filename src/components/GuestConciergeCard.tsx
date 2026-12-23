import { useState } from 'react'
import { Check, ChevronRight, Clock, Coffee, Copy, MessageCircle, Star, Wifi } from 'lucide-react'
import { formatRoomLabel } from '../shared/rooms.ts'
import type { HotelConfig } from '../shared/types.ts'
import { buildWhatsAppUrl, sanitizeWhatsAppNumber } from '../shared/whatsapp.ts'

interface GuestConciergeCardProps {
  config: HotelConfig
  room: string
  compact?: boolean
}

export function GuestConciergeCard({ config, room, compact = false }: GuestConciergeCardProps) {
  const [copied, setCopied] = useState(false)
  const digits = sanitizeWhatsAppNumber(config.whatsapp)
  const cleanRoom = room.trim() || 'Guest'
  const roomBadgeText = cleanRoom === 'Guest' ? 'Welcome' : formatRoomLabel(cleanRoom)
  const brand = config.brandColor || '#1E3A34'

  const handleCopyPassword = async () => {
    if (!config.wifiPassword) return
    try {
      await navigator.clipboard.writeText(config.wifiPassword)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback for older browsers / restricted clipboard contexts
      const input = document.createElement('input')
      input.value = config.wifiPassword
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className={compact ? 'mx-auto w-full' : 'mx-auto w-full max-w-[440px]'}>
      <section className="overflow-hidden rounded-[26px] border border-[#DFD7CC] bg-white shadow-[0_14px_40px_rgba(26,24,22,0.07)]">
        <div className="h-2 w-full" style={{ backgroundColor: brand }} />

        <div className={compact ? 'px-5 pb-5 pt-6 text-center' : 'px-6 pb-6 pt-7 text-center'}>
          {config.logoDataUrl ? (
            <img
              src={config.logoDataUrl}
              alt={`${config.hotelName || 'Hotel'} logo`}
              className="mx-auto mb-3 max-h-14 max-w-[160px] object-contain"
            />
          ) : null}

          <h1
            className={
              compact
                ? 'font-display text-[26px] font-semibold leading-tight tracking-tight text-[#1A1816]'
                : 'font-display text-[32px] font-semibold leading-tight tracking-tight text-[#1A1816]'
            }
          >
            {config.hotelName || 'Hotel Concierge'}
          </h1>

          <div className="mt-3 flex justify-center">
            <span
              className="inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white"
              style={{ backgroundColor: brand }}
            >
              {roomBadgeText}
            </span>
          </div>

          {(config.wifiName || config.wifiPassword) && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#DFD7CC] bg-[#F6F3EE] p-3.5 text-left">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#686158]">
                  <Wifi className="h-3.5 w-3.5 shrink-0" style={{ color: brand }} />
                  <span className="truncate">{config.wifiName || 'Guest Wi-Fi'}</span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-[#1A1816]">
                  {config.wifiPassword || 'Open network — no password'}
                </p>
              </div>
              {config.wifiPassword && (
                <button
                  type="button"
                  onClick={handleCopyPassword}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition active:scale-[0.98]"
                  style={{ backgroundColor: brand }}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {(config.breakfastHours || config.checkoutHours) && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-left">
              {config.breakfastHours && (
                <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF8F5] px-3 py-2.5">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#686158]">
                    <Coffee className="h-3 w-3 shrink-0" style={{ color: brand }} />
                    Breakfast
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1A1816]">
                    {config.breakfastHours}
                  </p>
                </div>
              )}
              {config.checkoutHours && (
                <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF8F5] px-3 py-2.5">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#686158]">
                    <Clock className="h-3 w-3 shrink-0" style={{ color: brand }} />
                    Checkout
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1A1816]">
                    {config.checkoutHours}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {config.buttons.length > 0 && (
        <div className="mt-5">
          <div className="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#686158]">
            <MessageCircle className="h-3.5 w-3.5" style={{ color: brand }} />
            Quick Requests
          </div>

          <div className="space-y-2.5">
            {config.buttons.map((btn) => {
              const label = btn.label.trim()
              if (!label) return null
              const href = buildWhatsAppUrl(config.whatsapp, cleanRoom, label)

              if (!digits) {
                return (
                  <div
                    key={btn.id}
                    className="flex items-center justify-between rounded-2xl border border-[#DFD7CC] bg-white/70 px-4 py-3.5 text-sm font-medium text-[#686158]"
                  >
                    <span>{label}</span>
                    <span className="text-[11px]">Add WhatsApp #</span>
                  </div>
                )
              }

              return (
                <a
                  key={btn.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between rounded-2xl border border-[#DFD7CC] bg-white px-4 py-3.5 text-left text-[15px] font-semibold text-[#1A1816] shadow-[0_2px_10px_rgba(26,24,22,0.03)] transition hover:border-[#1A1816]/30 hover:shadow-[0_6px_18px_rgba(26,24,22,0.06)] active:scale-[0.99]"
                >
                  <span>{label}</span>
                  <ChevronRight
                    className="h-4 w-4 text-[#9A9287] transition-transform group-hover:translate-x-0.5"
                    style={{ color: brand }}
                  />
                </a>
              )
            })}
          </div>
        </div>
      )}

      {config.googleReviewUrl && (
        <a
          href={config.googleReviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 active:scale-[0.99]"
          style={{ backgroundColor: brand }}
        >
          <Star className="h-4 w-4 fill-current" />
          Loved your stay? Leave a Google Review
        </a>
      )}

      <p className="mt-6 text-center text-[11px] text-[#837B70]">
        Concierge powered by{' '}
        <a href="/" className="font-semibold text-[#4D473F] underline-offset-2 hover:underline">
          stay.b1z.app
        </a>
      </p>
    </div>
  )
}
