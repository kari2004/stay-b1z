const PIN_PATTERN = /^\d{4,8}$/

export function isValidPin(pin: string): boolean {
  return PIN_PATTERN.test(pin)
}

function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0')
  }
  return out
}

export function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return bytesToHex(bytes)
}

export async function hashPinWithSalt(pin: string, saltHex: string): Promise<string> {
  if (!isValidPin(pin)) {
    throw new Error('Manager PIN must be 4 to 8 digits.')
  }
  const encoded = new TextEncoder().encode(`${saltHex}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', encoded)
  return bytesToHex(new Uint8Array(digest))
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length)
  let diff = a.length ^ b.length
  for (let i = 0; i < maxLen; i += 1) {
    const codeA = i < a.length ? a.charCodeAt(i) : 0
    const codeB = i < b.length ? b.charCodeAt(i) : 0
    diff |= codeA ^ codeB
  }
  return diff === 0
}

export async function verifyPin(
  pin: string,
  saltHex: string,
  expectedHashHex: string,
): Promise<boolean> {
  if (!isValidPin(pin) || !saltHex || !expectedHashHex) {
    return false
  }
  const candidate = await hashPinWithSalt(pin, saltHex)
  return timingSafeEqualHex(candidate, expectedHashHex)
}
