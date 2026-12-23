import {
  DEFAULT_BRAND_COLOR,
  DEFAULT_BUTTONS,
  PUBLIC_ORIGIN,
  STATIC_URL_SOFT_LIMIT,
  type HotelConfig,
  type QuickAction,
} from './types.ts'
import { isSafeHttpUrl, isValidHexColor } from './validation.ts'
import { sanitizeWhatsAppNumber } from './whatsapp.ts'

const DEFAULT_LABELS_KEY = DEFAULT_BUTTONS.map((b) => b.label).join('|')

export interface StaticLinkResult {
  url: string
  pathAndQuery: string
  length: number
  isUnderLimit: boolean
}

export function encodeStaticGuestParams(config: HotelConfig, room: string): string {
  const params = new URLSearchParams()
  const cleanRoom = room.trim()
  if (cleanRoom) params.set('r', cleanRoom)
  if (config.hotelName.trim()) params.set('n', config.hotelName.trim())
  if (config.wifiName.trim()) params.set('s', config.wifiName.trim())
  if (config.wifiPassword.trim()) params.set('p', config.wifiPassword.trim())

  const digits = sanitizeWhatsAppNumber(config.whatsapp)
  if (digits) params.set('w', digits)

  if (config.breakfastHours.trim()) params.set('b', config.breakfastHours.trim())
  if (config.checkoutHours.trim()) params.set('o', config.checkoutHours.trim())

  const color = config.brandColor.trim().toUpperCase()
  if (isValidHexColor(color) && color !== DEFAULT_BRAND_COLOR.toUpperCase()) {
    params.set('c', color.slice(1))
  }

  if (config.googleReviewUrl.trim() && isSafeHttpUrl(config.googleReviewUrl)) {
    params.set('g', config.googleReviewUrl.trim())
  }

  const labels = config.buttons.map((b) => b.label.trim()).filter(Boolean)
  const labelsKey = labels.join('|')
  if (labels.length > 0 && labelsKey !== DEFAULT_LABELS_KEY) {
    params.set('a', labelsKey)
  }

  return params.toString()
}

export function buildStaticGuestUrl(
  config: HotelConfig,
  room: string,
  origin: string = PUBLIC_ORIGIN,
): StaticLinkResult {
  const query = encodeStaticGuestParams(config, room)
  const pathAndQuery = query ? `/g?${query}` : '/g'
  const cleanOrigin = origin.replace(/\/+$/, '')
  const url = `${cleanOrigin}${pathAndQuery}`
  return {
    url,
    pathAndQuery,
    length: url.length,
    isUnderLimit: url.length <= STATIC_URL_SOFT_LIMIT,
  }
}

export function decodeStaticGuestParams(search: string): {
  room: string
  config: HotelConfig
} {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const rawColor = params.get('c')?.trim() ?? ''
  const candidateColor = rawColor ? `#${rawColor.replace(/^#/, '')}` : DEFAULT_BRAND_COLOR
  const rawReview = params.get('g')?.trim() ?? ''
  const rawActions = params.get('a')?.trim() ?? ''

  let buttons: QuickAction[] = DEFAULT_BUTTONS.map((btn) => ({ ...btn }))
  if (rawActions) {
    const parsed = rawActions
      .split('|')
      .map((label) => label.trim())
      .filter(Boolean)
      .slice(0, 12)
      .map((label, idx) => ({ id: `s-${idx + 1}`, label }))
    if (parsed.length > 0) {
      buttons = parsed
    }
  }

  return {
    room: params.get('r')?.trim() ?? '',
    config: {
      hotelName: params.get('n')?.trim() || 'Hotel Concierge',
      brandColor: isValidHexColor(candidateColor) ? candidateColor.toUpperCase() : DEFAULT_BRAND_COLOR,
      logoDataUrl: '',
      wifiName: params.get('s')?.trim() ?? '',
      wifiPassword: params.get('p')?.trim() ?? '',
      whatsapp: sanitizeWhatsAppNumber(params.get('w') ?? ''),
      breakfastHours: params.get('b')?.trim() ?? '',
      checkoutHours: params.get('o')?.trim() ?? '',
      googleReviewUrl: isSafeHttpUrl(rawReview) ? rawReview : '',
      buttons,
      includeWifiQr: false,
    },
  }
}
