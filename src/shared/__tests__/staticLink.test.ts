import { describe, expect, it } from 'vitest'
import { buildStaticGuestUrl, decodeStaticGuestParams } from '../staticLink.ts'
import { DEFAULT_HOTEL_CONFIG, STATIC_URL_SOFT_LIMIT } from '../types.ts'

describe('staticLink', () => {
  it('round-trips compact static guest links', () => {
    const config = {
      ...DEFAULT_HOTEL_CONFIG,
      hotelName: 'Grand Oak',
      wifiName: 'OakWifi',
      wifiPassword: 'oak26',
      whatsapp: '+44 7700 900123',
      breakfastHours: '7-10',
      checkoutHours: '11',
      brandColor: '#1B2A4A',
      googleReviewUrl: 'https://g.page/r/grand-oak',
      buttons: [
        { id: '1', label: 'Towels' },
        { id: '2', label: 'Taxi' },
      ],
    }

    const built = buildStaticGuestUrl(config, '204', 'https://stay.b1z.app')
    const url = new URL(built.url)
    const decoded = decodeStaticGuestParams(url.search)

    expect(decoded.room).toBe('204')
    expect(decoded.config.hotelName).toBe('Grand Oak')
    expect(decoded.config.wifiName).toBe('OakWifi')
    expect(decoded.config.wifiPassword).toBe('oak26')
    expect(decoded.config.whatsapp).toBe('447700900123')
    expect(decoded.config.breakfastHours).toBe('7-10')
    expect(decoded.config.checkoutHours).toBe('11')
    expect(decoded.config.brandColor).toBe('#1B2A4A')
    expect(decoded.config.googleReviewUrl).toBe('https://g.page/r/grand-oak')
    expect(decoded.config.buttons.map((b) => b.label)).toEqual(['Towels', 'Taxi'])
  })

  it('flags links under the 110-char soft limit accurately', () => {
    const shortConfig = {
      ...DEFAULT_HOTEL_CONFIG,
      hotelName: 'Inn',
      wifiName: 'Inn',
      wifiPassword: 'hi',
      whatsapp: '447700900123',
      breakfastHours: '7-10',
      checkoutHours: '11',
      googleReviewUrl: '',
    }
    const built = buildStaticGuestUrl(shortConfig, '12', 'https://stay.b1z.app')
    expect(built.length).toBeLessThanOrEqual(STATIC_URL_SOFT_LIMIT)
    expect(built.isUnderLimit).toBe(true)
  })
})
