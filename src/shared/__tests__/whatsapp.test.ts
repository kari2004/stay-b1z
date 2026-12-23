import { describe, expect, it } from 'vitest'
import { buildWhatsAppUrl, sanitizeWhatsAppNumber } from '../whatsapp.ts'

describe('sanitizeWhatsAppNumber', () => {
  it('strips +, spaces, dashes, parentheses, and dots', () => {
    expect(sanitizeWhatsAppNumber('+44 (0) 7700-900.123')).toBe('4407700900123')
    expect(sanitizeWhatsAppNumber('  +1 415-555-0199 ')).toBe('14155550199')
    expect(sanitizeWhatsAppNumber('')).toBe('')
  })
})

describe('buildWhatsAppUrl', () => {
  it('builds a properly encoded wa.me URL with room tag and request label', () => {
    const url = buildWhatsAppUrl('+44 7700-900 123', '204', 'Extra Towels & Water')
    expect(url).toBe(
      `https://wa.me/447700900123?text=${encodeURIComponent('[Room 204] Request: Extra Towels & Water')}`,
    )
  })

  it('returns empty string when phone has no digits', () => {
    expect(buildWhatsAppUrl('---', '101', 'Extra Towels')).toBe('')
  })
})
