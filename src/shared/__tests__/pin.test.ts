import { describe, expect, it } from 'vitest'
import {
  generateSaltHex,
  hashPinWithSalt,
  isValidPin,
  timingSafeEqualHex,
  verifyPin,
} from '../pin.ts'

describe('PIN helpers', () => {
  it('accepts only 4 to 8 digit numeric PINs', () => {
    expect(isValidPin('1234')).toBe(true)
    expect(isValidPin('12345678')).toBe(true)
    expect(isValidPin('123')).toBe(false)
    expect(isValidPin('123456789')).toBe(false)
    expect(isValidPin('12ab')).toBe(false)
  })

  it('hashes with salt using SHA-256 and verifies correctly', async () => {
    const salt1 = generateSaltHex(16)
    const salt2 = generateSaltHex(16)
    expect(salt1).toMatch(/^[0-9a-f]{32}$/)
    expect(salt1).not.toBe(salt2)

    const hash1 = await hashPinWithSalt('2468', salt1)
    const hash2 = await hashPinWithSalt('2468', salt2)
    expect(hash1).toMatch(/^[0-9a-f]{64}$/)
    expect(hash1).not.toBe(hash2)

    expect(await verifyPin('2468', salt1, hash1)).toBe(true)
    expect(await verifyPin('9999', salt1, hash1)).toBe(false)
    expect(await verifyPin('2468', salt2, hash1)).toBe(false)
    expect(await verifyPin('ab', salt1, hash1)).toBe(false)
  })

  it('compares hex strings in constant time', () => {
    expect(timingSafeEqualHex('abcd', 'abcd')).toBe(true)
    expect(timingSafeEqualHex('abcd', 'abce')).toBe(false)
    expect(timingSafeEqualHex('abc', 'abcd')).toBe(false)
  })
})
