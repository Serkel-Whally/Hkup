# Password recovery configuration

CelluLite Data password recovery uses the Resend email API. Recovery is intentionally unavailable until a real sender is configured; the API does not expose reset tokens in responses or logs.

## Backend environment

Configure these values in the backend deployment environment only:

- `RESEND_API_KEY` — private Resend API key.
- `EMAIL_FROM` — sender identity verified in Resend, for example `CelluLite Data <security@your-verified-domain.com>`.
- `FRONTEND_URL` — public customer frontend origin. If multiple origins are configured, the first origin is used to construct reset links.

Do not add these values to frontend environment variables, commit them, or share them in chat. Verify your sending domain and DNS records with Resend before enabling this feature.

## Security behavior

- Reset requests return a generic response whether or not an account exists.
- A cryptographically random 256-bit token is emailed; only its SHA-256 hash is stored.
- Tokens expire after 30 minutes and are single-use.
- A one-minute per-account cooldown limits repeated reset emails.
- Passwords must be 10–128 characters and are hashed with bcrypt.
- A successful reset increments the account token version, revoking existing sessions.
- Email delivery failures do not reveal account existence or return a reset token. The pending token is cleared so a customer can safely retry.

## Deployment check

After configuring the sender, test with an account you control: request a reset, confirm delivery, complete the reset before expiry, verify the old password no longer works, verify the new password works, and verify previously issued sessions are rejected. Do not treat the feature as operational until this end-to-end test passes.
