import { MAX_LOGO_DATA_URL_BYTES } from '../shared/types.ts'
import { getUtf8ByteLength } from '../shared/validation.ts'

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode the selected image.'))
    img.src = src
  })
}

/**
 * Resizes and compresses a hotel logo image to a data URL strictly <= 150 KB.
 * Prefers PNG for small transparent logos and switches to JPEG/WebP when needed.
 */
export async function compressLogoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a PNG, JPEG, or WebP image.')
  }

  const originalDataUrl = await readFileAsDataUrl(file)
  const img = await loadImage(originalDataUrl)

  const maxSizes = [512, 384, 280, 200, 140]
  const qualities = [0.88, 0.78, 0.65, 0.5]

  for (const maxDim of maxSizes) {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale))
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas image compression is unavailable in this browser.')
    }

    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)

    if (file.type === 'image/png' && maxDim >= 280) {
      const pngUrl = canvas.toDataURL('image/png')
      if (getUtf8ByteLength(pngUrl) <= MAX_LOGO_DATA_URL_BYTES) {
        return pngUrl
      }
    }

    for (const quality of qualities) {
      const jpegCanvas = document.createElement('canvas')
      jpegCanvas.width = width
      jpegCanvas.height = height
      const jpegCtx = jpegCanvas.getContext('2d')
      if (!jpegCtx) continue
      jpegCtx.fillStyle = '#FFFFFF'
      jpegCtx.fillRect(0, 0, width, height)
      jpegCtx.drawImage(img, 0, 0, width, height)

      const jpegUrl = jpegCanvas.toDataURL('image/jpeg', quality)
      if (getUtf8ByteLength(jpegUrl) <= MAX_LOGO_DATA_URL_BYTES) {
        return jpegUrl
      }
    }
  }

  throw new Error('Unable to compress this logo under 150 KB. Please choose a simpler image.')
}
