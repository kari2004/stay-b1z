export interface QuickAction {
  id: string
  label: string
}

export interface HotelConfig {
  hotelName: string
  brandColor: string
  logoDataUrl: string
  wifiName: string
  wifiPassword: string
  whatsapp: string
  breakfastHours: string
  checkoutHours: string
  googleReviewUrl: string
  buttons: QuickAction[]
  includeWifiQr: boolean
}

export type LinkMode = 'live' | 'static'

export interface StudioDraft extends HotelConfig {
  roomsInput: string
  linkMode: LinkMode
  slug: string
}

export interface PublicHotelRecord extends HotelConfig {
  slug: string
  updatedAt: string
}

export interface StoredHotelRecord extends PublicHotelRecord {
  pinSalt: string
  pinHash: string
  createdAt: string
}

export const PUBLIC_ORIGIN = 'https://stay.b1z.app'
export const DRAFT_STORAGE_KEY = 'stay_b1z_draft_v1'
export const MAX_LOGO_DATA_URL_BYTES = 150 * 1024
export const MAX_REQUEST_BODY_BYTES = 260 * 1024
export const MAX_ROOMS = 1000
export const MAX_BUTTONS = 12
export const STATIC_URL_SOFT_LIMIT = 110
export const DEFAULT_BRAND_COLOR = '#1E3A34'

export const BRAND_COLOR_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Heritage Green', hex: '#1E3A34' },
  { name: 'Midnight Navy', hex: '#1B2A4A' },
  { name: 'Espresso', hex: '#3B2820' },
  { name: 'Burgundy', hex: '#5A1F2B' },
  { name: 'Obsidian', hex: '#1F1F1E' },
  { name: 'Slate Teal', hex: '#224957' },
]

export const DEFAULT_BUTTONS: QuickAction[] = [
  { id: 'towels', label: 'Extra Towels' },
  { id: 'clean', label: 'Clean My Room' },
  { id: 'dining', label: 'Room Service Menu' },
  { id: 'water', label: 'Extra Water' },
  { id: 'late-checkout', label: 'Late Checkout' },
]

export const DEFAULT_HOTEL_CONFIG: HotelConfig = {
  hotelName: 'The Sapphire House',
  brandColor: DEFAULT_BRAND_COLOR,
  logoDataUrl: '',
  wifiName: 'Sapphire_Guest',
  wifiPassword: 'welcome2026',
  whatsapp: '447700900123',
  breakfastHours: '07:00 – 10:30',
  checkoutHours: '11:00',
  googleReviewUrl: '',
  buttons: DEFAULT_BUTTONS.map((btn) => ({ ...btn })),
  includeWifiQr: false,
}

export const DEFAULT_STUDIO_DRAFT: StudioDraft = {
  ...DEFAULT_HOTEL_CONFIG,
  buttons: DEFAULT_BUTTONS.map((btn) => ({ ...btn })),
  roomsInput: '101-120, Suite A',
  linkMode: 'live',
  slug: 'sapphire',
}

export function stripPrivateFields(record: StoredHotelRecord): PublicHotelRecord {
  const {
    slug,
    hotelName,
    brandColor,
    logoDataUrl,
    wifiName,
    wifiPassword,
    whatsapp,
    breakfastHours,
    checkoutHours,
    googleReviewUrl,
    buttons,
    includeWifiQr,
    updatedAt,
  } = record

  return {
    slug,
    hotelName,
    brandColor,
    logoDataUrl,
    wifiName,
    wifiPassword,
    whatsapp,
    breakfastHours,
    checkoutHours,
    googleReviewUrl,
    buttons,
    includeWifiQr,
    updatedAt,
  }
}
