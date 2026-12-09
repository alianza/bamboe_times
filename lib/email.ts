import 'server-only';

type Email = { to: string; subject: string; text: string; html: string };

const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * Send an email with Resend (https://resend.com/docs/api-reference/emails/send-email).
 * In development every email is also logged to the terminal, and failing to send it isn't an error,
 * so links (e.g. password resets) can be used for any address.
 */
export async function sendEmail(email: Email) {
  if (isDevelopment) console.info(`\n[email to ${email.to}] ${email.subject}\n${email.text}\n`);

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (isDevelopment) return;
    throw new Error('Sending email is not configured (RESEND_API_KEY)');
  }

  try {
    await sendWithResend(apiKey, email);
  } catch (error) {
    if (!isDevelopment) throw error;
    console.warn(`[email] Not sent, use the link logged above. ${error instanceof Error ? error.message : error}`);
  }
}

async function sendWithResend(apiKey: string, { to, subject, text, html }: Email) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'Bamboe Times <onboarding@resend.dev>',
      to,
      subject,
      text,
      html,
    }),
  });
  if (!response.ok) throw new Error(`Could not send email (${response.status}): ${await response.text()}`);
}
