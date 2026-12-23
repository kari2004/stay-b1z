import { type PointerEvent, type ReactNode, useRef } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react'
import {
  Battery,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Printer,
  Signal,
  Smartphone,
  Wifi,
} from 'lucide-react'
import type { StudioDraft } from '../shared/types.ts'
import { GuestConciergeCard } from './GuestConciergeCard.tsx'
import { TentCardPreview } from './TentCardPreview.tsx'

export type PreviewTab = 'card' | 'mobile'

interface InteractiveStageProps {
  draft: StudioDraft
  parsedRooms: string[]
  rawRoomCount: number
  roomIndex: number
  direction: 1 | -1
  previewTab: PreviewTab
  onTabChange: (tab: PreviewTab) => void
  onSelectRoom: (nextIndex: number, dir: 1 | -1) => void
  qrOrigin: string
  targetUrl: string
  targetLength: number
  copiedUrl: boolean
  onCopyUrl: () => void
  liveOpenHref: string
}

function TiltCard({ brandColor, children }: { brandColor: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0.5)
  const rawY = useMotionValue(0.5)

  const smoothX = useSpring(rawX, { stiffness: 260, damping: 24, mass: 0.6 })
  const smoothY = useSpring(rawY, { stiffness: 260, damping: 24, mass: 0.6 })

  const rotateY = useTransform(smoothX, [0, 1], [-11, 11])
  const rotateX = useTransform(smoothY, [0, 1], [10, -10])
  const glareX = useTransform(smoothX, [0, 1], [0, 100])
  const glareY = useTransform(smoothY, [0, 1], [0, 100])
  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.38), rgba(255,255,255,0.06) 45%, transparent 72%)`

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    rawX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)))
    rawY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)))
  }

  const handleLeave = () => {
    rawX.set(0.5)
    rawY.set(0.5)
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="relative mx-auto w-full max-w-[320px] [perspective:1100px]"
    >
      {/* Dynamic under-glow matching hotel brand */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 -z-10 rounded-[28px] opacity-35 blur-2xl transition-colors duration-500"
        style={{ backgroundColor: brandColor }}
      />
      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative rounded-[8px] will-change-transform"
      >
        {children}
        {/* Specular glare overlay tracking pointer */}
        <motion.div
          aria-hidden="true"
          style={{ background: glareBg }}
          className="pointer-events-none absolute inset-0 rounded-[8px] mix-blend-soft-light"
        />
      </motion.div>
    </div>
  )
}

function RollingCount({ count }: { count: number }) {
  return (
    <span className="inline-flex h-5 items-center overflow-hidden rounded-full border border-white/15 bg-white/10 px-2 font-mono text-[10px] font-medium tabular-nums text-white/90">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={count}
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -10, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="inline-block"
        >
          {count} {count === 1 ? 'room' : 'rooms'}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export function InteractiveStage({
  draft,
  parsedRooms,
  rawRoomCount,
  roomIndex,
  direction,
  previewTab,
  onTabChange,
  onSelectRoom,
  qrOrigin,
  targetUrl,
  targetLength,
  copiedUrl,
  onCopyUrl,
  liveOpenHref,
}: InteractiveStageProps) {
  const brand = draft.brandColor || '#1E3A34'
  const safeRoomIndex = Math.min(roomIndex, Math.max(0, parsedRooms.length - 1))
  const sampleRoom = parsedRooms[safeRoomIndex] ?? '101'

  const flipVariants = {
    enter: (dir: 1 | -1) => ({
      x: dir > 0 ? 52 : -52,
      opacity: 0,
      rotateY: dir > 0 ? 18 : -18,
      scale: 0.94,
    }),
    center: {
      x: 0,
      opacity: 1,
      rotateY: 0,
      scale: 1,
    },
    exit: (dir: 1 | -1) => ({
      x: dir > 0 ? -52 : 52,
      opacity: 0,
      rotateY: dir > 0 ? -18 : 18,
      scale: 0.94,
    }),
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0A0A0B] p-4 shadow-float sm:p-5">
      {/* Subtle dark dot-grid + live brand spotlight */}
      <div aria-hidden="true" className="dot-grid-dark pointer-events-none absolute inset-0 opacity-75" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: brand }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-0 h-56 w-56 rounded-full opacity-20 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: brand }}
      />

      <div className="relative z-10">
        {/* Top Stage Bar: Sliding Tabs + Rolling Room Count */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-white/10 bg-white/[0.06] p-1 backdrop-blur-md">
            {(
              [
                { id: 'card', label: 'A6 Tent Card', Icon: Printer },
                { id: 'mobile', label: 'Mobile Guest', Icon: Smartphone },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = previewTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    active ? 'text-[#0A0A0B]' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="preview-tab"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 size-3.5" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </button>
              )
            })}
          </div>

          <RollingCount count={rawRoomCount} />
        </div>

        {/* Room Deck Switcher */}
        <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 backdrop-blur-sm">
          <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/50">
            Sample Room
          </span>
          <div className="flex items-center gap-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() =>
                onSelectRoom((safeRoomIndex - 1 + parsedRooms.length) % parsedRooms.length, -1)
              }
              disabled={parsedRooms.length <= 1}
              aria-label="Previous room"
              className="rounded-lg p-1 text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="size-3.5" />
            </motion.button>
            <select
              value={safeRoomIndex}
              onChange={(e) => {
                const next = Number(e.target.value)
                onSelectRoom(next, next >= safeRoomIndex ? 1 : -1)
              }}
              aria-label="Select sample room"
              className="max-w-[100px] rounded-md bg-transparent px-1 text-center font-mono text-xs font-semibold text-white outline-none [&_option]:bg-[#141416] [&_option]:text-white"
            >
              {parsedRooms.map((r, i) => (
                <option key={r} value={i}>
                  {r}
                </option>
              ))}
            </select>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => onSelectRoom((safeRoomIndex + 1) % parsedRooms.length, 1)}
              disabled={parsedRooms.length <= 1}
              aria-label="Next room"
              className="rounded-lg p-1 text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
            >
              <ChevronRight className="size-3.5" />
            </motion.button>
          </div>
        </div>

        {/* Preview Stage */}
        <AnimatePresence mode="wait" initial={false}>
          {previewTab === 'card' ? (
            <motion.div
              key="stage-card"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="py-2"
            >
              <TiltCard brandColor={brand}>
                <AnimatePresence mode="wait" custom={direction} initial={false}>
                  <motion.div
                    key={sampleRoom}
                    custom={direction}
                    variants={flipVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  >
                    <TentCardPreview draft={draft} room={sampleRoom} origin={qrOrigin} />
                  </motion.div>
                </AnimatePresence>
              </TiltCard>
              <p className="mt-4 text-center text-[11px] text-white/55">
                Move cursor to tilt &middot; A6 (105 &times; 148 mm) &middot; Vector QR (ECC M)
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="stage-mobile"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="py-1"
            >
              {/* Realistic iPhone Bezel Mockup */}
              <div className="mx-auto w-full max-w-[332px] rounded-[46px] border-[2px] border-white/15 bg-[#1B1B1F] p-[9px] shadow-[0_30px_70px_rgba(0,0,0,0.65)] ring-1 ring-black">
                <div className="overflow-hidden rounded-[38px] bg-canvas">
                  {/* iOS Status Bar + Dynamic Island */}
                  <div className="relative flex items-center justify-between bg-canvas px-6 pb-2 pt-3 text-[10px] font-semibold text-foreground">
                    <span className="tabular-nums">9:41</span>
                    <div
                      aria-hidden="true"
                      className="absolute left-1/2 top-2.5 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-[#0A0A0B]"
                    />
                    <div className="flex items-center gap-1 text-foreground">
                      <Signal className="size-3" />
                      <Wifi className="size-3" />
                      <Battery className="size-3.5" />
                    </div>
                  </div>
                  {/* Scrollable Guest Concierge */}
                  <div className="max-h-[510px] overflow-y-auto px-3 pb-4 pt-1">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={sampleRoom}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                      >
                        <GuestConciergeCard config={draft} room={sampleRoom} compact />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  {/* Home indicator */}
                  <div className="flex justify-center bg-canvas pb-2 pt-1">
                    <div className="h-1 w-24 rounded-full bg-foreground/20" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Encoded QR URL Bar */}
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.05] p-3 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/55">
              QR Target URL ({targetLength} chars)
            </span>
            <div className="flex items-center gap-1.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onCopyUrl}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/10 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-white/20"
              >
                {copiedUrl ? (
                  <Check className="size-3 text-emerald-400" />
                ) : (
                  <Copy className="size-3" />
                )}
                {copiedUrl ? 'Copied' : 'Copy'}
              </motion.button>
              <motion.a
                whileTap={{ scale: 0.94 }}
                href={liveOpenHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/10 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-white/20"
              >
                Open
                <ExternalLink className="size-3" />
              </motion.a>
            </div>
          </div>
          <p className="mt-1.5 break-all font-mono text-[11px] text-white/80">{targetUrl}</p>
        </div>
      </div>
    </div>
  )
}
