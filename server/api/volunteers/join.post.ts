type VolunteerRequest = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  interest?: string;
  availability?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[\d\s+()-]+$/;
const escapeHtml = (value: string) => value.replace(/[&<>'"]/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&quot;',
}[character] as string));

export default defineEventHandler(async (event) => {
  const body = await readBody<VolunteerRequest>(event);
  const firstName = body.firstName?.trim();
  const lastName = body.lastName?.trim();
  const email = body.email?.trim().toLowerCase();
  const phoneNumber = body.phoneNumber?.trim();
  const interest = body.interest?.trim();
  const availability = body.availability?.trim();

  if (
    !firstName || firstName.length > 50 ||
    !lastName || lastName.length > 50 ||
    !email || !emailPattern.test(email) ||
    !phoneNumber || phoneNumber.length > 25 || !phonePattern.test(phoneNumber) ||
    (interest && interest.length > 120) ||
    (availability && availability.length > 200)
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Please provide a valid first name, last name, email address, and phone number.' });
  }

  const config = useRuntimeConfig();
  const { supabaseUrl, supabaseServiceRoleKey, volunteersTable, resendApiKey, communityWelcomeFrom, communityWhatsappGroupUrl } = config;

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw createError({ statusCode: 503, statusMessage: 'Volunteer registrations are not configured yet. Please try again later.' });
  }

  const tableName = volunteersTable || 'volunteers';
  const volunteersUrl = new URL(`/rest/v1/${encodeURIComponent(tableName)}`, supabaseUrl);
  volunteersUrl.searchParams.set('on_conflict', 'email');

  const supabaseHeaders: Record<string, string> = { apikey: supabaseServiceRoleKey };
  if (!supabaseServiceRoleKey.startsWith('sb_publishable_') && !supabaseServiceRoleKey.startsWith('sb_secret_')) {
    supabaseHeaders.Authorization = `Bearer ${supabaseServiceRoleKey}`;
  }

  const volunteerResponse = await fetch(volunteersUrl, {
    method: 'POST',
    headers: {
      ...supabaseHeaders,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      full_name: `${firstName} ${lastName}`.trim(),
      email,
      phone: phoneNumber,
      interest: interest || null,
      availability: availability || null,
      source: 'website',
    }),
  });

  if (!volunteerResponse.ok) {
    const errorBody = await volunteerResponse.text();
    console.error('[volunteer-join] failed to save volunteer', volunteerResponse.status, errorBody);
    throw createError({ statusCode: 502, statusMessage: 'We could not save your volunteer sign-up. Please try again.' });
  }

  let emailNotice = '';

  if (resendApiKey && communityWelcomeFrom) {
    try {
      const logoUrl = `${String(useRuntimeConfig().public.siteUrl).replace(/\/+$/, '')}/favicon.png`
      const whatsappLine = communityWhatsappGroupUrl
        ? `<p style="margin:0 0 26px;font-size:16px;line-height:1.75;">You can also join our WhatsApp group to stay close to the work: <a href="${communityWhatsappGroupUrl}" style="color:#D90000;font-weight:700;">join here</a>.</p>`
        : '';

      const welcomeResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: communityWelcomeFrom,
          to: [email],
          subject: 'Thank you for volunteering with Innovate Ohafia',
          text: `Hello ${firstName},\n\nThank you for signing up to volunteer with Innovate Ohafia. As an initiative serving Ohafia, every indigene is already part of the community — volunteers like you help us turn that membership into real opportunities.\n\nWe will reach out with the next cohort, meetup or conference where your support can make a difference.\n\nWith warm regards,\nInnovate Ohafia`,
          html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f7fb;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fb;padding:12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(15,23,42,0.08);">
            <tr>
              <td style="background:#004873;padding:24px 20px;text-align:center;color:#ffffff;">
                <img src="${logoUrl}" width="56" height="56" alt="Innovate Ohafia" style="display:block;width:56px;height:56px;margin:0 auto 16px;border-radius:14px;">
                <p style="margin:0;font-size:14px;letter-spacing:0.16em;text-transform:uppercase;color:#ff8383;">Thank you</p>
                <h1 style="margin:16px 0 0;font-size:32px;line-height:1.1;font-weight:700;">You signed up to volunteer</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 22px 12px;">
                <p style="margin:0 0 18px;font-size:16px;line-height:1.75;">Hello ${escapeHtml(firstName)},</p>
                <p style="margin:0 0 18px;font-size:16px;line-height:1.75;">Thank you for offering your time to Innovate Ohafia. Because this is an initiative serving Ohafia, every indigene is already a member of the community — volunteers like you help us turn that membership into real opportunities.</p>
                ${whatsappLine}
                <p style="margin:0 0 18px;font-size:16px;line-height:1.75;">We will reach out with the next cohort, meetup or conference where your support can make a difference.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 22px 24px;color:#475569;font-size:14px;line-height:1.75;">
                <p style="margin:0;">Warmly,<br><strong>Innovate Ohafia</strong></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
        }),
      });

      if (!welcomeResponse.ok) {
        const welcomeErrorBody = await welcomeResponse.text();
        console.error('[volunteer-join] failed to send welcome email', welcomeResponse.status, welcomeErrorBody);
        emailNotice = 'Your volunteer sign-up was saved, but we could not send the welcome email. Please contact us if you need anything.';
      }
    } catch (error: any) {
      console.error('[volunteer-join] welcome email request failed', error);
      emailNotice = 'Your volunteer sign-up was saved, but we could not send the welcome email. Please contact us if you need anything.';
    }
  } else {
    console.warn('[volunteer-join] welcome email is not configured');
  }

  return { success: true, emailNotice };
});
