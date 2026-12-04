import { countEventRegistrations, fetchEventRow } from '../../../utils/events'

type RegistrationRequest = {
  fullName?: string
  email?: string
  phoneNumber?: string
  organization?: string
  role?: string
  notes?: string
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[\d\s+()-]*$/
const escapeHtml = (value: string) => value.replace(/[&<>'"]/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&quot;',
}[character] as string))

function supabaseHeaders(supabaseKey: string): Record<string, string> {
  const headers: Record<string, string> = { apikey: supabaseKey }
  if (!supabaseKey.startsWith('sb_publishable_') && !supabaseKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${supabaseKey}`
  }
  return headers
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  if (!id || !uuidPattern.test(id)) {
    throw createError({ statusCode: 404, statusMessage: 'Event not found' })
  }

  const body = await readBody<RegistrationRequest>(event)
  const fullName = body.fullName?.trim()
  const email = body.email?.trim().toLowerCase()
  const phoneNumber = body.phoneNumber?.trim()
  const organization = body.organization?.trim()
  const role = body.role?.trim()
  const notes = body.notes?.trim()

  if (
    !fullName || fullName.length > 120 ||
    !email || email.length > 254 || !emailPattern.test(email) ||
    (phoneNumber && (phoneNumber.length > 25 || !phonePattern.test(phoneNumber))) ||
    (organization && organization.length > 160) ||
    (role && role.length > 120) ||
    (notes && notes.length > 1000)
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Please provide a valid name, email address, and phone number.' })
  }

  const eventRow = await fetchEventRow(id)

  if (!eventRow || !eventRow.published) {
    throw createError({ statusCode: 404, statusMessage: 'Event not found' })
  }

  if (!eventRow.registration_enabled) {
    throw createError({ statusCode: 403, statusMessage: 'Registration is not open for this event.' })
  }

  if (eventRow.registration_deadline && new Date(eventRow.registration_deadline).getTime() < Date.now()) {
    throw createError({ statusCode: 403, statusMessage: 'Registration for this event has closed.' })
  }

  const config = useRuntimeConfig()
  const { supabaseUrl, supabaseServiceRoleKey, eventRegistrationsTable } = config

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw createError({ statusCode: 503, statusMessage: 'Event registrations are not configured yet. Please try again later.' })
  }

  const tableName = eventRegistrationsTable || 'event_registrations'
  const headers = supabaseHeaders(supabaseServiceRoleKey)

  const existingUrl = new URL(`/rest/v1/${encodeURIComponent(tableName)}`, supabaseUrl)
  existingUrl.searchParams.set('select', 'id,status')
  existingUrl.searchParams.set('event_id', `eq.${id}`)
  existingUrl.searchParams.set('email', `eq.${email}`)
  existingUrl.searchParams.set('limit', '1')

  const existingResponse = await fetch(existingUrl, { headers })
  if (!existingResponse.ok) {
    console.error('[event-register] lookup failed', existingResponse.status, await existingResponse.text())
    throw createError({ statusCode: 502, statusMessage: 'We could not check your registration. Please try again.' })
  }

  const existingRows = (await existingResponse.json()) as Array<{ id: string; status: string }>
  const alreadyRegistered = existingRows.length > 0

  if (!alreadyRegistered && eventRow.registration_capacity) {
    const count = await countEventRegistrations(id)
    if (count >= eventRow.registration_capacity) {
      throw createError({ statusCode: 409, statusMessage: 'This event is full. Please contact us to join the waitlist.' })
    }
  }

  const registerUrl = new URL(`/rest/v1/${encodeURIComponent(tableName)}`, supabaseUrl)
  registerUrl.searchParams.set('on_conflict', 'event_id,email')

  const response = await fetch(registerUrl, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      event_id: id,
      full_name: fullName,
      email,
      phone: phoneNumber || null,
      organization: organization || null,
      role: role || null,
      notes: notes || null,
      source: 'website',
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    console.error('[event-register] failed to save registration', response.status, errorBody)
    throw createError({ statusCode: 502, statusMessage: 'We could not save your registration. Please try again.' })
  }

  let emailNotice = ''
  const emailFrom = config.communityWelcomeFrom || config.contactFromEmail

  if (config.resendApiKey && emailFrom) {
    const logoUrl = `${String(config.public.siteUrl).replace(/\/+$/, '')}/favicon.png`
    const safeName = escapeHtml(fullName)
    const safeTitle = escapeHtml(eventRow.title)
    const safeDate = escapeHtml(eventRow.event_date?.trim() || '')
    const safeTime = escapeHtml(eventRow.event_time?.trim() || '')
    const safeLocation = escapeHtml(eventRow.location?.trim() || '')
    const eventDetails = [safeDate, safeTime, safeLocation].filter(Boolean).join(' · ')

    try {
      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: emailFrom,
          to: [email],
          subject: `You're registered for ${eventRow.title}`,
          text: `Hello ${fullName},\n\nYour place for ${eventRow.title} is confirmed. ${eventDetails ? `Event details: ${eventDetails}. ` : ''}We look forward to welcoming you.\n\nWarmly,\nInnovate Ohafia`,
          html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f7fb;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fb;padding:12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:20px;overflow:hidden;">
          <tr><td style="background:#004873;padding:24px 20px;text-align:center;color:#ffffff;">
            <img src="${logoUrl}" width="56" height="56" alt="Innovate Ohafia" style="display:block;width:56px;height:56px;margin:0 auto 16px;border-radius:14px;">
            <p style="margin:0;color:#ffb3b3;font-size:13px;letter-spacing:.14em;text-transform:uppercase;">Registration confirmed</p>
            <h1 style="margin:12px 0 0;font-size:30px;line-height:1.15;">You're on the list</h1>
          </td></tr>
          <tr><td style="padding:24px 22px;">
            <p style="margin:0 0 14px;font-size:16px;line-height:1.7;">Hello ${safeName},</p>
            <p style="margin:0 0 18px;font-size:16px;line-height:1.7;">Your place for <strong>${safeTitle}</strong> is confirmed. We look forward to welcoming you.</p>
            ${eventDetails ? `<p style="margin:0;padding:14px 16px;background:#f8fafc;border-left:4px solid #D90000;font-size:14px;line-height:1.7;color:#334155;">${eventDetails}</p>` : ''}
            <p style="margin:22px 0 0;color:#475569;font-size:14px;line-height:1.7;">Warmly,<br><strong>Innovate Ohafia</strong></p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
        }),
      })

      if (!emailResponse.ok) {
        console.error('[event-register] failed to send confirmation email', emailResponse.status, await emailResponse.text())
        emailNotice = 'Your registration was saved, but we could not send the confirmation email.'
      }
    } catch (error) {
      console.error('[event-register] confirmation email request failed', error)
      emailNotice = 'Your registration was saved, but we could not send the confirmation email.'
    }
  }

  return { success: true, alreadyRegistered, emailNotice }
})
