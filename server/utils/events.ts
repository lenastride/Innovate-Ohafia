export type EventType = 'cohort' | 'meetup' | 'conference' | 'other'

export type PublicEvent = {
  id: string
  title: string
  description: string
  fullDescription: string
  image: string
  imageAlt: string
  date: string
  time: string
  location: string
  organizer: string
  eventType: EventType
  registrationEnabled: boolean
  registrationCapacity: number | null
  registrationDeadline: string | null
}

export type EventRow = {
  id: string
  title: string
  description: string
  full_description: string | null
  image: string | null
  image_alt: string | null
  event_date: string | null
  event_time: string | null
  location: string | null
  organizer: string | null
  event_type: string | null
  registration_enabled: boolean | null
  registration_capacity: number | null
  registration_deadline: string | null
  published: boolean
  sort_order: number
}

const FALLBACK_IMAGE = '/about_page_hero.png'

function mapEvent(row: EventRow): PublicEvent {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    fullDescription: row.full_description?.trim() || row.description,
    image: row.image?.trim() || FALLBACK_IMAGE,
    imageAlt: row.image_alt?.trim() || row.title,
    date: row.event_date?.trim() || '',
    time: row.event_time?.trim() || '',
    location: row.location?.trim() || '',
    organizer: row.organizer?.trim() || 'Innovate Ohafia',
    eventType: (row.event_type as EventType | null) || 'conference',
    registrationEnabled: Boolean(row.registration_enabled),
    registrationCapacity: row.registration_capacity ?? null,
    registrationDeadline: row.registration_deadline,
  }
}

function supabaseHeaders(supabaseKey: string): Record<string, string> {
  const headers: Record<string, string> = { apikey: supabaseKey }
  if (!supabaseKey.startsWith('sb_publishable_') && !supabaseKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${supabaseKey}`
  }
  return headers
}

/** Reads one raw event row (including drafts) for server-side registration checks. */
export async function fetchEventRow(id: string): Promise<EventRow | null> {
  const config = useRuntimeConfig()
  const { supabaseUrl, supabaseServiceRoleKey } = config

  if (!supabaseUrl || !supabaseServiceRoleKey) return null

  const url = new URL('/rest/v1/events', supabaseUrl)
  url.searchParams.set('select', '*')
  url.searchParams.set('id', `eq.${id}`)
  url.searchParams.set('limit', '1')

  const response = await fetch(url, { headers: supabaseHeaders(supabaseServiceRoleKey) })
  if (!response.ok) {
    console.error('[events] Supabase event lookup failed', response.status, await response.text())
    return null
  }

  const rows = (await response.json()) as EventRow[]
  return Array.isArray(rows) && rows.length ? rows[0] : null
}

/** Counts registrations for an event (used to enforce capacity). */
export async function countEventRegistrations(id: string): Promise<number> {
  const config = useRuntimeConfig()
  const { supabaseUrl, supabaseServiceRoleKey, eventRegistrationsTable } = config

  if (!supabaseUrl || !supabaseServiceRoleKey) return 0

  const tableName = eventRegistrationsTable || 'event_registrations'
  const url = new URL(`/rest/v1/${encodeURIComponent(tableName)}`, supabaseUrl)
  url.searchParams.set('select', 'id')
  url.searchParams.set('event_id', `eq.${id}`)
  url.searchParams.set('status', 'neq.cancelled')

  const response = await fetch(url, {
    headers: { ...supabaseHeaders(supabaseServiceRoleKey), Prefer: 'count=exact' },
  })
  if (!response.ok) {
    console.error('[events] Supabase registration count failed', response.status, await response.text())
    return 0
  }

  const range = response.headers.get('content-range') || ''
  const total = Number(range.split('/')[1])
  return Number.isFinite(total) ? total : 0
}

/**
 * Reads published events from Supabase. Returns an empty list when Supabase is
 * not configured or the request fails, so the website can fall back to the
 * built-in event content.
 */
export async function fetchPublishedEvents(
  filters: Record<string, string> = {},
): Promise<PublicEvent[]> {
  const config = useRuntimeConfig()
  const supabaseUrl = config.supabaseUrl
  const supabaseServiceRoleKey = config.supabaseServiceRoleKey

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    return []
  }

  try {
    const url = new URL('/rest/v1/events', supabaseUrl)
    url.searchParams.set('select', '*')
    url.searchParams.set('published', 'eq.true')
    url.searchParams.set('order', 'sort_order.asc,created_at.desc')

    for (const [key, value] of Object.entries(filters)) {
      url.searchParams.set(key, value)
    }

    const response = await fetch(url, { headers: supabaseHeaders(supabaseServiceRoleKey) })

    if (!response.ok) {
      console.error('[events] Supabase request failed', response.status, await response.text())
      return []
    }

    const rows = (await response.json()) as EventRow[]
    return Array.isArray(rows) ? rows.map(mapEvent) : []
  } catch (error) {
    console.error('[events] Supabase request error', error)
    return []
  }
}
