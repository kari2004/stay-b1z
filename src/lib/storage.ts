import {
  DEFAULT_BRAND_COLOR,
  DEFAULT_BUTTONS,
  DEFAULT_STUDIO_DRAFT,
  DRAFT_STORAGE_KEY,
  type LinkMode,
  type StudioDraft,
} from '../shared/types.ts'
import { isSafeHttpUrl, isValidHexColor, isValidLogoDataUrl, normalizeSlug } from '../shared/validation.ts'
import { sanitizeWhatsAppNumber } from '../shared/whatsapp.ts'

function coerceDraft(raw: unknown): StudioDraft {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...DEFAULT_STUDIO_DRAFT,
      buttons: DEFAULT_BUTTONS.map((btn) => ({ ...btn })),
    }
  }

  const obj = raw as Record<string, unknown>
  const str = (key: string, fallback: string) =>
    typeof obj[key] === 'string' ? (obj[key] as string) : fallback

  const rawBrandColor = str('brandColor', DEFAULT_BRAND_COLOR)
  const rawLogo = str('logoDataUrl', '')
  const rawReview = str('googleReviewUrl', '')
  const linkMode: LinkMode = obj.linkMode === 'static' ? 'static' : 'live'

  const buttons = Array.isArray(obj.buttons)
    ? obj.buttons
        .filter((item): item is { id?: unknown; label?: unknown } => Boolean(item && typeof item === 'object'))
        .slice(0, 12)
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `btn-${idx + 1}`,
          label: typeof item.label === 'string' ? item.label : '',
        }))
    : DEFAULT_BUTTONS.map((btn) => ({ ...btn }))

  return {
    hotelName: str('hotelName', DEFAULT_STUDIO_DRAFT.hotelName),
    brandColor: isValidHexColor(rawBrandColor) ? rawBrandColor.toUpperCase() : DEFAULT_BRAND_COLOR,
    logoDataUrl: isValidLogoDataUrl(rawLogo) ? rawLogo : '',
    wifiName: str('wifiName', DEFAULT_STUDIO_DRAFT.wifiName),
    wifiPassword: str('wifiPassword', DEFAULT_STUDIO_DRAFT.wifiPassword),
    whatsapp: sanitizeWhatsAppNumber(str('whatsapp', DEFAULT_STUDIO_DRAFT.whatsapp)),
    breakfastHours: str('breakfastHours', DEFAULT_STUDIO_DRAFT.breakfastHours),
    checkoutHours: str('checkoutHours', DEFAULT_STUDIO_DRAFT.checkoutHours),
    googleReviewUrl: isSafeHttpUrl(rawReview) ? rawReview : '',
    buttons,
    includeWifiQr: obj.includeWifiQr === true,
    roomsInput: str('roomsInput', DEFAULT_STUDIO_DRAFT.roomsInput),
    linkMode,
    slug: normalizeSlug(str('slug', DEFAULT_STUDIO_DRAFT.slug)),
  }
}

export function loadStudioDraft(): StudioDraft {
  try {
    const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!saved) {
      return coerceDraft(null)
    }
    return coerceDraft(JSON.parse(saved))
  } catch {
    return coerceDraft(null)
  }
}

export function saveStudioDraft(draft: StudioDraft): void {
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Ignore quota / privacy mode storage errors
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportDraftJson(draft: StudioDraft): void {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    draft,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const slugPart = normalizeSlug(draft.slug || draft.hotelName) || 'hotel'
  downloadBlob(blob, `stay-b1z-${slugPart}-backup.json`)
}

export function parseImportedDraftJson(rawText: string): StudioDraft {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    throw new Error('The selected file is not valid JSON.')
  }

  if (parsed && typeof parsed === 'object' && 'draft' in parsed) {
    return coerceDraft((parsed as { draft: unknown }).draft)
  }
  return coerceDraft(parsed)
}
