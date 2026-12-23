import { isValidPin } from './pin.ts'
import {
  DEFAULT_BRAND_COLOR,
  DEFAULT_BUTTONS,
  MAX_BUTTONS,
  MAX_LOGO_DATA_URL_BYTES,
  type HotelConfig,
  type QuickAction,
} from './types.ts'
import { sanitizeWhatsAppNumber } from './whatsapp.ts'

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,48}[a-z0-9]$/
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/
const LOGO_DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug)
}

export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_PATTERN.test(color)
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) {
    return true
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function getUtf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength
}

export function isValidLogoDataUrl(raw: string): boolean {
  if (!raw) {
    return true
  }
  if (!LOGO_DATA_URL_PATTERN.test(raw)) {
    return false
  }
  return getUtf8ByteLength(raw) <= MAX_LOGO_DATA_URL_BYTES
}

function readBoundedString(value: unknown, maxLen: number, fallback = ''): string | null {
  if (value === undefined || value === null) {
    return fallback
  }
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  if (trimmed.length > maxLen) {
    return null
  }
  return trimmed
}

function sanitizeButtons(raw: unknown): QuickAction[] | null {
  if (raw === undefined) {
    return DEFAULT_BUTTONS.map((btn) => ({ ...btn }))
  }
  if (!Array.isArray(raw) || raw.length > MAX_BUTTONS) {
    return null
  }

  const out: QuickAction[] = []
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i]
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return null
    }
    const label = readBoundedString((item as Record<string, unknown>).label, 60)
    if (label === null) {
      return null
    }
    if (!label) {
      continue
    }
    const rawId = readBoundedString((item as Record<string, unknown>).id, 40, `btn-${i + 1}`)
    if (rawId === null) {
      return null
    }
    out.push({
      id: rawId || `btn-${i + 1}`,
      label,
    })
  }
  return out
}

export type PayloadValidationResult =
  | { ok: true; config: HotelConfig; pin?: string }
  | { ok: false; error: string }

export function validateHotelPayload(
  input: unknown,
  options: { requirePin: boolean },
): PayloadValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Request body must be a JSON object.' }
  }

  const body = input as Record<string, unknown>

  const hotelName = readBoundedString(body.hotelName, 80)
  if (hotelName === null || hotelName.length === 0) {
    return { ok: false, error: 'Hotel name is required (max 80 characters).' }
  }

  const brandColorRaw = readBoundedString(body.brandColor, 7, DEFAULT_BRAND_COLOR)
  if (brandColorRaw === null || !isValidHexColor(brandColorRaw)) {
    return { ok: false, error: 'Brand color must be a valid 6-digit hex color.' }
  }

  const logoDataUrl = readBoundedString(body.logoDataUrl, MAX_LOGO_DATA_URL_BYTES + 64, '')
  if (logoDataUrl === null || !isValidLogoDataUrl(logoDataUrl)) {
    return {
      ok: false,
      error: 'Logo must be a compressed PNG, JPEG, or WebP data URL under 150 KB.',
    }
  }

  const wifiName = readBoundedString(body.wifiName, 64, '')
  if (wifiName === null) {
    return { ok: false, error: 'Wi-Fi name must be 64 characters or fewer.' }
  }

  const wifiPassword = readBoundedString(body.wifiPassword, 64, '')
  if (wifiPassword === null) {
    return { ok: false, error: 'Wi-Fi password must be 64 characters or fewer.' }
  }

  const whatsappRaw = readBoundedString(body.whatsapp, 32, '')
  if (whatsappRaw === null) {
    return { ok: false, error: 'WhatsApp number must be 32 characters or fewer.' }
  }
  const whatsapp = sanitizeWhatsAppNumber(whatsappRaw)
  if (whatsapp && (whatsapp.length < 7 || whatsapp.length > 15)) {
    return { ok: false, error: 'WhatsApp number must contain 7 to 15 digits.' }
  }

  const breakfastHours = readBoundedString(body.breakfastHours, 40, '')
  if (breakfastHours === null) {
    return { ok: false, error: 'Breakfast hours must be 40 characters or fewer.' }
  }

  const checkoutHours = readBoundedString(body.checkoutHours, 40, '')
  if (checkoutHours === null) {
    return { ok: false, error: 'Checkout time must be 40 characters or fewer.' }
  }

  const googleReviewUrl = readBoundedString(body.googleReviewUrl, 300, '')
  if (googleReviewUrl === null || !isSafeHttpUrl(googleReviewUrl)) {
    return { ok: false, error: 'Google Review URL must start with https:// or http://.' }
  }

  const buttons = sanitizeButtons(body.buttons)
  if (buttons === null) {
    return { ok: false, error: `Quick request buttons must be an array of up to ${MAX_BUTTONS} items.` }
  }

  if (body.includeWifiQr !== undefined && typeof body.includeWifiQr !== 'boolean') {
    return { ok: false, error: 'includeWifiQr must be a boolean.' }
  }

  let pin: string | undefined
  if (options.requirePin) {
    if (typeof body.pin !== 'string' || !isValidPin(body.pin.trim())) {
      return { ok: false, error: 'Manager PIN must be 4 to 8 digits.' }
    }
    pin = body.pin.trim()
  }

  return {
    ok: true,
    pin,
    config: {
      hotelName,
      brandColor: brandColorRaw.toUpperCase(),
      logoDataUrl,
      wifiName,
      wifiPassword,
      whatsapp,
      breakfastHours,
      checkoutHours,
      googleReviewUrl,
      buttons,
      includeWifiQr: body.includeWifiQr === true,
    },
  }
}
