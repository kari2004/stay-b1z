import { MAX_ROOMS } from './types.ts'

const RANGE_PATTERN = /^([A-Za-z]*)(\d+)\s*[-–—]\s*([A-Za-z]*)(\d+)$/

/**
 * Parses room lists/ranges such as "101-140", "101, 102, Suite A", or "A01-A05".
 * Preserves first-seen order, deduplicates entries, and caps output at maxRooms.
 */
export function parseRoomList(input: string, maxRooms: number = MAX_ROOMS): string[] {
  const seen = new Set<string>()
  const rooms: string[] = []

  const pushRoom = (value: string) => {
    const clean = value.trim()
    if (!clean || seen.has(clean) || rooms.length >= maxRooms) {
      return
    }
    seen.add(clean)
    rooms.push(clean)
  }

  const tokens = input
    .split(/[\n,;]+/)
    .map((part) => part.trim())
    .filter(Boolean)

  for (const token of tokens) {
    if (rooms.length >= maxRooms) {
      break
    }

    const match = RANGE_PATTERN.exec(token)
    if (match && match[1].toLowerCase() === match[3].toLowerCase()) {
      const prefix = match[1]
      const startStr = match[2]
      const endStr = match[4]
      const startNum = Number.parseInt(startStr, 10)
      const endNum = Number.parseInt(endStr, 10)

      if (Number.isFinite(startNum) && Number.isFinite(endNum)) {
        const low = Math.min(startNum, endNum)
        const high = Math.max(startNum, endNum)
        const padWidth =
          startStr.startsWith('0') || endStr.startsWith('0')
            ? Math.max(startStr.length, endStr.length)
            : 0

        for (let n = low; n <= high && rooms.length < maxRooms; n += 1) {
          const numText = padWidth > 0 ? String(n).padStart(padWidth, '0') : String(n)
          pushRoom(`${prefix}${numText}`)
        }
        continue
      }
    }

    pushRoom(token)
  }

  return rooms
}

export function formatRoomLabel(room: string): string {
  const clean = room.trim()
  if (!clean) {
    return 'Guest'
  }
  if (/^(room|suite|villa|cabin|apt|apartment|penthouse|loft)\b/i.test(clean)) {
    return clean
  }
  return `Room ${clean}`
}
