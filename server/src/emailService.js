import { buildEmailContent } from './emailTemplates.js';

/**
 * Sends transactional email strictly over HTTPS API (Brevo or Resend) — NEVER SMTP.
 * Logs every attempt in `email_logs` and supports retries via `retryEmailLog`.
 */
export async function sendViaHttpsProvider({
  provider,
  apiKey,
  fromName,
  fromAddress,
  replyTo,
  toEmail,
  subject,
  html,
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new Error(`Missing HTTPS API key for email provider "${provider}".`);
  }

  if (provider === 'brevo') {
    const res = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromAddress },
        to: [{ email: toEmail }],
        replyTo: replyTo ? { email: replyTo } : undefined,
        subject,
        htmlContent: html,
      }),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body?.message || `Brevo HTTPS API error (${res.status})`);
    }
    return { messageId: body?.messageId || null };
  }

  if (provider === 'resend') {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: `${fromName} <${fromAddress}>`,
        to: [toEmail],
        reply_to: replyTo || undefined,
        subject,
        html,
      }),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body?.message || `Resend HTTPS API error (${res.status})`);
    }
    return { messageId: body?.id || null };
  }

  throw new Error(`Unsupported EMAIL_PROVIDER "${provider}". Use "brevo" or "resend".`);
}

export function getEmailConfigFromEnv(env = process.env) {
  const provider = (env.EMAIL_PROVIDER || 'brevo').toLowerCase();
  const apiKey = provider === 'resend' ? env.RESEND_API_KEY : env.BREVO_API_KEY;
  return {
    provider,
    apiKey: apiKey || '',
    fromName: env.EMAIL_FROM_NAME || 'Team Farretic Esports',
    fromAddress: env.EMAIL_FROM_ADDRESS || 'noreply@example.com',
    replyTo: env.EMAIL_REPLY_TO || '',
    frontendUrl: env.FRONTEND_URL || '',
  };
}

/**
 * Sends a tournament email and persists status in `email_logs`.
 * Never throws so registration/approval still succeeds even if email provider is down;
 * admins can see failed emails and retry them directly from /admin.
 */
export async function sendAndLogTournamentEmail({
  supabase,
  teamId,
  recipientEmail,
  eventType,
  payload = {},
  config = getEmailConfigFromEnv(),
  fetchImpl = fetch,
}) {
  const { subject, html } = buildEmailContent(eventType, payload, config.frontendUrl);

  let status = 'failed';
  let providerMessageId = null;
  let errorMessage = null;

  try {
    const result = await sendViaHttpsProvider({
      provider: config.provider,
      apiKey: config.apiKey,
      fromName: config.fromName,
      fromAddress: config.fromAddress,
      replyTo: config.replyTo,
      toEmail: recipientEmail,
      subject,
      html,
      fetchImpl,
    });
    status = 'sent';
    providerMessageId = result.messageId;
  } catch (err) {
    status = 'failed';
    errorMessage = err?.message || 'Unknown email delivery failure';
  }

  const { data: logRow, error: insertErr } = await supabase
    .from('email_logs')
    .insert({
      team_id: teamId || null,
      recipient_email: recipientEmail,
      event_type: eventType,
      provider: config.provider,
      provider_message_id: providerMessageId,
      status,
      attempts: 1,
      error_message: errorMessage,
      payload,
    })
    .select()
    .single();

  if (insertErr) {
    console.error('[emailService] failed to insert email_logs:', insertErr.message);
  }

  return logRow || { status, error_message: errorMessage, provider: config.provider };
}

/**
 * Retries an existing email_logs entry, incrementing attempt count.
 */
export async function retryEmailLog({
  supabase,
  logId,
  config = getEmailConfigFromEnv(),
  fetchImpl = fetch,
}) {
  const { data: existing, error: fetchErr } = await supabase
    .from('email_logs')
    .select('*')
    .eq('id', logId)
    .single();

  if (fetchErr || !existing) {
    throw new Error('EMAIL_LOG_NOT_FOUND');
  }

  const { subject, html } = buildEmailContent(existing.event_type, existing.payload || {}, config.frontendUrl);
  let status = 'failed';
  let providerMessageId = existing.provider_message_id;
  let errorMessage = null;

  try {
    const result = await sendViaHttpsProvider({
      provider: config.provider,
      apiKey: config.apiKey,
      fromName: config.fromName,
      fromAddress: config.fromAddress,
      replyTo: config.replyTo,
      toEmail: existing.recipient_email,
      subject,
      html,
      fetchImpl,
    });
    status = 'sent';
    providerMessageId = result.messageId;
  } catch (err) {
    status = 'failed';
    errorMessage = err?.message || 'Retry failed';
  }

  const { data: updated, error: updateErr } = await supabase
    .from('email_logs')
    .update({
      provider: config.provider,
      provider_message_id: providerMessageId,
      status,
      attempts: (existing.attempts || 1) + 1,
      error_message: errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq('id', logId)
    .select()
    .single();

  if (updateErr) throw updateErr;
  return updated;
}
