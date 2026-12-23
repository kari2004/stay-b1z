import { PDFDocument, rgb, StandardFonts, type PDFImage, type PDFPage } from 'pdf-lib'
import { formatRoomLabel } from '../shared/rooms.ts'
import type { StudioDraft } from '../shared/types.ts'
import { formatWifiQrPayload } from '../shared/wifi.ts'
import { buildRoomTargetUrl, createQrMatrix } from './qr.ts'

// A6 dimensions in mm converted to PDF points (1 inch = 25.4 mm = 72 pt)
const MM_TO_PT = 72 / 25.4
const A6_WIDTH = 105 * MM_TO_PT // ~297.64 pt
const A6_HEIGHT = 148 * MM_TO_PT // ~419.53 pt
const QUIET_ZONE_MODULES = 4

function hexToRgbColor(hex: string) {
  const clean = hex.replace('#', '')
  const valid = /^[0-9a-fA-F]{6}$/.test(clean) ? clean : '1E3A34'
  const r = Number.parseInt(valid.slice(0, 2), 16) / 255
  const g = Number.parseInt(valid.slice(2, 4), 16) / 255
  const b = Number.parseInt(valid.slice(4, 6), 16) / 255
  return rgb(r, g, b)
}

/**
 * Standard PDF Type1 fonts (Helvetica / TimesRoman) only support WinAnsi encoding.
 * Replace common typographic glyphs and strip unsupported characters cleanly.
 */
function toPdfSafeText(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '|')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .trim()
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? ''
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function transcodeWebpToPng(dataUrl: string): Promise<Uint8Array> {
  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('Failed to decode WebP logo for PDF export.'))
    img.src = dataUrl
  })
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth || 1
  canvas.height = img.naturalHeight || 1
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable for WebP conversion.')
  ctx.drawImage(img, 0, 0)
  return dataUrlToUint8Array(canvas.toDataURL('image/png'))
}

async function embedLogo(pdfDoc: PDFDocument, logoDataUrl: string): Promise<PDFImage | null> {
  if (!logoDataUrl) return null
  try {
    if (logoDataUrl.startsWith('data:image/png;')) {
      return await pdfDoc.embedPng(dataUrlToUint8Array(logoDataUrl))
    }
    if (logoDataUrl.startsWith('data:image/jpeg;')) {
      return await pdfDoc.embedJpg(dataUrlToUint8Array(logoDataUrl))
    }
    if (logoDataUrl.startsWith('data:image/webp;')) {
      const pngBytes = await transcodeWebpToPng(logoDataUrl)
      return await pdfDoc.embedPng(pngBytes)
    }
  } catch {
    return null
  }
  return null
}

function drawVectorQr(page: PDFPage, value: string, x: number, y: number, totalSize: number): void {
  const matrix = createQrMatrix(value)
  const totalModules = matrix.size + QUIET_ZONE_MODULES * 2
  const moduleSize = totalSize / totalModules

  // Pure white backing including >= 4 module quiet zone for reliable dim-room scanning
  page.drawRectangle({
    x,
    y,
    width: totalSize,
    height: totalSize,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.86, 0.83, 0.78),
    borderWidth: 0.75,
  })

  const dark = rgb(0.06, 0.06, 0.06)
  for (let row = 0; row < matrix.size; row += 1) {
    let runStart = -1
    for (let col = 0; col <= matrix.size; col += 1) {
      const isDark = col < matrix.size && matrix.data[row * matrix.size + col] === 1
      if (isDark && runStart === -1) {
        runStart = col
      } else if (!isDark && runStart !== -1) {
        // Merge horizontal runs to keep PDF file sizes ultra-small & sharp
        const runLen = col - runStart
        page.drawRectangle({
          x: x + (runStart + QUIET_ZONE_MODULES) * moduleSize,
          y: y + (matrix.size - 1 - row + QUIET_ZONE_MODULES) * moduleSize,
          width: runLen * moduleSize + 0.02,
          height: moduleSize + 0.02,
          color: dark,
        })
        runStart = -1
      }
    }
  }
}

