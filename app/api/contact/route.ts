import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  const fullName = `${firstName} ${lastName}`.trim();

  if (!firstName || !lastName || fullName.length > 200) {
    return NextResponse.json(
      { error: 'Please provide your first and last name (max 200 characters).' },
      { status: 400 }
    );
  }
  if (!email || email.length > 320 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
  }
  if (!message || message.length > 5000) {
    return NextResponse.json(
      { error: 'Please enter a message (max 5000 characters).' },
      { status: 400 }
    );
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || gmailUser;

  if (!gmailUser || !gmailPass || !toEmail) {
    console.error('Contact email failed: GMAIL_USER or GMAIL_APP_PASSWORD is not configured.');
    return NextResponse.json(
      { error: 'Email service is not configured on the server yet.' },
      { status: 500 }
    );
  }

  // Persist the message in Supabase first so no inquiry is lost.
  const supabase = await createClient();
  const { error: dbError } = await supabase
    .from('ContactMessage')
    .insert([{ name: fullName, email, message }]);

  if (dbError) {
    console.error('Supabase ContactMessage insert failed:', dbError);
    return NextResponse.json(
      { error: 'Could not save your message. Please try again.' },
      { status: 500 }
    );
  }

  // Strip CR/LF from header fields to prevent SMTP header injection.
  const safeHeaderName = fullName.replace(/[\r\n]+/g, ' ');
  const safeHeaderEmail = email.replace(/[\r\n]+/g, '');

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    await transporter.sendMail({
      from: `"ACE SASTRA Website" <${gmailUser}>`,
      to: toEmail,
      replyTo: `"${safeHeaderName.replace(/"/g, '\\"')}" <${safeHeaderEmail}>`,
      subject: `[ACE Contact] New message from ${safeHeaderName}`,
      text: [
        `New contact message from ACE SASTRA website`,
        ``,
        `Name:  ${fullName}`,
        `Email: ${email}`,
        ``,
        `Message:`,
        message,
      ].join('\n'),
      html: `
        <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; color: #111; line-height: 1.5;">
          <h2 style="margin: 0 0 16px; font-size: 18px;">New message from ACE SASTRA website</h2>
          <p style="margin: 4px 0;"><strong>Name:</strong> ${escapeHtml(fullName)}</p>
          <p style="margin: 4px 0;"><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
          <hr style="margin: 16px 0; border: 0; border-top: 1px solid #ddd;" />
          <p style="white-space: pre-wrap; margin: 0;">${escapeHtml(message)}</p>
        </div>
      `,
    });
  } catch (err) {
    console.error('Gmail SMTP sendMail failed:', err);
    return NextResponse.json(
      { error: 'Message was saved, but email delivery failed. Please email ace.webd@gmail.com directly.' },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
