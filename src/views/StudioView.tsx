import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileDown,
  ImagePlus,
  Link2,
  Loader2,
  Printer,
  RotateCcw,
  Smartphone,
  Upload,
  Wifi,
  X,
} from 'lucide-react'
import { ActionButtonsEditor } from '../components/ActionButtonsEditor.tsx'
import { GuestConciergeCard } from '../components/GuestConciergeCard.tsx'
import { TentCardPreview } from '../components/TentCardPreview.tsx'
import { ApiError, saveHotel } from '../lib/api.ts'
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

type PreviewTab = 'card' | 'mobile'

function formatKb(bytes: number): string {
  return `${Math.round((bytes / 1024) * 10) / 10} KB`
}

export function StudioView() {
  const [draft, setDraft] = useState<StudioDraft>(() => loadStudioDraft())
  const [managerPin, setManagerPin] = useState('')
  const [previewTab, setPreviewTab] = useState<PreviewTab>('card')
  const [roomIndex, setRoomIndex] = useState(0)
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
  const [importFeedback, setImportFeedback] = useState<string | null>(null)

  const logoInputRef = useRef<HTMLInputElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  // Always prefer the canonical stay.b1z.app origin for printed QR cards when on localhost
  // or allow live preview against current origin when opening links directly.
  const qrOrigin = PUBLIC_ORIGIN
  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  const appBase = isLocalHost ? window.location.origin : PUBLIC_ORIGIN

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

  const updateDraft = <K extends keyof StudioDraft>(key: K, value: StudioDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setExportError(null)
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
      setPublishStatus({
        kind: 'success',
        message:
          result.mode === 'created'
            ? `Published! Live at /h/${result.hotel.slug}. Print cards once, edit anytime with your PIN.`
            : `Updated /h/${result.hotel.slug}. Every printed QR card now shows your latest settings.`,
      })
    } catch (err) {
      setPublishStatus({
        kind: 'error',
        message: err instanceof ApiError ? err.message : 'Could not reach the Worker API.',
      })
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
      const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
        type: 'application/pdf',
      })
      const nameSlug = normalizeSlug(draft.slug || draft.hotelName) || 'hotel'
      downloadBlob(blob, `${nameSlug}-tent-cards-${rooms.length}-rooms.pdf`)
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'PDF generation failed.')
    } finally {
      setPdfProgress(null)
    }
  }

  const handleDownloadGuestHtml = () => {
    setExportError(null)
    const html = buildStandaloneGuestHtml(draft)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    downloadBlob(blob, 'guest.html')
  }

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImportFeedback(null)
    try {
      const text = await file.text()
      const restored = parseImportedDraftJson(text)
      setDraft(restored)
      setRoomIndex(0)
      setImportFeedback(`Restored "${restored.hotelName}" backup.`)
      window.setTimeout(() => setImportFeedback(null), 2600)
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Invalid backup JSON file.')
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
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetLink.url)
      setCopiedUrl(true)
      window.setTimeout(() => setCopiedUrl(false), 1600)
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  }

  const liveOpenHref =
    draft.linkMode === 'live' && isValidSlug(normalizeSlug(draft.slug))
      ? `${appBase}/h/${normalizeSlug(draft.slug)}?r=${encodeURIComponent(sampleRoom)}`
      : `${appBase}${targetLink.url.replace(qrOrigin, '')}`

  const adminHref = isValidSlug(normalizeSlug(draft.slug))
    ? `${appBase}/admin/${normalizeSlug(draft.slug)}`
    : ''

  return (
    <div className="min-h-screen bg-[#F6F3EE] text-[#1A1816]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#DFD7CC] bg-[#F6F3EE]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm"
              style={{ backgroundColor: draft.brandColor || '#1E3A34' }}
            >
              S
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-bold leading-none tracking-tight">
                  Stay by b1z
                </span>
                <span className="hidden rounded-full bg-[#EBE5DC] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#4D473F] sm:inline-block">
                  £0 / mo · No Login
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#686158]">
                Room-tagged QR concierge &amp; A6 bedside card studio
                {savedNotice && <span className="ml-2 text-emerald-700">· Draft saved</span>}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4CBBF] bg-white px-3 py-2 text-xs font-semibold text-[#1A1816] transition hover:bg-[#FAF8F5]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Restore JSON</span>
            </button>
            <button
              type="button"
              onClick={() => exportDraftJson(draft)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4CBBF] bg-white px-3 py-2 text-xs font-semibold text-[#1A1816] transition hover:bg-[#FAF8F5]"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Backup</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfProgress !== null}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
              style={{ backgroundColor: draft.brandColor || '#1E3A34' }}
            >
              {pdfProgress ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  PDF {pdfProgress.current}/{pdfProgress.total}
                </>
              ) : (
                <>
                  <FileDown className="h-3.5 w-3.5" />
                  Export A6 PDF ({rawRoomCount || 0})
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="mx-auto grid max-w-[1360px] gap-7 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:py-8">
        {/* Left Configuration Panel */}
        <div className="space-y-5">
          {importFeedback && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {importFeedback}
            </div>
          )}

          {exportError && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{exportError}</span>
            </div>
          )}

          {/* 1. Property Identity */}
          <section className="rounded-3xl border border-[#DFD7CC] bg-white p-5 shadow-[0_6px_24px_rgba(26,24,22,0.03)] sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#1A1816]">
                1. Property Identity
              </h2>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#686158] transition hover:text-[#1A1816]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset sample
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Hotel Name</label>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.hotelName}
                  onChange={(e) => updateDraft('hotelName', e.target.value)}
                  placeholder="The Sapphire House"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1A1816] outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#4D473F]">
                    Logo Upload <span className="font-normal text-[#837B70]">(auto &le; 150 KB)</span>
                  </label>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={logoBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#1A1816] transition hover:bg-[#EBE5DC]"
                    >
                      {logoBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      {draft.logoDataUrl ? 'Replace Logo' : 'Upload Logo'}
                    </button>
                    {draft.logoDataUrl && (
                      <>
                        <img
                          src={draft.logoDataUrl}
                          alt="Uploaded logo"
                          className="h-9 max-w-[80px] rounded-lg border border-[#DFD7CC] bg-white object-contain p-1"
                        />
                        <span className="text-[11px] text-[#686158]">{formatKb(logoBytes)}</span>
                        <button
                          type="button"
                          onClick={() => updateDraft('logoDataUrl', '')}
                          aria-label="Remove logo"
                          className="rounded-lg p-1 text-[#686158] hover:bg-red-50 hover:text-red-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                  {logoError && <p className="mt-1.5 text-[11px] text-red-700">{logoError}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4D473F]">Brand Color</label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {BRAND_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        title={preset.name}
                        onClick={() => updateDraft('brandColor', preset.hex)}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          draft.brandColor.toUpperCase() === preset.hex.toUpperCase()
                            ? 'scale-110 border-[#1A1816]'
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
                      className="h-7 w-8 cursor-pointer rounded border border-[#DFD7CC] bg-white p-0.5"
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
                      className="w-[82px] rounded-lg border border-[#DFD7CC] bg-[#FAF8F5] px-2 py-1 font-mono text-xs uppercase text-[#1A1816] outline-none focus:border-[#1A1816]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Guest Essentials */}
          <section className="rounded-3xl border border-[#DFD7CC] bg-white p-5 shadow-[0_6px_24px_rgba(26,24,22,0.03)] sm:p-6">
            <h2 className="font-display mb-4 text-2xl font-semibold text-[#1A1816]">
              2. Guest Essentials
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Wi-Fi Name (SSID)</label>
                <input
                  type="text"
                  maxLength={64}
                  value={draft.wifiName}
                  onChange={(e) => updateDraft('wifiName', e.target.value)}
                  placeholder="Hotel_Guest"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Wi-Fi Password</label>
                <input
                  type="text"
                  maxLength={64}
                  value={draft.wifiPassword}
                  onChange={(e) => updateDraft('wifiPassword', e.target.value)}
                  placeholder="Leave blank if open"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4D473F]">
                  Reception WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={draft.whatsapp}
                  onChange={(e) => updateDraft('whatsapp', sanitizeWhatsAppNumber(e.target.value))}
                  placeholder="+44 7700 900123"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
                <p className="mt-1 text-[11px] text-[#686158]">
                  Include country code. Automatically strips +, spaces, and dashes
                  {draft.whatsapp ? ` → wa.me/${draft.whatsapp}` : ''}.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Breakfast Hours</label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.breakfastHours}
                  onChange={(e) => updateDraft('breakfastHours', e.target.value)}
                  placeholder="07:00 – 10:30"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Checkout Time</label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.checkoutHours}
                  onChange={(e) => updateDraft('checkoutHours', e.target.value)}
                  placeholder="11:00"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4D473F]">
                  Google Review URL <span className="font-normal text-[#837B70]">(optional)</span>
                </label>
                <input
                  type="url"
                  maxLength={300}
                  value={draft.googleReviewUrl}
                  onChange={(e) => updateDraft('googleReviewUrl', e.target.value)}
                  placeholder="https://g.page/r/your-hotel/review"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* 3. Rooms & Quick Requests */}
          <section className="rounded-3xl border border-[#DFD7CC] bg-white p-5 shadow-[0_6px_24px_rgba(26,24,22,0.03)] sm:p-6">
            <h2 className="font-display mb-4 text-2xl font-semibold text-[#1A1816]">
              3. Rooms &amp; Quick Requests
            </h2>

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#4D473F]">
                    Room List or Ranges
                  </label>
                  <span className="rounded-full bg-[#EBE5DC] px-2.5 py-0.5 text-[11px] font-semibold text-[#1A1816]">
                    {rawRoomCount} {rawRoomCount === 1 ? 'room' : 'rooms'}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={draft.roomsInput}
                  onChange={(e) => {
                    updateDraft('roomsInput', e.target.value)
                    setRoomIndex(0)
                  }}
                  placeholder="101-140, Suite A, Penthouse"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
                <p className="mt-1 text-[11px] text-[#686158]">
                  Supports ranges like <code className="font-mono">101-140</code>, zero-padded{' '}
                  <code className="font-mono">01-12</code>, or mixed names like{' '}
                  <code className="font-mono">101, 102, Suite A</code>.
                </p>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[#DFD7CC] bg-[#FAF8F5] p-3.5 transition hover:border-[#1A1816]/30">
                <div className="flex items-start gap-2.5">
                  <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-[#4D473F]" />
                  <div>
                    <p className="text-xs font-semibold text-[#1A1816]">
                      Include separate instant Wi-Fi QR on printed card
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#686158]">
                      Keep OFF so printed cards never break if your Wi-Fi password changes. Turn ON
                      only if your Wi-Fi credentials are permanent.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.includeWifiQr}
                  onChange={(e) => updateDraft('includeWifiQr', e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#1E3A34]"
                />
              </label>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#4D473F]">
                  Quick Request Buttons
                </label>
                <ActionButtonsEditor
                  buttons={draft.buttons}
                  onChange={(next) => updateDraft('buttons', next)}
                />
              </div>
            </div>
          </section>

          {/* 4. Link Mode & Publishing */}
          <section className="rounded-3xl border border-[#DFD7CC] bg-white p-5 shadow-[0_6px_24px_rgba(26,24,22,0.03)] sm:p-6">
            <h2 className="font-display mb-4 text-2xl font-semibold text-[#1A1816]">
              4. QR Link Mode &amp; Publish
            </h2>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => updateDraft('linkMode', 'live')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  draft.linkMode === 'live'
                    ? 'border-[#1A1816] bg-[#FAF8F5] shadow-sm'
                    : 'border-[#DFD7CC] bg-white hover:bg-[#FAF8F5]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1A1816]">Live Editable Link</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    Recommended
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#686158]">
                  Cloudflare KV. Ultra-short QRs you can update anytime without reprinting.
                </p>
              </button>

              <button
                type="button"
                onClick={() => updateDraft('linkMode', 'static')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  draft.linkMode === 'static'
                    ? 'border-[#1A1816] bg-[#FAF8F5] shadow-sm'
                    : 'border-[#DFD7CC] bg-white hover:bg-[#FAF8F5]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1A1816]">Zero-Backend Static</span>
                  <Link2 className="h-3.5 w-3.5 text-[#686158]" />
                </div>
                <p className="mt-1 text-[11px] text-[#686158]">
                  Encodes config directly into <code className="font-mono">/g?r=...</code> with no
                  database write.
                </p>
              </button>
            </div>

            {draft.linkMode === 'live' ? (
              <div className="mt-4 space-y-3 rounded-2xl border border-[#DFD7CC] bg-[#FAF8F5] p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#4D473F]">
                      Short Hotel Slug
                    </label>
                    <div className="mt-1 flex items-center rounded-xl border border-[#DFD7CC] bg-white px-3 py-2 focus-within:border-[#1A1816]">
                      <span className="text-xs text-[#837B70]">/h/</span>
                      <input
                        type="text"
                        value={draft.slug}
                        onChange={(e) =>
                          updateDraft('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                        }
                        placeholder="sapphire"
                        maxLength={50}
                        className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#1A1816] outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D473F]">
                      Manager PIN <span className="font-normal text-[#837B70]">(4–8 digits)</span>
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      value={managerPin}
                      onChange={(e) => setManagerPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      placeholder="e.g. 2468"
                      className="mt-1 w-full rounded-xl border border-[#DFD7CC] bg-white px-3 py-2 text-sm font-semibold tracking-[0.18em] text-[#1A1816] outline-none focus:border-[#1A1816]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePublishLive}
                    disabled={publishBusy}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                    style={{ backgroundColor: draft.brandColor || '#1E3A34' }}
                  >
                    {publishBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3.5 w-3.5" />
                    )}
                    {publishBusy ? 'Saving to KV…' : 'Save Live Link to Cloudflare KV'}
                  </button>

                  {adminHref && (
                    <a
                      href={adminHref}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4CBBF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1A1816] transition hover:bg-[#EBE5DC]"
                    >
                      Open /admin/{normalizeSlug(draft.slug)}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <p className="text-[11px] text-[#686158]">
                  PIN is hashed with SHA-256 + random salt on the Worker and never stored in plain
                  text or in your browser draft.
                </p>

                {publishStatus && (
                  <div
                    className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      publishStatus.kind === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {publishStatus.kind === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{publishStatus.message}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-[#DFD7CC] bg-[#FAF8F5] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1A1816]">Compact Static URL Size</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      targetLink.isUnderLimit
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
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
                  <p className="mt-1 text-[11px] text-[#686158]">
                    Note: uploaded logos are included on printed PDFs &amp; standalone{' '}
                    <code className="font-mono">guest.html</code>, not in static query URLs.
                  </p>
                )}
              </div>
            )}

            {/* Self-host & PDF export strip */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#EAE3D8] pt-4">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={pdfProgress !== null}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
                style={{ backgroundColor: draft.brandColor || '#1E3A34' }}
              >
                <Printer className="h-3.5 w-3.5" />
                {pdfProgress
                  ? `Generating ${pdfProgress.current}/${pdfProgress.total}…`
                  : `Download Vector A6 PDF (${rawRoomCount || 0} pages)`}
              </button>
              <button
                type="button"
                onClick={handleDownloadGuestHtml}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4CBBF] bg-white px-4 py-2.5 text-xs font-semibold text-[#1A1816] transition hover:bg-[#FAF8F5]"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                Download guest.html
              </button>
            </div>
          </section>
        </div>

        {/* Right Sticky Live Preview */}
        <aside className="lg:sticky lg:top-[76px] lg:self-start">
          <div className="rounded-3xl border border-[#DFD7CC] bg-[#EFEAE2] p-4 shadow-[0_12px_36px_rgba(26,24,22,0.06)] sm:p-5">
            {/* Preview Tabs */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-[#E3DCD1] p-1">
                <button
                  type="button"
                  onClick={() => setPreviewTab('card')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    previewTab === 'card'
                      ? 'bg-white text-[#1A1816] shadow-sm'
                      : 'text-[#686158] hover:text-[#1A1816]'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  A6 Tent Card
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    previewTab === 'mobile'
                      ? 'bg-white text-[#1A1816] shadow-sm'
                      : 'text-[#686158] hover:text-[#1A1816]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Mobile Guest
                </button>
              </div>

              {/* Sample Room Switcher */}
              <div className="flex items-center gap-1 rounded-xl border border-[#D4CBBF] bg-white px-1 py-1">
                <button
                  type="button"
                  onClick={() =>
                    setRoomIndex((idx) => (idx - 1 + parsedRooms.length) % parsedRooms.length)
                  }
                  disabled={parsedRooms.length <= 1}
                  aria-label="Previous room"
                  className="rounded-lg p-1 text-[#686158] hover:bg-[#F6F3EE] disabled:opacity-30"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <select
                  value={safeRoomIndex}
                  onChange={(e) => setRoomIndex(Number(e.target.value))}
                  aria-label="Select sample room"
                  className="max-w-[92px] bg-transparent px-1 text-xs font-semibold text-[#1A1816] outline-none"
                >
                  {parsedRooms.map((r, i) => (
                    <option key={r} value={i}>
                      {r}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setRoomIndex((idx) => (idx + 1) % parsedRooms.length)}
                  disabled={parsedRooms.length <= 1}
                  aria-label="Next room"
                  className="rounded-lg p-1 text-[#686158] hover:bg-[#F6F3EE] disabled:opacity-30"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Preview Stage */}
            {previewTab === 'card' ? (
              <div className="py-2">
                <TentCardPreview draft={draft} room={sampleRoom} origin={qrOrigin} />
                <p className="mt-3 text-center text-[11px] text-[#686158]">
                  A6 (105 &times; 148 mm) &middot; Vector QR (ECC M, 4-module quiet zone)
                </p>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-[360px] rounded-[36px] border-[8px] border-[#1A1816] bg-[#F6F3EE] p-3 shadow-[0_24px_60px_rgba(26,24,22,0.2)]">
                <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-[#1A1816]/15" />
                <div className="max-h-[560px] overflow-y-auto px-1 pb-2">
                  <GuestConciergeCard config={draft} room={sampleRoom} compact />
                </div>
              </div>
            )}

            {/* Encoded QR URL Bar */}
            <div className="mt-4 rounded-2xl border border-[#DFD7CC] bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#686158]">
                  QR Target URL ({targetLink.length} chars)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F6F3EE] px-2 py-1 text-[11px] font-semibold text-[#1A1816] hover:bg-[#EBE5DC]"
                  >
                    {copiedUrl ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                    {copiedUrl ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={liveOpenHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F6F3EE] px-2 py-1 text-[11px] font-semibold text-[#1A1816] hover:bg-[#EBE5DC]"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <p className="mt-1.5 break-all font-mono text-[11px] text-[#4D473F]">
                {targetLink.url}
              </p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  )
}
