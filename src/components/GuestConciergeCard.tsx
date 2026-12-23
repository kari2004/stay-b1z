import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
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
    } catch {
      const input = document.createElement('input')
      input.value = config.wifiPassword
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className={compact ? 'mx-auto w-full' : 'mx-auto w-full max-w-[440px]'}>
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden rounded-[26px] border border-hairline bg-card shadow-lift"
      >
        <div className="h-2 w-full transition-colors duration-300" style={{ backgroundColor: brand }} />

        <div className={compact ? 'px-4 pb-4 pt-5 text-center' : 'px-6 pb-6 pt-7 text-center'}>
          {config.logoDataUrl ? (
            <motion.img
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.06, duration: 0.32 }}
              src={config.logoDataUrl}
              alt={`${config.hotelName || 'Hotel'} logo`}
              className="mx-auto mb-3 max-h-14 max-w-[160px] object-contain"
            />
          ) : null}

          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.09, duration: 0.35 }}
            className={
              compact
                ? 'font-display text-[24px] font-semibold leading-tight tracking-tight text-foreground'
                : 'font-display text-[32px] font-semibold leading-tight tracking-tight text-foreground'
            }
          >
            {config.hotelName || 'Hotel Concierge'}
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.14, type: 'spring', stiffness: 420, damping: 28 }}
            className="mt-3 flex justify-center"
          >
            <span
              className="inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-xs transition-colors duration-300"
              style={{ backgroundColor: brand }}
            >
              {roomBadgeText}
            </span>
          </motion.div>

          {(config.wifiName || config.wifiPassword) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.19, duration: 0.36 }}
              className="wifi-shimmer relative mt-5 flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-hairline bg-canvas/90 p-3.5 text-left backdrop-blur-sm"
            >
              <div className="relative z-10 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  <Wifi className="size-3.5 shrink-0" style={{ color: brand }} />
                  <span className="truncate">{config.wifiName || 'Guest Wi-Fi'}</span>
                </div>
                <p className="mt-1 truncate font-mono text-[13px] font-semibold text-foreground">
                  {config.wifiPassword || 'Open network — no password'}
                </p>
              </div>
              {config.wifiPassword && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleCopyPassword}
                  className="relative z-10 inline-flex shrink-0 items-center gap-1.5 overflow-hidden rounded-xl px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors duration-200"
                  style={{ backgroundColor: copied ? '#059669' : brand }}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {copied ? (
                      <motion.span
                        key="copied"
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.15 }}
                        className="inline-flex items-center gap-1"
                      >
                        <Check className="size-3.5" />
                        Copied
                      </motion.span>
                    ) : (
                      <motion.span
                        key="copy"
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.15 }}
                        className="inline-flex items-center gap-1"
                      >
                        <Copy className="size-3.5" />
                        Copy
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              )}
            </motion.div>
          )}

          {(config.breakfastHours || config.checkoutHours) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: 0.36 }}
              className="mt-3 grid grid-cols-2 gap-2.5 text-left"
            >
              {config.breakfastHours && (
                <div className="rounded-2xl border border-hairline bg-secondary/70 px-3 py-2.5">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                    <Coffee className="size-3 shrink-0" style={{ color: brand }} />
                    Breakfast
                  </div>
                  <p className="mt-1 text-xs font-semibold tabular-nums text-foreground">
                    {config.breakfastHours}
                  </p>
                </div>
              )}
              {config.checkoutHours && (
                <div className="rounded-2xl border border-hairline bg-secondary/70 px-3 py-2.5">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                    <Clock className="size-3 shrink-0" style={{ color: brand }} />
                    Checkout
                  </div>
                  <p className="mt-1 text-xs font-semibold tabular-nums text-foreground">
                    {config.checkoutHours}
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </motion.section>

      {config.buttons.length > 0 && (
        <div className="mt-5">
          <div className="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            <MessageCircle className="size-3.5" style={{ color: brand }} />
            Quick Requests
          </div>

          <div className="space-y-2.5">
            {config.buttons.map((btn, idx) => {
              const label = btn.label.trim()
              if (!label) return null
              const href = buildWhatsAppUrl(config.whatsapp, cleanRoom, label)

              if (!digits) {
                return (
                  <motion.div
                    key={btn.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.28 + idx * 0.045, duration: 0.3 }}
                    className="flex items-center justify-between rounded-2xl border border-hairline bg-card/75 px-4 py-3.5 text-sm font-medium text-muted-foreground"
                  >
                    <span>{label}</span>
                    <span className="text-[11px]">Add WhatsApp #</span>
                  </motion.div>
                )
              }

              return (
                <motion.a
                  key={btn.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28 + idx * 0.045, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className="group flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 text-left text-[15px] font-semibold text-foreground shadow-card transition-shadow duration-150 hover:shadow-lift"
                >
                  <span>{label}</span>
                  <ChevronRight
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                    style={{ color: brand }}
                  />
                </motion.a>
              )
            })}
          </div>
        </div>
      )}

      {config.googleReviewUrl && (
        <motion.a
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.35 }}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          href={config.googleReviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-white shadow-card transition hover:shadow-lift"
          style={{ backgroundColor: brand }}
        >
          <Star className="size-4 fill-current" />
          Loved your stay? Leave a Google Review
        </motion.a>
      )}

      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        Concierge powered by{' '}
        <a
          href="https://b1z.app/"
          className="font-semibold text-foreground underline-offset-2 hover:underline"
        >
          b1z.app
        </a>
      </p>
    </div>
  )
}
