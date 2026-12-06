async function sendPasswordResetEmail({ to, resetUrl }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return { sent: false, reason: 'not_configured' };

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Reset your CelluLite Data password',
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#102b49;max-width:560px;margin:auto"><h2>Reset your password</h2><p>We received a request to reset the password for your CelluLite Data account.</p><p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#0284c7;color:#fff;text-decoration:none;border-radius:10px">Choose a new password</a></p><p>This link expires in 30 minutes and can only be used once. If you did not request this, you can ignore this email.</p><p style="font-size:12px;color:#64748b">If the button does not work, copy this link into your browser:<br>${resetUrl}</p></div>`,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Email delivery failed (${response.status}): ${detail.slice(0, 300)}`);
  }
  return { sent: true };
}

module.exports = { sendPasswordResetEmail };
