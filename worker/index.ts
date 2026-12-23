import { generateSaltHex, hashPinWithSalt, verifyPin } from '../src/shared/pin.ts'
import {
  MAX_REQUEST_BODY_BYTES,
  stripPrivateFields,
  type StoredHotelRecord,
} from '../src/shared/types.ts'
import { isValidSlug, validateHotelPayload } from '../src/shared/validation.ts'

export interface Env {
  STAY_KV: KVNamespace
}

const API_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: API_HEADERS,
  })
}

function kvKey(slug: string): string {
  return `hotel:${slug}`
}

async function handleGetHotel(slug: string, env: Env): Promise<Response> {
  if (!isValidSlug(slug)) {
    return jsonResponse(
      { error: 'Invalid slug. Use 2-50 lowercase letters, numbers, or hyphens.' },
      400,
    )
  }

  const existing = await env.STAY_KV.get<StoredHotelRecord>(kvKey(slug), 'json')
  if (!existing) {
    return jsonResponse({ error: 'Hotel not found.' }, 404)
  }

  return jsonResponse({ hotel: stripPrivateFields(existing) }, 200)
}

async function handlePostHotel(slug: string, request: Request, env: Env): Promise<Response> {
  if (!isValidSlug(slug)) {
    return jsonResponse(
      { error: 'Invalid slug. Use 2-50 lowercase letters, numbers, or hyphens.' },
      400,
    )
  }

  const declaredLength = request.headers.get('Content-Length')
  if (declaredLength && Number(declaredLength) > MAX_REQUEST_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload is too large (max 260 KB).' }, 413)
  }

  let rawText: string
  try {
    rawText = await request.text()
  } catch {
    return jsonResponse({ error: 'Unable to read request body.' }, 400)
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_REQUEST_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload is too large (max 260 KB).' }, 413)
  }

  let parsedBody: unknown
  try {
    parsedBody = JSON.parse(rawText)
  } catch {
    return jsonResponse({ error: 'Request body must be valid JSON.' }, 400)
  }

  const validation = validateHotelPayload(parsedBody, { requirePin: true })
  if (!validation.ok || !validation.pin) {
    return jsonResponse({ error: validation.ok ? 'Manager PIN is required.' : validation.error }, 400)
  }

  const existing = await env.STAY_KV.get<StoredHotelRecord>(kvKey(slug), 'json')
  const now = new Date().toISOString()

  if (existing) {
    const pinMatches = await verifyPin(validation.pin, existing.pinSalt, existing.pinHash)
    if (!pinMatches) {
      return jsonResponse({ error: 'Incorrect Manager PIN for this hotel link.' }, 403)
    }

    const updated: StoredHotelRecord = {
      ...validation.config,
      slug,
      pinSalt: existing.pinSalt,
      pinHash: existing.pinHash,
      createdAt: existing.createdAt,
      updatedAt: now,
    }

    await env.STAY_KV.put(kvKey(slug), JSON.stringify(updated))
    return jsonResponse({ hotel: stripPrivateFields(updated), mode: 'updated' }, 200)
  }

  const pinSalt = generateSaltHex(16)
  const pinHash = await hashPinWithSalt(validation.pin, pinSalt)

  const created: StoredHotelRecord = {
    ...validation.config,
    slug,
    pinSalt,
    pinHash,
    createdAt: now,
    updatedAt: now,
  }

  await env.STAY_KV.put(kvKey(slug), JSON.stringify(created))
  return jsonResponse({ hotel: stripPrivateFields(created), mode: 'created' }, 201)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const match = /^\/api\/hotel\/([^/]+)$/.exec(url.pathname)

    if (!match) {
      if (url.pathname.startsWith('/api/')) {
        return jsonResponse({ error: 'Not found.' }, 404)
      }
      return new Response('Not found', { status: 404 })
    }

    let slug: string
    try {
      slug = decodeURIComponent(match[1]).toLowerCase()
    } catch {
      return jsonResponse({ error: 'Malformed hotel slug.' }, 400)
    }

    if (request.method === 'GET') {
      return handleGetHotel(slug, env)
    }

    if (request.method === 'POST') {
      return handlePostHotel(slug, request, env)
    }

    return jsonResponse({ error: 'Method not allowed.' }, 405)
  },
} satisfies ExportedHandler<Env>
