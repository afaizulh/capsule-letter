import { Resend } from "resend";

type EmailProvider = "brevo" | "resend" | "none";

const brevoKey = process.env.BREVO_API_KEY;
const resendKey = process.env.RESEND_API_KEY;
const fromRaw =
  process.env.EMAIL_FROM ?? "Capsule Letter <onboarding@resend.dev>";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function parseSender(value: string): { name: string; email: string } {
  const match = value.match(/^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/);
  if (match) {
    return {
      name: match[1].trim() || "Capsule Letter",
      email: match[2].trim(),
    };
  }
  return { name: "Capsule Letter", email: value.trim() };
}

const sender = parseSender(fromRaw);

let resend: Resend | null = null;
function resendClient(): Resend | null {
  if (!resendKey) return null;
  resend ??= new Resend(resendKey);
  return resend;
}

/** Brevo (single verified sender) wins when configured; Resend is the fallback. */
export function emailProvider(): EmailProvider {
  if (brevoKey) return "brevo";
  if (resendKey) return "resend";
  return "none";
}

export function isEmailConfigured(): boolean {
  return emailProvider() !== "none";
}

async function sendViaBrevo(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": brevoKey as string,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: sender.name, email: sender.email },
      to: [{ email: input.to }],
      subject: input.subject,
      htmlContent: input.html,
    }),
  });

  if (!response.ok) {
    let message = `Brevo responded with ${response.status}.`;
    try {
      const data = (await response.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      // Keep the status-based message.
    }
    return { ok: false, error: message };
  }

  return { ok: true };
}

async function sendViaResend(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  const mailer = resendClient();
  if (!mailer) return { ok: false, error: "Resend is not configured." };

  const { error } = await mailer.emails.send({
    from: fromRaw,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const provider = emailProvider();
  if (provider === "none") return { ok: false, skipped: true };
  if (provider === "brevo") return sendViaBrevo(input);
  return sendViaResend(input);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrap(preheader: string, body: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#fafafa;font-family:-apple-system,'Segoe UI',sans-serif;color:#171717">
    <span style="display:none;opacity:0">${escapeHtml(preheader)}</span>
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e5;border-radius:16px;padding:28px">
      <p style="margin:0 0 18px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#c2410c">Capsule Letter</p>
      ${body}
      <p style="margin:24px 0 0;font-size:12px;color:#737373">You are receiving this because you own this letter in Capsule Letter.</p>
    </div>
  </body>
</html>`;
}

export function reminderEmail(letter: { id: number; title: string }): {
  subject: string;
  html: string;
  text: string;
} {
  const url = `${siteUrl}/letters/${letter.id}`;
  const title = escapeHtml(letter.title);
  return {
    subject: `Your letter "${letter.title}" opens tomorrow`,
    html: wrap(
      `Your letter opens tomorrow`,
      `<h1 style="margin:0 0 12px;font-size:20px;line-height:1.3">Your letter opens tomorrow</h1>
       <p style="margin:0 0 8px;font-size:15px;line-height:1.6">"${title}" unlocks in less than a day.</p>
       <p style="margin:0 0 20px;font-size:15px;line-height:1.6">Get ready to read what you wrote to yourself.</p>
       <a href="${url}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:10px">Open your letter</a>`,
    ),
    text: `Your letter "${letter.title}" opens in less than a day. Read it at ${url}`,
  };
}

export function openedEmail(letter: { id: number; title: string }): {
  subject: string;
  html: string;
  text: string;
} {
  const url = `${siteUrl}/letters/${letter.id}`;
  const title = escapeHtml(letter.title);
  return {
    subject: `Your letter "${letter.title}" is now open`,
    html: wrap(
      `Your letter is now open`,
      `<h1 style="margin:0 0 12px;font-size:20px;line-height:1.3">Your letter is now open</h1>
       <p style="margin:0 0 8px;font-size:15px;line-height:1.6">"${title}" has reached its opening date.</p>
       <p style="margin:0 0 20px;font-size:15px;line-height:1.6">Take a moment to read the message your past self left you.</p>
       <a href="${url}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:10px">Read your letter</a>`,
    ),
    text: `Your letter "${letter.title}" is now open. Read it at ${url}`,
  };
}
