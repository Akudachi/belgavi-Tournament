import { TOURNAMENT_CONSTANTS } from './tournamentLogic.js';

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapLayout({ badge, heading, bodyHtml, frontendUrl }) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background:#070606;font-family:Arial,Helvetica,sans-serif;color:#f5f5f4;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#070606;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#12100d;border:1px solid #8a6423;border-radius:10px;overflow:hidden;">
            <tr>
              <td style="background:#0b0a08;padding:24px 28px;border-bottom:2px solid #d8ab4e;">
                <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d8ab4e;font-weight:700;">
                  ${escapeHtml(TOURNAMENT_CONSTANTS.ORGANISER)}
                </div>
                <div style="font-size:26px;font-weight:800;letter-spacing:1px;color:#f5e1a4;margin-top:6px;">
                  BELGAVI BATTLEGROUNDS
                </div>
                <div style="font-size:12px;letter-spacing:2px;color:#a8a29e;margin-top:4px;">
                  PLAY • COMPETE • WIN
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <div style="display:inline-block;padding:4px 10px;border:1px solid #d8ab4e;color:#f5e1a4;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:16px;">
                  ${escapeHtml(badge)}
                </div>
                <h1 style="margin:0 0 14px;font-size:22px;color:#ffffff;">${escapeHtml(heading)}</h1>
                ${bodyHtml}
                <div style="margin-top:26px;padding-top:18px;border-top:1px solid #2a241c;font-size:12px;color:#a8a29e;line-height:1.6;">
                  Need help? Call or WhatsApp:<br/>
                  <strong style="color:#f5e1a4;">${TOURNAMENT_CONSTANTS.CONTACTS.join(' • ')}</strong><br/>
                  ${frontendUrl ? `<a href="${escapeHtml(frontendUrl)}/my-team" style="color:#d8ab4e;text-decoration:none;">Open My Team Dashboard →</a>` : ''}
                </div>
              </td>
            </tr>
            <tr>
              <td style="background:#0b0a08;padding:14px 28px;font-size:11px;color:#78716c;text-align:center;">
                Belgavi Battlegrounds • Room ID &amp; password are shared ONLY on WhatsApp to confirmed teams.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildEmailContent(eventType, data = {}, frontendUrl = '') {
  const teamName = escapeHtml(data.teamName || 'Your Team');
  const captainName = escapeHtml(data.captainName || 'Captain');
  const reason = escapeHtml(data.reason || 'Payment or team details could not be verified.');

  if (eventType === 'registration_received') {
    return {
      subject: `Registration Received — ${data.teamName || 'Team'} | Belgavi Battlegrounds`,
      html: wrapLayout({
        badge: 'Status: Pending Verification',
        heading: `We received your squad, ${captainName}!`,
        frontendUrl,
        bodyHtml: `
          <p style="color:#e7e5e4;line-height:1.65;margin:0 0 14px;">
            Your team <strong style="color:#f5e1a4;">${teamName}</strong> has been registered for
            <strong>Belgavi Battlegrounds</strong> and is currently <strong>waiting for organiser approval</strong>.
          </p>
          <p style="color:#d6d3d1;line-height:1.65;margin:0 0 18px;">
            Our team will verify your 12-digit UTR payment (₹300) and player UIDs shortly. You will receive another email once your squad is confirmed or if any correction is needed.
          </p>
          <div style="margin:20px 0;">
            <a href="${TOURNAMENT_CONSTANTS.WHATSAPP_URL}" style="display:inline-block;background:#d8ab4e;color:#0b0a08;font-weight:700;padding:10px 18px;border-radius:4px;text-decoration:none;margin-right:10px;margin-bottom:8px;">Join WhatsApp Updates</a>
            <a href="${TOURNAMENT_CONSTANTS.INSTAGRAM_URL}" style="display:inline-block;border:1px solid #d8ab4e;color:#f5e1a4;font-weight:700;padding:10px 18px;border-radius:4px;text-decoration:none;margin-bottom:8px;">Follow Instagram</a>
          </div>
        `,
      }),
    };
  }

  if (eventType === 'team_confirmed') {
    return {
      subject: `Slot Confirmed! — ${data.teamName || 'Team'} | Belgavi Battlegrounds`,
      html: wrapLayout({
        badge: 'Status: Confirmed',
        heading: `${teamName} is locked in!`,
        frontendUrl,
        bodyHtml: `
          <p style="color:#e7e5e4;line-height:1.65;margin:0 0 14px;">
            Congratulations ${captainName}! Your payment and roster for
            <strong style="color:#f5e1a4;">${teamName}</strong> have been verified and your slot is <strong>CONFIRMED</strong>.
          </p>
          <p style="color:#d6d3d1;line-height:1.65;margin:0 0 14px;">
            <strong>Tournament Dates:</strong><br/>
            • 22 Jan 2027 — Group Stage<br/>
            • 23 Jan 2027 — Last Chance Qualifiers (LCQ)<br/>
            • 24 Jan 2027 — Grand Finals
          </p>
          <p style="color:#fde68a;background:#1f1a10;border-left:3px solid #d8ab4e;padding:12px 14px;font-size:13px;line-height:1.5;margin:0 0 18px;">
            Important: Room ID and Password will be shared ONLY on the official WhatsApp group — never on the website.
          </p>
          <div style="margin:20px 0;">
            <a href="${TOURNAMENT_CONSTANTS.WHATSAPP_URL}" style="display:inline-block;background:#d8ab4e;color:#0b0a08;font-weight:700;padding:10px 18px;border-radius:4px;text-decoration:none;margin-right:10px;margin-bottom:8px;">Join Official WhatsApp</a>
            <a href="${TOURNAMENT_CONSTANTS.INSTAGRAM_URL}" style="display:inline-block;border:1px solid #d8ab4e;color:#f5e1a4;font-weight:700;padding:10px 18px;border-radius:4px;text-decoration:none;margin-bottom:8px;">Follow Instagram</a>
          </div>
        `,
      }),
    };
  }

  return {
    subject: `Action Needed — ${data.teamName || 'Team'} Registration | Belgavi Battlegrounds`,
    html: wrapLayout({
      badge: 'Status: Rejected — Action Required',
      heading: `Update needed for ${teamName}`,
      frontendUrl,
      bodyHtml: `
        <p style="color:#e7e5e4;line-height:1.65;margin:0 0 14px;">
          Hi ${captainName}, your registration for <strong style="color:#f5e1a4;">${teamName}</strong> could not be approved right now.
        </p>
        <div style="background:#221313;border-left:3px solid #e02424;padding:12px 14px;margin:0 0 18px;color:#fecaca;line-height:1.5;">
          <strong>Reason:</strong><br/>${reason}
        </div>
        <p style="color:#d6d3d1;line-height:1.65;margin:0 0 18px;">
          <strong>How to correct and resubmit:</strong><br/>
          1. Visit the website and sign in with this same Google account.<br/>
          2. Open the <strong>Register</strong> page — your rejected status will allow you to resubmit before the closing deadline (13 Jan 2027, 11:59 PM IST).<br/>
          3. Fix the flagged details (team name, 12-digit UTR, phone number, or player UIDs) and submit again.
        </p>
        ${frontendUrl ? `<a href="${escapeHtml(frontendUrl)}/register" style="display:inline-block;background:#d8ab4e;color:#0b0a08;font-weight:700;padding:10px 18px;border-radius:4px;text-decoration:none;">Correct &amp; Resubmit →</a>` : ''}
      `,
    }),
  };
}
