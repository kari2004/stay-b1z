import { describe, expect, it } from 'vitest'
import { DEFAULT_HOTEL_CONFIG, MAX_LOGO_DATA_URL_BYTES } from '../types.ts'
import { isValidLogoDataUrl, isValidSlug, normalizeSlug, validateHotelPayload } from '../validation.ts'

describe('validation', () => {
  it('validates and normalizes hotel slugs', () => {
    expect(normalizeSlug('  Sapphire House!  ')).toBe('sapphire-house')
    expect(isValidSlug('sapphire')).toBe(true)
    expect(isValidSlug('hotel-101')).toBe(true)
    expect(isValidSlug('a')).toBe(false)
    expect(isValidSlug('-bad')).toBe(false)
    expect(isValidSlug('bad_slug')).toBe(false)
  })

  it('enforces compressed logo size cap <= 150 KB', () => {
    expect(isValidLogoDataUrl('')).toBe(true)
    expect(isValidLogoDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
    expect(isValidLogoDataUrl('https://evil.example/logo.png')).toBe(false)
    const oversized = `data:image/png;base64,${'A'.repeat(MAX_LOGO_DATA_URL_BYTES)}`
    expect(isValidLogoDataUrl(oversized)).toBe(false)
  })

  it('validates hotel payloads and strips unsafe fields', () => {
    const valid = validateHotelPayload(
      { ...DEFAULT_HOTEL_CONFIG, whatsapp: '+44 7700-900 123', pin: '2468' },
      { requirePin: true },
    )
    expect(valid.ok).toBe(true)
    if (valid.ok) {
      expect(valid.config.whatsapp).toBe('447700900123')
      expect(valid.pin).toBe('2468')
    }

    const badPin = validateHotelPayload(
      { ...DEFAULT_HOTEL_CONFIG, pin: '12' },
      { requirePin: true },
    )
    expect(badPin.ok).toBe(false)

    const badReview = validateHotelPayload(
      { ...DEFAULT_HOTEL_CONFIG, googleReviewUrl: 'javascript:alert(1)', pin: '1234' },
      { requirePin: true },
    )
    expect(badReview.ok).toBe(false)
  })
})
