const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ESCAPES[char] || char)

export function recoveryEmail({ actionLink, email }: { actionLink: string; email: string }) {
  const link = escapeHtml(actionLink)
  const address = escapeHtml(email)
  const year = new Date().getFullYear()

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Reset your Jackisa Office password</title>
</head>
<body style="margin:0;padding:0;background:#f4f6fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Reset your Jackisa Office password. This link expires in 60 minutes.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fa;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5eaf2;border-radius:16px;overflow:hidden;">
          <tr><td style="height:4px;background:#d4a017;"></td></tr>
          <tr>
            <td style="padding:30px 32px 0;">
              <p style="margin:0 0 22px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#64748b;font-weight:700;">Jackisa Office</p>
              <h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;letter-spacing:-.03em;color:#0b1220;">Reset your password</h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.7;color:#475569;">We received a request to reset the password for <strong style="color:#0f172a;">${address}</strong>.</p>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 22px;">
                <tr>
                  <td style="border-radius:10px;background:#0b1220;">
                    <a href="${link}" style="display:inline-block;padding:14px 22px;font-size:13px;font-weight:700;letter-spacing:.01em;color:#ffffff;text-decoration:none;border-radius:10px;">Choose a new password</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 10px;font-size:13px;line-height:1.7;color:#475569;">This link expires in 60 minutes and can only be used once.</p>
              <p style="margin:0 0 24px;font-size:12px;line-height:1.7;color:#94a3b8;word-break:break-all;">If the button does not work, copy this address into your browser:<br><a href="${link}" style="color:#2563eb;text-decoration:underline;">${link}</a></p>
              <hr style="border:0;border-top:1px solid #e5eaf2;margin:0 0 18px;">
              <p style="margin:0 0 26px;font-size:12px;line-height:1.7;color:#64748b;">If you did not request this, you can ignore this email. Your password will not change.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e5eaf2;font-size:11px;line-height:1.6;color:#94a3b8;">
              Jackisa SMC Limited · Kampala, Uganda<br>
              © ${year} Jackisa SMC Limited. Licensed to Jackisa Office. All Rights Reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
