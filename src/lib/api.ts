import type { HotelConfig, PublicHotelRecord } from '../shared/types.ts'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: unknown }
    if (typeof data.error === 'string' && data.error.trim()) {
      return data.error
    }
  } catch {
    // Ignore non-JSON error body
  }
  return fallback
}

export async function fetchHotel(slug: string): Promise<PublicHotelRecord> {
  const response = await fetch(`/api/hotel/${encodeURIComponent(slug)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    const message = await readErrorMessage(
      response,
      response.status === 404 ? 'Hotel link not found.' : 'Failed to load hotel configuration.',
    )
    throw new ApiError(message, response.status)
  }

  const data = (await response.json()) as { hotel: PublicHotelRecord }
  return data.hotel
}

export async function saveHotel(
  slug: string,
  config: HotelConfig,
  pin: string,
): Promise<{ hotel: PublicHotelRecord; mode: 'created' | 'updated' }> {
  const response = await fetch(`/api/hotel/${encodeURIComponent(slug)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ ...config, pin }),
  })

  if (!response.ok) {
    const message = await readErrorMessage(response, 'Failed to save hotel configuration.')
    throw new ApiError(message, response.status)
  }

  return (await response.json()) as { hotel: PublicHotelRecord; mode: 'created' | 'updated' }
}
