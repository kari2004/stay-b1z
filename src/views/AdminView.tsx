import { type FormEvent, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Lock, Save } from 'lucide-react'
import { ActionButtonsEditor } from '../components/ActionButtonsEditor.tsx'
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
      setSaveSuccess('Saved — every printed QR card now reflects these updates instantly.')
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save changes.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F6F3EE] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-5 flex items-center justify-between">
          <a href="/" className="text-xs font-semibold uppercase tracking-[0.14em] text-[#686158] hover:text-[#1A1816]">
            ← Stay by b1z
          </a>
          <a
            href={`/h/${encodeURIComponent(slug)}?r=204`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A1816] underline-offset-2 hover:underline"
          >
            Preview Guest Page
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {loading && (
          <div className="rounded-3xl border border-[#DFD7CC] bg-white px-6 py-16 text-center shadow-sm">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#1E3A34]" />
            <p className="mt-3 text-sm text-[#686158]">Loading hotel settings…</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-3xl border border-[#DFD7CC] bg-white px-6 py-12 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-amber-700" />
            <h1 className="font-display mt-3 text-2xl font-semibold text-[#1A1816]">
              Hotel Not Found
            </h1>
            <p className="mt-2 text-sm text-[#686158]">{loadError}</p>
            <a
              href="/"
              className="mt-6 inline-flex rounded-xl bg-[#1A1816] px-4 py-2.5 text-xs font-semibold text-white"
            >
              Create in Studio Builder
            </a>
          </div>
        )}

        {!loading && !loadError && config && (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-[#DFD7CC] bg-white p-5 shadow-[0_14px_40px_rgba(26,24,22,0.06)] sm:p-7"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE5DC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#4D473F]">
                <Lock className="h-3 w-3" />
                5-Second Manager Editor
              </span>
              <h1 className="font-display mt-2.5 text-3xl font-semibold leading-tight text-[#1A1816]">
                {config.hotelName}
              </h1>
              <p className="mt-1 text-xs text-[#686158]">
                Live link: <span className="font-mono font-medium text-[#1A1816]">/h/{slug}</span>
              </p>
            </div>

            <div className="rounded-2xl border border-[#DFD7CC] bg-[#FAF8F5] p-3.5">
              <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#4D473F]">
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
                className="mt-1.5 w-full rounded-xl border border-[#DFD7CC] bg-white px-3.5 py-2.5 text-sm font-semibold tracking-[0.2em] text-[#1A1816] outline-none focus:border-[#1A1816]"
              />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Wi-Fi Network</label>
                <input
                  type="text"
                  value={config.wifiName}
                  onChange={(e) => updateField('wifiName', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Wi-Fi Password</label>
                <input
                  type="text"
                  value={config.wifiPassword}
                  onChange={(e) => updateField('wifiPassword', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4D473F]">
                Reception WhatsApp Number
              </label>
              <input
                type="tel"
                value={config.whatsapp}
                onChange={(e) => updateField('whatsapp', sanitizeWhatsAppNumber(e.target.value))}
                placeholder="e.g. 447700900123"
                className="mt-1 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
              />
              <p className="mt-1 text-[11px] text-[#686158]">
                Digits only with country code (auto-strips +, spaces, dashes).
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Breakfast Hours</label>
                <input
                  type="text"
                  value={config.breakfastHours}
                  onChange={(e) => updateField('breakfastHours', e.target.value)}
                  placeholder="07:00 – 10:30"
                  className="mt-1 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4D473F]">Checkout Time</label>
                <input
                  type="text"
                  value={config.checkoutHours}
                  onChange={(e) => updateField('checkoutHours', e.target.value)}
                  placeholder="11:00"
                  className="mt-1 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4D473F]">
                Google Review URL (optional)
              </label>
              <input
                type="url"
                value={config.googleReviewUrl}
                onChange={(e) => updateField('googleReviewUrl', e.target.value)}
                placeholder="https://g.page/r/..."
                className="mt-1 w-full rounded-xl border border-[#DFD7CC] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#1A1816] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#4D473F]">Brand Color</label>
              <div className="flex flex-wrap items-center gap-2">
                {BRAND_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.name}
                    onClick={() => updateField('brandColor', preset.hex)}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      config.brandColor.toUpperCase() === preset.hex.toUpperCase()
                        ? 'scale-110 border-[#1A1816]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
                <input
                  type="color"
                  value={config.brandColor}
                  onChange={(e) => updateField('brandColor', e.target.value.toUpperCase())}
                  className="h-7 w-9 cursor-pointer rounded border border-[#DFD7CC] bg-white p-0.5"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#4D473F]">
                Quick Request Buttons
              </label>
              <ActionButtonsEditor
                buttons={config.buttons}
                onChange={(next) => updateField('buttons', next)}
              />
            </div>

            {saveError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveSuccess && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{saveSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
              style={{ backgroundColor: config.brandColor || '#1E3A34' }}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving Updates…' : 'Save & Update All Rooms'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
