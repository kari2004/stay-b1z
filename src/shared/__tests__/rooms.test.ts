import { describe, expect, it } from 'vitest'
import { formatRoomLabel, parseRoomList } from '../rooms.ts'

describe('parseRoomList', () => {
  it('expands numeric ranges like 101-140', () => {
    const rooms = parseRoomList('101-140')
    expect(rooms).toHaveLength(40)
    expect(rooms[0]).toBe('101')
    expect(rooms[39]).toBe('140')
  })

  it('handles mixed lists, ranges, and newlines while deduplicating', () => {
    const rooms = parseRoomList('101, 102, Suite A\n102-104; suite b')
    expect(rooms).toEqual(['101', '102', 'Suite A', '103', '104', 'suite b'])
  })

  it('preserves zero-padding and expands reversed ranges ascending', () => {
    expect(parseRoomList('01-04')).toEqual(['01', '02', '03', '04'])
    expect(parseRoomList('105-102')).toEqual(['102', '103', '104', '105'])
  })

  it('expands matching prefixed ranges and keeps non-matching labels intact', () => {
    expect(parseRoomList('A1-A3, Villa-2')).toEqual(['A1', 'A2', 'A3', 'Villa-2'])
  })

  it('enforces the maxRooms cap', () => {
    expect(parseRoomList('1-500', 10)).toHaveLength(10)
  })
})

describe('formatRoomLabel', () => {
  it('adds Room prefix for bare numbers and preserves named suites', () => {
    expect(formatRoomLabel('204')).toBe('Room 204')
    expect(formatRoomLabel('Suite A')).toBe('Suite A')
    expect(formatRoomLabel('Penthouse 1')).toBe('Penthouse 1')
    expect(formatRoomLabel('')).toBe('Guest')
  })
})