function drawCenteredText(
  page: PDFPage,
  text: string,
  y: number,
  font: Awaited<ReturnType<PDFDocument['embedFont']>>,
  size: number,
  color: ReturnType<typeof rgb>,
  maxWidth: number,
): void {
  if (!text) return
  let resolvedSize = size
  while (resolvedSize > 6 && font.widthOfTextAtSize(text, resolvedSize) > maxWidth) {
    resolvedSize -= 0.5
  }
  const width = font.widthOfTextAtSize(text, resolvedSize)
  page.drawText(text, {
    x: (A6_WIDTH - width) / 2,
    y,
    font,
    size: resolvedSize,
    color,
  })
}

export async function generateTentCardsPdf(
  draft: StudioDraft,
  rooms: string[],
  origin: string,
  onProgress?: (current: number, total: number) => void,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold)
  const sansRegular = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const logoImage = await embedLogo(pdfDoc, draft.logoDataUrl)

  const brand = hexToRgbColor(draft.brandColor)
  const ink = rgb(0.11, 0.1, 0.09)
  const muted = rgb(0.42, 0.39, 0.35)
  const hairline = rgb(0.87, 0.84, 0.79)
  const cream = rgb(0.985, 0.978, 0.965)

  const hotelName = toPdfSafeText(draft.hotelName) || 'Hotel Concierge'
  const showWifiQr = draft.includeWifiQr && draft.wifiName.trim().length > 0
  const wifiPayload = showWifiQr ? formatWifiQrPayload(draft.wifiName, draft.wifiPassword) : ''
  const metaParts: string[] = []
  if (draft.breakfastHours.trim()) {
    metaParts.push(`Breakfast ${toPdfSafeText(draft.breakfastHours)}`)
  }
  if (draft.checkoutHours.trim()) {
    metaParts.push(`Checkout ${toPdfSafeText(draft.checkoutHours)}`)
  }
  const metaLine = metaParts.join('  |  ')

  for (let i = 0; i < rooms.length; i += 1) {
    const room = rooms[i]
    const page = pdfDoc.addPage([A6_WIDTH, A6_HEIGHT])

    // Subtle ivory background & inset hairline frame
    page.drawRectangle({ x: 0, y: 0, width: A6_WIDTH, height: A6_HEIGHT, color: cream })
    page.drawRectangle({
      x: 12,
      y: 12,
      width: A6_WIDTH - 24,
      height: A6_HEIGHT - 24,
      borderColor: hairline,
      borderWidth: 0.75,
    })

    // Top brand bar
    page.drawRectangle({ x: 0, y: A6_HEIGHT - 10, width: A6_WIDTH, height: 10, color: brand })

    // Logo + Hotel Name header
    let headerY = A6_HEIGHT - 36
    if (logoImage) {
      const maxH = 34
      const maxW = 90
      const ratio = Math.min(maxW / logoImage.width, maxH / logoImage.height, 1)
      const w = logoImage.width * ratio
      const h = logoImage.height * ratio
      page.drawImage(logoImage, {
        x: (A6_WIDTH - w) / 2,
        y: A6_HEIGHT - 24 - h,
        width: w,
        height: h,
      })
      headerY = A6_HEIGHT - 24 - h - 18
    }

    drawCenteredText(page, hotelName, headerY, serifBold, logoImage ? 15 : 19, ink, A6_WIDTH - 48)

    // Thin divider rule
    const dividerY = headerY - 12
    page.drawLine({
      start: { x: A6_WIDTH / 2 - 28, y: dividerY },
      end: { x: A6_WIDTH / 2 + 28, y: dividerY },
      thickness: 0.8,
      color: brand,
    })

    // Room badge
    const roomLabel = toPdfSafeText(formatRoomLabel(room)).toUpperCase()
    const badgeFontSize = 9.5
    const badgeTextWidth = sansBold.widthOfTextAtSize(roomLabel, badgeFontSize)
    const badgeWidth = Math.max(76, badgeTextWidth + 24)
    const badgeHeight = 20
    const badgeY = dividerY - 30
    page.drawRectangle({
      x: (A6_WIDTH - badgeWidth) / 2,
      y: badgeY,
      width: badgeWidth,
      height: badgeHeight,
      color: brand,
    })
    page.drawText(roomLabel, {
      x: (A6_WIDTH - badgeTextWidth) / 2,
      y: badgeY + 6.5,
      font: sansBold,
      size: badgeFontSize,
      color: rgb(1, 1, 1),
    })

    // QR section (explicitly reserve footer zone so caption never touches hours or URL)
    const { url: targetUrl } = buildRoomTargetUrl(draft, room, origin)
    const footerTopY = metaLine ? 64 : 42

    if (showWifiQr && wifiPayload) {
      const gap = 14
      const captionReserve = 48
      const maxQrByHeight = Math.max(76, badgeY - 14 - captionReserve - footerTopY)
      const maxQrByWidth = (A6_WIDTH - 48 - gap) / 2
      const qrSize = Math.min(114, maxQrByWidth, maxQrByHeight)
      const totalWidth = qrSize * 2 + gap
      const startX = (A6_WIDTH - totalWidth) / 2
      const qrY = badgeY - 14 - qrSize

      drawVectorQr(page, targetUrl, startX, qrY, qrSize)
      drawVectorQr(page, wifiPayload, startX + qrSize + gap, qrY, qrSize)

      const labelY = qrY - 13
      const leftLabel = 'CONCIERGE'
      const rightLabel = 'INSTANT WI-FI'
      page.drawText(leftLabel, {
        x: startX + (qrSize - sansBold.widthOfTextAtSize(leftLabel, 7.5)) / 2,
        y: labelY,
        font: sansBold,
        size: 7.5,
        color: ink,
      })
      page.drawText(rightLabel, {
        x: startX + qrSize + gap + (qrSize - sansBold.widthOfTextAtSize(rightLabel, 7.5)) / 2,
        y: labelY,
        font: sansBold,
        size: 7.5,
        color: ink,
      })

      const ssidSafe = toPdfSafeText(draft.wifiName)
      drawCenteredText(
        page,
        `Scan for room requests, Wi-Fi & reception`,
        labelY - 15,
        sansRegular,
        8,
        muted,
        A6_WIDTH - 48,
      )
      if (ssidSafe) {
        drawCenteredText(
          page,
          `Network: ${ssidSafe}`,
          labelY - 27,
          sansBold,
          7.8,
          ink,
          A6_WIDTH - 48,
        )
      }
    } else {
      const captionReserve = 36
      const maxQrByHeight = Math.max(96, badgeY - 14 - captionReserve - footerTopY)
      const qrSize = Math.min(162, maxQrByHeight)
      const qrX = (A6_WIDTH - qrSize) / 2
      const qrY = badgeY - 14 - qrSize
      drawVectorQr(page, targetUrl, qrX, qrY, qrSize)

      drawCenteredText(
        page,
        'SCAN FOR CONCIERGE',
        qrY - 15,
        sansBold,
        8.5,
        ink,
        A6_WIDTH - 48,
      )
      drawCenteredText(
        page,
        'Wi-Fi details, room requests & reception',
        qrY - 27,
        sansRegular,
        8,
        muted,
        A6_WIDTH - 48,
      )
    }

    // Bottom separator rule + info strip (generous spacing above 12pt bottom frame)
    page.drawLine({
      start: { x: 28, y: metaLine ? 56 : 36 },
      end: { x: A6_WIDTH - 28, y: metaLine ? 56 : 36 },
      thickness: 0.5,
      color: hairline,
    })

    if (metaLine) {
      drawCenteredText(page, metaLine, 41, sansBold, 7.8, ink, A6_WIDTH - 44)
    }

    const displayLink =
      draft.linkMode === 'live'
        ? `stay.b1z.app/h/${toPdfSafeText(draft.slug || 'hotel')}?r=${toPdfSafeText(room)}`
        : 'stay.b1z.app'
    drawCenteredText(page, displayLink, 24, sansRegular, 6.8, muted, A6_WIDTH - 44)

    onProgress?.(i + 1, rooms.length)
    if (i > 0 && i % 20 === 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 0))
    }
  }

  return pdfDoc.save()
}
