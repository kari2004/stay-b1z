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

function ScanCorners({ color }: { color: string }) {
  return (
    <div aria-hidden="true" className="qr-scan-pulse pointer-events-none absolute -inset-1.5">
      <span
        className="absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2"
        style={{ borderColor: color }}
      />
    </div>
  )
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
      className="relative mx-auto flex w-full max-w-[320px] flex-col overflow-hidden rounded-[8px] border border-black/15 bg-[#FBF9F5] shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
      style={{ aspectRatio: '105 / 148' }}
    >
      {/* Top Brand Bar */}
      <div className="h-[10px] w-full shrink-0" style={{ backgroundColor: brand }} />

      {/* Inset Hairline Frame */}
      <div className="pointer-events-none absolute inset-[12px] border border-[#DDD5C9]" />

      {/* Inner Safe Area — strictly padded inside inset frame with explicit gap */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between gap-2 px-6 pb-6 pt-5 text-center">
        {/* Header (shrink-0 so it never collides with QR) */}
        <div className="flex w-full shrink-0 flex-col items-center">
          {draft.logoDataUrl && (
            <img
              src={draft.logoDataUrl}
              alt="Hotel logo preview"
              className="mb-1.5 max-h-9 max-w-[104px] object-contain"
            />
          )}
          <h2 className="font-display line-clamp-2 max-w-[230px] text-[20px] font-bold leading-[1.12] text-[#1A1816]">
            {draft.hotelName || 'Hotel Concierge'}
          </h2>
          <div className="mt-1.5 h-[1px] w-12" style={{ backgroundColor: brand }} />
          <span
            className="mt-2 inline-flex items-center px-3 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-white"
            style={{ backgroundColor: brand }}
          >
            {formatRoomLabel(room)}
          </span>
        </div>

        {/* QR Block (fluid min-h-0 middle slot prevents any footer collision) */}
        {showWifiQr && wifiPayload ? (
          <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center py-1">
            <div className="grid w-full max-w-[252px] grid-cols-2 gap-3">
              <div className="flex flex-col items-center">
                <div className="relative w-full">
                  <ScanCorners color={brand} />
                  <div className="w-full border border-[#DDD5C9] bg-white p-1 shadow-xs">
                    <QrSvg value={targetUrl} className="aspect-square w-full" ariaLabel="Concierge QR" />
                  </div>
                </div>
                <span className="mt-1.5 text-[7.5px] font-bold uppercase tracking-[0.12em] text-[#1A1816]">
                  Concierge
                </span>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-full border border-[#DDD5C9] bg-white p-1 shadow-xs">
                  <QrSvg value={wifiPayload} className="aspect-square w-full" ariaLabel="Instant Wi-Fi QR" />
                </div>
                <span className="mt-1.5 text-[7.5px] font-bold uppercase tracking-[0.12em] text-[#1A1816]">
                  Instant Wi-Fi
                </span>
              </div>
            </div>
            <p className="mt-2 max-w-[240px] truncate text-[8.5px] text-[#686158]">
              Network: <span className="font-semibold text-[#1A1816]">{draft.wifiName}</span>
            </p>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center py-1">
            <div className="relative w-[min(150px,47%)] min-w-[122px]">
              <ScanCorners color={brand} />
              <div className="w-full border border-[#DDD5C9] bg-white p-1 shadow-xs">
                <QrSvg value={targetUrl} className="aspect-square w-full" ariaLabel="Room concierge QR" />
              </div>
            </div>
            <p className="mt-2.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#1A1816]">
              Scan for Concierge
            </p>
            <p className="mt-0.5 text-[8px] text-[#686158]">
              Wi-Fi details, room requests &amp; reception
            </p>
          </div>
        )}

        {/* Footer (shrink-0 with guaranteed breathing room between hours & room URL) */}
        <div className="flex w-full shrink-0 flex-col items-center border-t border-[#E6DFD5] pt-2">
          {metaParts.length > 0 && (
            <p className="max-w-full truncate text-[8px] font-semibold leading-snug text-[#1A1816]">
              {metaParts.join('  |  ')}
            </p>
          )}
          <p className="mt-1.5 max-w-full truncate font-mono text-[7px] leading-none text-[#787066]">
            {draft.linkMode === 'live'
              ? `stay.b1z.app/h/${draft.slug || 'hotel'}?r=${room}`
              : 'stay.b1z.app'}
          </p>
        </div>
      </div>
    </div>
  )
}
