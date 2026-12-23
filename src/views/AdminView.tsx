import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Lock, Save } from 'lucide-react'
import { ActionButtonsEditor } from '../components/ActionButtonsEditor.tsx'
import { B1zBackLink, LiveStatusPill } from '../components/B1zBrand.tsx'
import { ToastStack, type ToastItem } from '../components/ToastStack.tsx'
import { ApiError, fetchHotel, saveHotel } from '../lib/api.ts'
import { isValidPin } from '../shared/pin.ts'
import { BRAND_COLOR_PRESETS, type HotelConfig } from '../shared/types.ts'
import { sanitizeWhatsAppNumber } from '../shared/whatsapp.ts'

interface AdminViewProps {
  slug: string
}

export function AdminView({ slug }: AdminViewProps) {
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null)
  const [config, setConfig] = useState<HotelConfig | null>(null)
  const [pin, setPin] = useState('')
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const pushToast = useCallback((kind: ToastItem['kind'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-2), { id, kind, message }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3400)
  }, [])

  useEffect(() => {
    let cancelled = false

    fetchHotel(slug)
      .then((hotel) => {
        if (cancelled) return
        setLoadedSlug(slug)
        setLoadError(null)
        setConfig({
          hotelName: hotel.hotelName,
          brandColor: hotel.brandColor,
          logoDataUrl: hotel.logoDataUrl,
          wifiName: hotel.wifiName,
          wifiPassword: hotel.wifiPassword,
          whatsapp: hotel.whatsapp,
          breakfastHours: hotel.breakfastHours,
          checkoutHours: hotel.checkoutHours,
          googleReviewUrl: hotel.googleReviewUrl,
          buttons: hotel.buttons,
          includeWifiQr: hotel.includeWifiQr,
        })
        document.title = `Manage ${hotel.hotelName} — stay.b1z.app`
      })
      .catch((err) => {
        if (cancelled) return
        setLoadedSlug(slug)
        setConfig(null)
        setLoadError(err instanceof ApiError ? err.message : 'Unable to load hotel settings.')
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  const loading = loadedSlug !== slug

  const updateField = <K extends keyof HotelConfig>(key: K, value: HotelConfig[K]) => {
    setConfig((prev) => (prev ? { ...prev, [key]: value } : prev))
    setSaveError(null)
    setSaveSuccess(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!config) return
    setSaveError(null)
    setSaveSuccess(null)

    if (!isValidPin(pin.trim())) {
      setSaveError('Enter your 4 to 8 digit Manager PIN to save changes.')
      return
    }

    setSaving(true)
    try {
      const result = await saveHotel(slug, config, pin.trim())
      setConfig({
        hotelName: result.hotel.hotelName,
        brandColor: result.hotel.brandColor,
        logoDataUrl: result.hotel.logoDataUrl,
        wifiName: result.hotel.wifiName,
        wifiPassword: result.hotel.wifiPassword,
        whatsapp: result.hotel.whatsapp,
        breakfastHours: result.hotel.breakfastHours,
        checkoutHours: result.hotel.checkoutHours,
        googleReviewUrl: result.hotel.googleReviewUrl,
        buttons: result.hotel.buttons,
        includeWifiQr: result.hotel.includeWifiQr,
      })
      const msg = 'Saved — every printed QR card now reflects these updates instantly.'
      setSaveSuccess(msg)
      pushToast('success', 'All printed QR cards updated live.')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not save changes.'
      setSaveError(message)
      pushToast('error', message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-canvas">
      {/* Ambient aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -top-24 -z-0 mx-auto h-72 max-w-2xl rounded-full opacity-[0.12] blur-3xl transition-colors duration-700"
        style={{ backgroundColor: config?.brandColor || '#1E3A34' }}
      />
      <div aria-hidden="true" className="dot-grid pointer-events-none fixed inset-0 -z-0 opacity-35" />

      {/* Matching b1z.app Frosted Sticky Header */}
      <header className="sticky top-0 z-40 h-14 border-b border-hairline bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-2xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <B1zBackLink />
            <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
            <span className="truncate text-[14px] font-semibold tracking-[-0.02em] text-foreground">
              Stay by b1z
            </span>
            <span className="hidden sm:inline-flex">
              <LiveStatusPill label="Live KV" />
            </span>
          </div>

          <a
            href={`/h/${encodeURIComponent(slug)}?r=204`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-card transition hover:-translate-y-px hover:shadow-lift"
          >
            Preview
            <ExternalLink className="size-3" />
          </a>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-lg px-4 py-6 sm:py-10">
        {loading && (
          <div className="rounded-2xl border border-hairline bg-card px-6 py-16 text-center shadow-card">
            <Loader2 className="mx-auto size-6 animate-spin text-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">Loading hotel settings…</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-2xl border border-hairline bg-card px-6 py-12 text-center shadow-card">
            <AlertCircle className="mx-auto size-8 text-amber-600" />
            <h1 className="tracking-display mt-3 text-2xl font-semibold text-foreground">
              Hotel Not Found
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
            <a
              href="/"
              className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground shadow-card"
            >
              Create in Studio Builder
            </a>
          </div>
        )}

        {!loading && !loadError && config && (
          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-hairline bg-card p-5 shadow-lift sm:p-7"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                <Lock className="size-3" />
                5-Second Manager Editor
              </span>
              <h1 className="tracking-display mt-2.5 text-2xl font-semibold text-foreground sm:text-3xl">
                {config.hotelName}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Live link: <span className="font-mono font-medium text-foreground">/h/{slug}</span>
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-canvas/80 p-3.5">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Manager PIN (4–8 digits)
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 8))
                  setSaveError(null)
                }}
                placeholder="Enter PIN to authorize save"
                className="mt-1.5 w-full rounded-lg border border-input bg-card px-3.5 py-2.5 font-mono text-sm font-semibold tracking-[0.2em] text-foreground outline-none transition focus:border-foreground/40 focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-foreground">Wi-Fi Network</label>
                <input
                  type="text"
                  value={config.wifiName}
                  onChange={(e) => updateField('wifiName', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-input bg-canvas/60 px-3 py-2 text-sm outline-none transition focus:border-foreground/40 focus:bg-card focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground">Wi-Fi Password</label>
                <input
                  type="text"
                  value={config.wifiPassword}
                  onChange={(e) => updateField('wifiPassword', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-input bg-canvas/60 px-3 py-2 font-mono text-sm outline-none transition focus:border-foreground/40 focus:bg-card focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground">
                Reception WhatsApp Number
              </label>
              <input
                type="tel"
                value={config.whatsapp}
                onChange={(e) => updateField('whatsapp', sanitizeWhatsAppNumber(e.target.value))}
                placeholder="447700900123"
                className="mt-1 w-full rounded-lg border border-input bg-canvas/60 px-3 py-2 font-mono text-sm outline-none transition focus:border-foreground/40 focus:bg-card focus:ring-2 focus:ring-ring"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Digits only with country code (auto-strips +, spaces, dashes).
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-foreground">Breakfast Hours</label>
                <input
                  type="text"
                  value={config.breakfastHours}
                  onChange={(e) => updateField('breakfastHours', e.target.value)}
                  placeholder="07:00 – 10:30"
                  className="mt-1 w-full rounded-lg border border-input bg-canvas/60 px-3 py-2 text-sm outline-none transition focus:border-foreground/40 focus:bg-card focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground">Checkout Time</label>
                <input
                  type="text"
                  value={config.checkoutHours}
                  onChange={(e) => updateField('checkoutHours', e.target.value)}
                  placeholder="11:00"
                  className="mt-1 w-full rounded-lg border border-input bg-canvas/60 px-3 py-2 text-sm outline-none transition focus:border-foreground/40 focus:bg-card focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground">
                Google Review URL <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <input
                type="url"
                value={config.googleReviewUrl}
                onChange={(e) => updateField('googleReviewUrl', e.target.value)}
                placeholder="https://g.page/r/..."
                className="mt-1 w-full rounded-lg border border-input bg-canvas/60 px-3 py-2 text-sm outline-none transition focus:border-foreground/40 focus:bg-card focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">Brand Color</label>
              <div className="flex flex-wrap items-center gap-2">
                {BRAND_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.name}
                    onClick={() => updateField('brandColor', preset.hex)}
                    className={`size-7 rounded-full border-2 transition ${
                      config.brandColor.toUpperCase() === preset.hex.toUpperCase()
                        ? 'scale-110 border-foreground'
                        : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
                <input
                  type="color"
                  value={config.brandColor}
                  onChange={(e) => updateField('brandColor', e.target.value.toUpperCase())}
                  className="h-7 w-9 cursor-pointer rounded-md border border-input bg-card p-0.5"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-foreground">
                Quick Request Buttons
              </label>
              <ActionButtonsEditor
                buttons={config.buttons}
                onChange={(next) => updateField('buttons', next)}
              />
            </div>

            {saveError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveSuccess && (
              <div className="flex items-start gap-2 rounded-xl border border-success/20 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                <span>{saveSuccess}</span>
              </div>
            )}

            <motion.button
              type="submit"
              disabled={saving}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-card transition hover:shadow-lift disabled:opacity-60"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? 'Saving Updates…' : 'Save & Update All Rooms'}
            </motion.button>
          </motion.form>
        )}
      </main>

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  )
}
