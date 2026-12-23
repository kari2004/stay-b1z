import { describe, expect, it } from 'vitest'
import { escapeWifiField, formatWifiQrPayload } from '../wifi.ts'

describe('escapeWifiField', () => {
  it('escapes backslash, semicolon, comma, colon, and double quote', () => {
    expect(escapeWifiField('a\\b;c,d:e"f')).toBe('a\\\\b\\;c\\,d\\:e\\"f')
  })
})

describe('formatWifiQrPayload', () => {
  it('formats WPA networks with escaped SSID and password', () => {
    expect(formatWifiQrPayload('Hotel;VIP', 'p@ss:word,1\\2')).toBe(
      'WIFI:T:WPA;S:Hotel\\;VIP;P:p@ss\\:word\\,1\\\\2;;',
    )
  })

  it('uses nopass when password is empty', () => {
    expect(formatWifiQrPayload('Lobby_Free', '')).toBe('WIFI:T:nopass;S:Lobby_Free;;')
  })

  it('supports hidden flag and explicit WEP', () => {
    expect(formatWifiQrPayload('StaffNet', 'secret', 'WEP', true)).toBe(
      'WIFI:T:WEP;S:StaffNet;P:secret;H:true;;',
    )
  })

  it('returns empty string for empty SSID', () => {
    expect(formatWifiQrPayload('   ', 'abc')).toBe('')
  })
})
