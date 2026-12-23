import { type ChangeEvent, type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FileCode2,
  FileDown,
  ImagePlus,
  Link2,
  Loader2,
  Printer,
  RotateCcw,
  Upload,
  Wifi,
  X,
} from 'lucide-react'
import { ActionButtonsEditor } from '../components/ActionButtonsEditor.tsx'
import { B1zBackLink, b1zFocusRing, LiveStatusPill } from '../components/B1zBrand.tsx'
import { InteractiveStage, type PreviewTab } from '../components/InteractiveStage.tsx'
import { SpotlightCard } from '../components/SpotlightCard.tsx'
import { ToastStack, type ToastItem } from '../components/ToastStack.tsx'
import { ApiError, saveHotel } from '../lib/api.ts'
import { fireBrandConfetti } from '../lib/confetti.ts'
import { buildStandaloneGuestHtml } from '../lib/guestHtml.ts'
import { compressLogoFile } from '../lib/imageCompress.ts'
import { buildRoomTargetUrl } from '../lib/qr.ts'
import {
  downloadBlob,
  exportDraftJson,
  loadStudioDraft,
  parseImportedDraftJson,
  saveStudioDraft,
} from '../lib/storage.ts'
import { isValidPin } from '../shared/pin.ts'
import { parseRoomList } from '../shared/rooms.ts'
import {
  BRAND_COLOR_PRESETS,
  DEFAULT_BUTTONS,
  DEFAULT_STUDIO_DRAFT,
  PUBLIC_ORIGIN,
  STATIC_URL_SOFT_LIMIT,
  type StudioDraft,
} from '../shared/types.ts'
import { getUtf8ByteLength, isValidSlug, normalizeSlug } from '../shared/validation.ts'
import { sanitizeWhatsAppNumber } from '../shared/whatsapp.ts'

function formatKb(bytes: number): string {
  return `${Math.round((bytes / 1024) * 10) / 10} KB`
}

const inputClass =
  'mt-1.5 w-full rounded-lg border border-input bg-canvas/60 px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-foreground/35 focus:bg-card focus:ring-2 focus:ring-ring'

