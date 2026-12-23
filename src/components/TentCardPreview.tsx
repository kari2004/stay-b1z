import { buildRoomTargetUrl } from '../lib/qr.ts'
import { formatRoomLabel } from '../shared/rooms.ts'
import type { StudioDraft } from '../shared/types.ts'
import { formatWifiQrPayload } from '../shared/wifi.ts'
import { QrSvg } from './QrSvg.tsx'

interface TentCardPreviewProps {
  draft: StudioDraft
  room: string
  origin: string
}

export function TentCardPreview({ draft, room, origin }: TentCardPreviewProps) {
  const brand = draft.brandColor || '#1E3A34'
  const showWifiQr = draft.includeWifiQr && draft.wifiName.trim().length > 0
  const { url: targetUrl } = buildRoomTargetUrl(draft, room, origin)
  const wifiPayload = showWifiQr ? formatWifiQrPayload(draft.wifiName, draft.wifiPassword) : ''

  const metaParts: string[] = []
  if (draft.breakfastHours.trim()) metaParts.push(`Breakfast ${draft.breakfastHours.trim()}`)
  if (draft.checkoutHours.trim()) metaParts.push(`Checkout ${draft.checkoutHours.trim()}`)

  return (
    <div
      className="relative mx-auto flex w-full max-w-[330px] flex-col overflow-hidden rounded-[6px] border border-[#DDD5C9] bg-[#FBF9F5] shadow-[0_20px_50px_rgba(26,24,22,0.14)]"
      style={{ aspectRatio: '105 / 148' }}
    >
      {/* Top Brand Bar */}
      <div className="h-[11px] w-full shrink-0" style={{ backgroundColor: brand }} />

      {/* Inset Hairline Frame */}
      <div className="pointer-events-none absolute inset-[12px] border border-[#DDD5C9]" />

      <div className="relative flex flex-1 flex-col items-center justify-between px-7 pb-6 pt-5 text-center">
        {/* Header */}
        <div className="flex w-full flex-col items-center">
          {draft.logoDataUrl && (
            <img
              src={draft.logoDataUrl}
              alt="Hotel logo preview"
              className="mb-2 max-h-10 max-w-[110px] object-contain"
            />
          )}
          <h2 className="font-display line-clamp-2 text-[22px] font-bold leading-tight text-[#1A1816]">
            {draft.hotelName || 'Hotel Concierge'}
          </h2>
          <div className="mt-2 h-[1px] w-14" style={{ backgroundColor: brand }} />
          <span
            className="mt-3 inline-flex items-center px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white"
            style={{ backgroundColor: brand }}
          >
            {formatRoomLabel(room)}
          </span>
        </div>

        {/* QR Block */}
        {showWifiQr && wifiPayload ? (
          <div className="flex w-full flex-col items-center">
            <div className="grid w-full grid-cols-2 gap-3">
              <div className="flex flex-col items-center">
                <div className="w-full border border-[#DDD5C9] bg-white p-1">
                  <QrSvg value={targetUrl} className="aspect-square w-full" ariaLabel="Concierge QR" />
                </div>
                <span className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-[#1A1816]">
                  Concierge
                </span>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-full border border-[#DDD5C9] bg-white p-1">
                  <QrSvg value={wifiPayload} className="aspect-square w-full" ariaLabel="Instant Wi-Fi QR" />
                </div>
                <span className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-[#1A1816]">
                  Instant Wi-Fi
                </span>
              </div>
            </div>
            <p className="mt-2 text-[9px] text-[#686158]">
              Network: <span className="font-semibold text-[#1A1816]">{draft.wifiName}</span>
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-[170px] border border-[#DDD5C9] bg-white p-1">
              <QrSvg value={targetUrl} className="aspect-square w-full" ariaLabel="Room concierge QR" />
            </div>
            <p className="mt-2.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#1A1816]">
              Scan for Concierge
            </p>
            <p className="mt-0.5 text-[9px] text-[#686158]">
              Wi-Fi details, room requests &amp; reception
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="flex w-full flex-col items-center">
          {metaParts.length > 0 && (
            <p className="text-[8.5px] font-medium text-[#1A1816]">{metaParts.join('  |  ')}</p>
          )}
          <p className="mt-1 max-w-full truncate text-[7.5px] text-[#837B70]">
            {draft.linkMode === 'live'
              ? `stay.b1z.app/h/${draft.slug || 'hotel'}?r=${room}`
              : 'Powered by stay.b1z.app'}
          </p>
        </div>
      </div>
    </div>
  )
}
