/**
 * Strips "+", spaces, dashes, parentheses, dots, and any other non-digit chars.
 */
export function sanitizeWhatsAppNumber(raw: string): string {
  return raw.replace(/\D/g, '')
}

/**
 * Builds a wa.me link pre-filled with "[Room {room}] Request: {label}".
 * Returns an empty string when the phone number has no digits.
 */
export function buildWhatsAppUrl(phone: string, room: string, label: string): string {
  const digits = sanitizeWhatsAppNumber(phone)
  if (!digits) {
    return ''
  }

  const cleanRoom = room.trim() || 'Guest'
  const cleanLabel = label.trim() || 'Assistance'
  const message = `[Room ${cleanRoom}] Request: ${cleanLabel}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}
