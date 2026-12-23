import QRCode from 'qrcode'
import { buildStaticGuestUrl } from '../shared/staticLink.ts'
import { PUBLIC_ORIGIN, type StudioDraft } from '../shared/types.ts'
import { normalizeSlug } from '../shared/validation.ts'

export interface QrMatrix {
  size: number
  data: Uint8Array
}

export function createQrMatrix(value: string): QrMatrix {
  const qr = QRCode.create(value, { errorCorrectionLevel: 'M' })
  return {
    size: qr.modules.size,
    data: qr.modules.data,
  }
}

/**
 * Generates an SVG path string containing every dark QR module, offset by
 * quietZone modules on all four sides (viewBox = size + quietZone * 2).
 */
export function buildQrSvgPath(matrix: QrMatrix, quietZone = 4): {
  viewBoxSize: number
  path: string
} {
  const { size, data } = matrix
  const segments: string[] = []

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (data[row * size + col]) {
        const x = col + quietZone
        const y = row + quietZone
        segments.push(`M${x} ${y}h1v1h-1z`)
      }
    }
  }

  return {
    viewBoxSize: size + quietZone * 2,
    path: segments.join(''),
  }
}

export function buildRoomTargetUrl(draft: StudioDraft, room: string, origin = PUBLIC_ORIGIN): {
  url: string
  length: number
  isUnderLimit: boolean
} {
  const cleanOrigin = origin.replace(/\/+$/, '')
  const cleanRoom = room.trim()

  if (draft.linkMode === 'live') {
    const slug = normalizeSlug(draft.slug) || 'your-hotel'
    const query = cleanRoom ? `?r=${encodeURIComponent(cleanRoom)}` : ''
    const url = `${cleanOrigin}/h/${slug}${query}`
    return {
      url,
      length: url.length,
      isUnderLimit: true,
    }
  }

  const staticResult = buildStaticGuestUrl(draft, cleanRoom, cleanOrigin)
  return {
    url: staticResult.url,
    length: staticResult.length,
    isUnderLimit: staticResult.isUnderLimit,
  }
}
