export type WifiSecurity = 'WPA' | 'WEP' | 'nopass'

/**
 * Escapes special characters per the ZXing Wi-Fi QR specification.
 * Order matters: escape backslashes first.
 */
export function escapeWifiField(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/:/g, '\\:')
    .replace(/"/g, '\\"')
}

/**
 * Formats a standards-compliant Wi-Fi QR payload string:
 * WIFI:T:<auth>;S:<ssid>;P:<password>;[H:true;];
 */
export function formatWifiQrPayload(
  ssid: string,
  password: string,
  security?: WifiSecurity,
  hidden = false,
): string {
  const cleanSsid = ssid.trim()
  if (!cleanSsid) {
    return ''
  }

  const resolvedSecurity: WifiSecurity = security ?? (password.length > 0 ? 'WPA' : 'nopass')
  const parts = [`WIFI:T:${resolvedSecurity}`, `S:${escapeWifiField(cleanSsid)}`]

  if (resolvedSecurity !== 'nopass') {
    parts.push(`P:${escapeWifiField(password)}`)
  }

  if (hidden) {
    parts.push('H:true')
  }

  return `${parts.join(';')};;`
}