export function StudioView() {
  const [draft, setDraft] = useState<StudioDraft>(() => loadStudioDraft())
  const [managerPin, setManagerPin] = useState('')
  const [previewTab, setPreviewTab] = useState<PreviewTab>('card')
  const [roomIndex, setRoomIndex] = useState(0)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [savedNotice, setSavedNotice] = useState(false)

  const [logoBusy, setLogoBusy] = useState(false)
  const [logoError, setLogoError] = useState<string | null>(null)

  const [publishBusy, setPublishBusy] = useState(false)
  const [publishStatus, setPublishStatus] = useState<{
    kind: 'success' | 'error'
    message: string
  } | null>(null)

  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const logoInputRef = useRef<HTMLInputElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  const qrOrigin = PUBLIC_ORIGIN
  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  const appBase = isLocalHost ? window.location.origin : PUBLIC_ORIGIN

  const pushToast = useCallback((kind: ToastItem['kind'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-2), { id, kind, message }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3600)
  }, [])

  useEffect(() => {
    saveStudioDraft(draft)
    const showTimer = window.setTimeout(() => setSavedNotice(true), 0)
    const hideTimer = window.setTimeout(() => setSavedNotice(false), 1200)
    return () => {
      window.clearTimeout(showTimer)
      window.clearTimeout(hideTimer)
    }
  }, [draft])

  const parsedRooms = useMemo(() => {
    const rooms = parseRoomList(draft.roomsInput)
    return rooms.length > 0 ? rooms : ['101']
  }, [draft.roomsInput])

  const rawRoomCount = useMemo(() => parseRoomList(draft.roomsInput).length, [draft.roomsInput])

  const safeRoomIndex = Math.min(roomIndex, parsedRooms.length - 1)
  const sampleRoom = parsedRooms[safeRoomIndex] ?? '101'

  const targetLink = useMemo(
    () => buildRoomTargetUrl(draft, sampleRoom, qrOrigin),
    [draft, sampleRoom, qrOrigin],
  )

  const logoBytes = draft.logoDataUrl ? getUtf8ByteLength(draft.logoDataUrl) : 0
  const brand = draft.brandColor || '#1E3A34'

  const updateDraft = <K extends keyof StudioDraft>(key: K, value: StudioDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setExportError(null)
  }

  const handleSelectRoom = (nextIndex: number, dir: 1 | -1) => {
    setDirection(dir)
    setRoomIndex(nextIndex)
  }

  const handleLogoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setLogoBusy(true)
    setLogoError(null)
    try {
      const compressed = await compressLogoFile(file)
      updateDraft('logoDataUrl', compressed)
      pushToast('success', `Logo compressed (${formatKb(getUtf8ByteLength(compressed))})`)
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Logo upload failed.')
    } finally {
      setLogoBusy(false)
    }
  }

  const handlePublishLive = async () => {
    setPublishStatus(null)
    const slug = normalizeSlug(draft.slug)
    if (!isValidSlug(slug)) {
      setPublishStatus({
        kind: 'error',
        message: 'Choose a valid slug (2–50 lowercase letters, numbers, or hyphens).',
      })
      return
    }
    if (!isValidPin(managerPin.trim())) {
      setPublishStatus({
        kind: 'error',
        message: 'Set a 4 to 8 digit Manager PIN to protect future edits.',
      })
      return
    }
    if (!draft.hotelName.trim()) {
      setPublishStatus({ kind: 'error', message: 'Hotel name is required before publishing.' })
      return
    }

    setPublishBusy(true)
    try {
      const result = await saveHotel(
        slug,
        {
          hotelName: draft.hotelName,
          brandColor: draft.brandColor,
          logoDataUrl: draft.logoDataUrl,
          wifiName: draft.wifiName,
          wifiPassword: draft.wifiPassword,
          whatsapp: draft.whatsapp,
          breakfastHours: draft.breakfastHours,
          checkoutHours: draft.checkoutHours,
          googleReviewUrl: draft.googleReviewUrl,
          buttons: draft.buttons,
          includeWifiQr: draft.includeWifiQr,
        },
        managerPin.trim(),
      )
      setDraft((prev) => ({ ...prev, slug: result.hotel.slug, linkMode: 'live' }))
      const message =
        result.mode === 'created'
          ? `Published live at /h/${result.hotel.slug}! Print cards once, edit anytime.`
          : `Updated /h/${result.hotel.slug}! Every printed QR card is live.`
      setPublishStatus({ kind: 'success', message })
      pushToast('success', message)
      fireBrandConfetti(brand).catch(() => {})
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not reach the Worker API.'
      setPublishStatus({ kind: 'error', message: msg })
      pushToast('error', msg)
    } finally {
      setPublishBusy(false)
    }
  }

  const handleDownloadPdf = async () => {
    setExportError(null)
    const rooms = parseRoomList(draft.roomsInput)
    if (rooms.length === 0) {
      setExportError('Add at least one room (e.g. 101-120) before exporting PDF.')
      return
    }

    setPdfProgress({ current: 0, total: rooms.length })
    try {
      const { generateTentCardsPdf } = await import('../lib/pdf.ts')
      const bytes = await generateTentCardsPdf(draft, rooms, qrOrigin, (current, total) => {
        setPdfProgress({ current, total })
      })
      const blob = new Blob(
        [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
        { type: 'application/pdf' },
      )
      const nameSlug = normalizeSlug(draft.slug || draft.hotelName) || 'hotel'
      downloadBlob(blob, `${nameSlug}-tent-cards-${rooms.length}-rooms.pdf`)
      pushToast('success', `Exported ${rooms.length} print-ready A6 tent cards (PDF).`)
      fireBrandConfetti(brand).catch(() => {})
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PDF generation failed.'
      setExportError(msg)
      pushToast('error', msg)
    } finally {
      setPdfProgress(null)
    }
  }

  const handleDownloadGuestHtml = () => {
    setExportError(null)
    const html = buildStandaloneGuestHtml(draft)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    downloadBlob(blob, 'guest.html')
    pushToast('info', 'Downloaded standalone guest.html for self-hosting.')
  }

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const restored = parseImportedDraftJson(text)
      setDraft(restored)
      setRoomIndex(0)
      pushToast('success', `Restored "${restored.hotelName}" backup.`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid backup JSON file.'
      setExportError(msg)
      pushToast('error', msg)
    }
  }

  const handleReset = () => {
    setDraft({
      ...DEFAULT_STUDIO_DRAFT,
      buttons: DEFAULT_BUTTONS.map((btn) => ({ ...btn })),
    })
    setRoomIndex(0)
    setPublishStatus(null)
    setExportError(null)
    pushToast('info', 'Reset studio to sample property.')
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetLink.url)
      setCopiedUrl(true)
      pushToast('success', `Copied QR target URL for ${sampleRoom}.`)
      window.setTimeout(() => setCopiedUrl(false), 1600)
    } catch {
      pushToast('error', 'Clipboard access blocked.')
    }
  }

  const liveOpenHref =
    draft.linkMode === 'live' && isValidSlug(normalizeSlug(draft.slug))
      ? `${appBase}/h/${normalizeSlug(draft.slug)}?r=${encodeURIComponent(sampleRoom)}`
      : `${appBase}${targetLink.url.replace(qrOrigin, '')}`

  const adminHref = isValidSlug(normalizeSlug(draft.slug))
    ? `${appBase}/admin/${normalizeSlug(draft.slug)}`
    : ''

  const pdfPct = pdfProgress
    ? Math.round((pdfProgress.current / Math.max(1, pdfProgress.total)) * 100)
    : 0

  return (
    <div
      className="relative min-h-screen bg-canvas text-foreground"
      style={{ '--brand-aura': brand } as CSSProperties}
    >
      {/* Dynamic Ambient Brand Aura + b1z.app Dot Grid */}
      <div aria-hidden="true" className="dot-grid pointer-events-none fixed inset-0 -z-0 opacity-45" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -top-40 -z-0 h-[440px] opacity-[0.16] blur-3xl transition-colors duration-700"
        style={{
          background: `radial-gradient(60% 70% at 22% 30%, ${brand}, transparent 70%), radial-gradient(50% 60% at 82% 15%, oklch(0.596 0.145 163.225), transparent 72%)`,
        }}
      />

      {/* Frosted Sticky Command Header matching b1z.app StudioHeader */}
      <header className="sticky top-0 z-40 h-14 border-b border-hairline bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <B1zBackLink />
            <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
            <span className="truncate text-[14px] font-semibold tracking-[-0.02em] text-foreground">
              Stay by b1z
            </span>
            <span className="hidden lg:inline-flex">
              <LiveStatusPill label="£0/mo • Live KV" />
            </span>
            {savedNotice && (
              <span className="hidden text-[11px] font-medium text-success xl:inline">
                Draft saved
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => importInputRef.current?.click()}
              className={`hidden h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-card transition-shadow hover:shadow-lift sm:inline-flex ${b1zFocusRing}`}
            >
              <Upload className="size-3.5" />
              Restore
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                exportDraftJson(draft)
                pushToast('info', 'Downloaded JSON backup file.')
              }}
              className={`hidden h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-card transition-shadow hover:shadow-lift sm:inline-flex ${b1zFocusRing}`}
            >
              <Download className="size-3.5" />
              Backup
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleDownloadPdf}
              disabled={pdfProgress !== null}
              className={`relative inline-flex h-9 items-center gap-2 overflow-hidden rounded-full bg-primary px-4 text-[12px] font-medium text-primary-foreground shadow-card transition-shadow hover:shadow-lift disabled:opacity-75 ${b1zFocusRing}`}
            >
              {pdfProgress && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-white/15"
                  initial={{ width: 0 }}
                  animate={{ width: `${pdfPct}%` }}
                  transition={{ duration: 0.15 }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {pdfProgress ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    PDF {pdfProgress.current}/{pdfProgress.total}
                  </>
                ) : (
                  <>
                    <FileDown className="size-3.5" />
                    Export PDF ({rawRoomCount})
                  </>
                )}
              </span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Split Studio */}
      <main className="relative z-10 mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8">
        {/* Compact Flagship Hero Strip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <h1 className="tracking-display text-2xl font-semibold text-foreground sm:text-3xl">
              Room-Tagged QR Concierge{' '}
              <span className="text-muted-foreground">&amp; Bedside Card Studio.</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Print A6 vector tent cards once. Update Wi-Fi, hours, and WhatsApp buttons anytime — £0/mo forever.
            </p>
          </div>
          <div className="flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground shadow-card"
            >
              <Upload className="size-3.5" />
              Restore
            </button>
            <button
              type="button"
              onClick={() => exportDraftJson(draft)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground shadow-card"
            >
              <Download className="size-3.5" />
              Backup
            </button>
          </div>
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_430px] xl:grid-cols-[minmax(0,1fr)_460px]">
          {/* Left Builder Cards */}
          <div className="space-y-4">
            {exportError && (
              <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{exportError}</span>
              </div>
            )}

            {/* 1. Property Identity */}
            <SpotlightCard delay={0.04}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Step 01
                  </span>
                  <h2 className="tracking-display text-lg font-semibold text-foreground">
                    Property Identity
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-canvas px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition hover:bg-card hover:text-foreground"
                >
                  <RotateCcw className="size-3" />
                  Reset sample
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-foreground">Hotel Name</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={draft.hotelName}
                    onChange={(e) => updateDraft('hotelName', e.target.value)}
                    placeholder="The Sapphire House"
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-foreground">
                      Logo Upload{' '}
                      <span className="font-normal text-muted-foreground">(auto &le; 150 KB)</span>
                    </label>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoChange}
                      className="hidden"
                    />
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => logoInputRef.current?.click()}
                        disabled={logoBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-canvas px-3 py-2 text-xs font-medium text-foreground transition hover:bg-card"
                      >
                        {logoBusy ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="size-3.5" />
                        )}
                        {draft.logoDataUrl ? 'Replace Logo' : 'Upload Logo'}
                      </motion.button>
                      {draft.logoDataUrl && (
                        <>
                          <img
                            src={draft.logoDataUrl}
                            alt="Uploaded logo"
                            className="h-9 max-w-[80px] rounded-lg border border-hairline bg-white object-contain p-1"
                          />
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {formatKb(logoBytes)}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateDraft('logoDataUrl', '')}
                            aria-label="Remove logo"
                            className="rounded-lg p-1 text-muted-foreground hover:bg-red-50 hover:text-destructive"
                          >
                            <X className="size-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                    {logoError && <p className="mt-1.5 text-[11px] text-destructive">{logoError}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground">Brand Color</label>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {BRAND_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          title={preset.name}
                          onClick={() => updateDraft('brandColor', preset.hex)}
                          className={`size-7 rounded-full border-2 transition ${
                            draft.brandColor.toUpperCase() === preset.hex.toUpperCase()
                              ? 'scale-110 border-foreground shadow-sm'
                              : 'border-transparent hover:scale-105'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        />
                      ))}
                      <input
                        type="color"
                        value={draft.brandColor}
                        onChange={(e) => updateDraft('brandColor', e.target.value.toUpperCase())}
                        aria-label="Pick custom brand color"
                        className="h-7 w-8 cursor-pointer rounded-md border border-input bg-card p-0.5"
                      />
                      <input
                        type="text"
                        value={draft.brandColor}
                        maxLength={7}
                        onChange={(e) => {
                          const val = e.target.value.trim()
                          if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                            updateDraft('brandColor', val.toUpperCase())
                          }
                        }}
                        className="w-[82px] rounded-md border border-input bg-canvas px-2 py-1 font-mono text-xs uppercase text-foreground outline-none focus:border-foreground/40 focus:bg-card"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightCard>

            {/* 2. Guest Essentials */}
            <SpotlightCard delay={0.08}>
              <div className="mb-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Step 02
                </span>
                <h2 className="tracking-display text-lg font-semibold text-foreground">
                  Guest Essentials
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-foreground">
                    Wi-Fi Name (SSID)
                  </label>
                  <input
                    type="text"
                    maxLength={64}
                    value={draft.wifiName}
                    onChange={(e) => updateDraft('wifiName', e.target.value)}
                    placeholder="Hotel_Guest"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground">Wi-Fi Password</label>
                  <input
                    type="text"
                    maxLength={64}
                    value={draft.wifiPassword}
                    onChange={(e) => updateDraft('wifiPassword', e.target.value)}
                    placeholder="Leave blank if open"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-foreground">
                    Reception WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={draft.whatsapp}
                    onChange={(e) => updateDraft('whatsapp', sanitizeWhatsAppNumber(e.target.value))}
                    placeholder="+44 7700 900123"
                    className={`${inputClass} font-mono`}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Include country code. Auto-strips +, spaces, and dashes
                    {draft.whatsapp ? (
                      <>
                        {' '}
                        &rarr; <span className="font-mono text-foreground">wa.me/{draft.whatsapp}</span>
                      </>
                    ) : null}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground">Breakfast Hours</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={draft.breakfastHours}
                    onChange={(e) => updateDraft('breakfastHours', e.target.value)}
                    placeholder="07:00 – 10:30"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground">Checkout Time</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={draft.checkoutHours}
                    onChange={(e) => updateDraft('checkoutHours', e.target.value)}
                    placeholder="11:00"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-foreground">
                    Google Review URL{' '}
                    <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <input
                    type="url"
                    maxLength={300}
                    value={draft.googleReviewUrl}
                    onChange={(e) => updateDraft('googleReviewUrl', e.target.value)}
                    placeholder="https://g.page/r/your-hotel/review"
                    className={inputClass}
                  />
                </div>
              </div>
            </SpotlightCard>

            {/* 3. Rooms & Quick Requests */}
            <SpotlightCard delay={0.12}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Step 03
                  </span>
                  <h2 className="tracking-display text-lg font-semibold text-foreground">
                    Rooms &amp; Quick Requests
                  </h2>
                </div>
                <span className="inline-flex items-center rounded-full border border-success/20 bg-success-soft px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-success">
                  {rawRoomCount} {rawRoomCount === 1 ? 'room' : 'rooms'}
                </span>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-foreground">
                    Room List or Ranges
                  </label>
                  <textarea
                    rows={2}
                    value={draft.roomsInput}
                    onChange={(e) => {
                      updateDraft('roomsInput', e.target.value)
                      setRoomIndex(0)
                    }}
                    placeholder="101-140, Suite A, Penthouse"
                    className={`${inputClass} font-mono`}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Supports ranges like <code className="font-mono text-foreground">101-140</code>,
                    zero-padded <code className="font-mono text-foreground">01-12</code>, or mixed
                    names like <code className="font-mono text-foreground">101, 102, Suite A</code>.
                  </p>
                </div>

                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-hairline bg-canvas/60 p-3.5 transition hover:bg-canvas">
                  <div className="flex items-start gap-2.5">
                    <Wifi className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Include separate instant Wi-Fi QR on printed card
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Keep OFF so printed cards never break if your Wi-Fi password changes. Turn
                        ON only if your Wi-Fi credentials are permanent.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.includeWifiQr}
                    onChange={(e) => updateDraft('includeWifiQr', e.target.checked)}
                    className="mt-1 size-4 shrink-0 accent-[#0A0A0B]"
                  />
                </label>

                <div>
                  <label className="mb-2 block text-xs font-medium text-foreground">
                    Quick Request Buttons
                  </label>
                  <ActionButtonsEditor
                    buttons={draft.buttons}
                    onChange={(next) => updateDraft('buttons', next)}
                  />
                </div>
              </div>
            </SpotlightCard>

            {/* 4. QR Link Mode & Publish */}
            <SpotlightCard delay={0.16}>
              <div className="mb-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Step 04
                </span>
                <h2 className="tracking-display text-lg font-semibold text-foreground">
                  QR Link Mode &amp; Publish
                </h2>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => updateDraft('linkMode', 'live')}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    draft.linkMode === 'live'
                      ? 'border-foreground/40 bg-canvas shadow-xs'
                      : 'border-hairline bg-card hover:bg-canvas/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Live Editable Link
                    </span>
                    <span className="rounded-full border border-success/20 bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
                      Recommended
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Cloudflare KV. Ultra-short QRs you can update anytime without reprinting.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => updateDraft('linkMode', 'static')}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    draft.linkMode === 'static'
                      ? 'border-foreground/40 bg-canvas shadow-xs'
                      : 'border-hairline bg-card hover:bg-canvas/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Zero-Backend Static
                    </span>
                    <Link2 className="size-3.5 text-muted-foreground" />
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Encodes config directly into <code className="font-mono">/g?r=...</code> with no
                    database write.
                  </p>
                </button>
              </div>

              {draft.linkMode === 'live' ? (
                <div className="mt-4 space-y-3 rounded-xl border border-hairline bg-canvas/60 p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-foreground">
                        Short Hotel Slug
                      </label>
                      <div className="mt-1.5 flex items-center rounded-lg border border-input bg-card px-3 py-2 focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring">
                        <span className="font-mono text-xs text-muted-foreground">/h/</span>
                        <input
                          type="text"
                          value={draft.slug}
                          onChange={(e) =>
                            updateDraft(
                              'slug',
                              e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                            )
                          }
                          placeholder="sapphire"
                          maxLength={50}
                          className="min-w-0 flex-1 bg-transparent font-mono text-sm font-medium text-foreground outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground">
                        Manager PIN{' '}
                        <span className="font-normal text-muted-foreground">(4–8 digits)</span>
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        value={managerPin}
                        onChange={(e) =>
                          setManagerPin(e.target.value.replace(/\D/g, '').slice(0, 8))
                        }
                        placeholder="e.g. 2468"
                        className="mt-1.5 w-full rounded-lg border border-input bg-card px-3 py-2 font-mono text-sm font-semibold tracking-[0.18em] text-foreground outline-none focus:border-foreground/40 focus:ring-2 focus:ring-ring"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={handlePublishLive}
                      disabled={publishBusy}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground shadow-card transition hover:shadow-lift disabled:opacity-60"
                    >
                      {publishBusy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="size-3.5" />
                      )}
                      {publishBusy ? 'Saving to KV…' : 'Save Live Link'}
                    </motion.button>

                    {adminHref && (
                      <a
                        href={adminHref}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs font-medium text-foreground shadow-card transition hover:-translate-y-px hover:shadow-lift"
                      >
                        Open /admin/{normalizeSlug(draft.slug)}
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    PIN is hashed with SHA-256 + random salt on the Worker and never stored in plain
                    text or in your browser draft.
                  </p>

                  {publishStatus && (
                    <div
                      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                        publishStatus.kind === 'success'
                          ? 'border-success/20 bg-success-soft text-success'
                          : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      {publishStatus.kind === 'success' ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      ) : (
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                      )}
                      <span>{publishStatus.message}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-hairline bg-canvas/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Compact Static URL Size
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        targetLink.isUnderLimit
                          ? 'border border-success/20 bg-success-soft text-success'
                          : 'border border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {targetLink.length} / {STATIC_URL_SOFT_LIMIT} chars
                    </span>
                  </div>
                  {!targetLink.isUnderLimit && (
                    <p className="mt-1.5 text-[11px] text-amber-800">
                      Longer than {STATIC_URL_SOFT_LIMIT} characters. Still scannable, or switch to{' '}
                      <strong>Live Editable Link</strong> for ultra-chunky permanent QR codes (and
                      support for logos).
                    </p>
                  )}
                  {draft.logoDataUrl && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Uploaded logos appear on printed PDFs &amp; standalone{' '}
                      <code className="font-mono">guest.html</code>, not in static query URLs.
                    </p>
                  )}
                </div>
              )}

              {/* Export Actions */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-4">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleDownloadPdf}
                  disabled={pdfProgress !== null}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground shadow-card transition hover:shadow-lift disabled:opacity-60"
                >
                  <Printer className="size-3.5" />
                  {pdfProgress
                    ? `Generating ${pdfProgress.current}/${pdfProgress.total}…`
                    : `Download Vector A6 PDF (${rawRoomCount} pages)`}
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleDownloadGuestHtml}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground shadow-card transition hover:shadow-lift"
                >
                  <FileCode2 className="size-3.5" />
                  Download guest.html
                </motion.button>
              </div>
            </SpotlightCard>
          </div>

          {/* Right Sticky Obsidian 3D Showcase Stage */}
          <aside className="lg:sticky lg:top-[76px] lg:self-start">
            <InteractiveStage
              draft={draft}
              parsedRooms={parsedRooms}
              rawRoomCount={rawRoomCount}
              roomIndex={safeRoomIndex}
              direction={direction}
              previewTab={previewTab}
              onTabChange={setPreviewTab}
              onSelectRoom={handleSelectRoom}
              qrOrigin={qrOrigin}
              targetUrl={targetLink.url}
              targetLength={targetLink.length}
              copiedUrl={copiedUrl}
              onCopyUrl={handleCopyUrl}
              liveOpenHref={liveOpenHref}
            />
          </aside>
        </div>
      </main>

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  )
}
