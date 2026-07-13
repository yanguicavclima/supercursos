const BRAND = {
  navy: "#000096",
  navyDark: "#00006e",
  gold: "#db251d",
  green: "#049040",
  background: "#f4f6f9",
  card: "#ffffff",
  foreground: "#23242d",
  muted: "#6b7280",
  border: "#e3e6ec",
};

interface EmailLayoutInput {
  previewText: string;
  bodyHtml: string;
}

/**
 * Shared HTML shell for transactional emails: table-based layout with
 * inline styles only, since email clients strip <style> blocks and
 * don't support the app's Tailwind/CSS-variable theme.
 */
export function buildEmailLayout({ previewText, bodyHtml }: EmailLayoutInput): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Supercursos</title>
  </head>
  <body style="margin:0; padding:0; background-color:${BRAND.background}; font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <div style="display:none; max-height:0; overflow:hidden; opacity:0;">
      ${previewText}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${BRAND.background}; padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="width:480px; max-width:100%; background-color:${BRAND.card}; border-radius:16px; overflow:hidden; border:1px solid ${BRAND.border};">
            <tr>
              <td style="background-color:${BRAND.navy}; padding:28px 32px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="width:36px; height:36px; background-color:${BRAND.gold}; border-radius:8px; text-align:center; vertical-align:middle; font-family:Georgia,serif; font-weight:700; font-size:18px; color:${BRAND.navy};">
                      S
                    </td>
                    <td style="padding-left:12px; font-size:18px; font-weight:700; color:#ffffff;">
                      Supercursos
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px; background-color:${BRAND.background}; border-top:1px solid ${BRAND.border};">
                <p style="margin:0; font-size:12px; line-height:18px; color:${BRAND.muted};">
                  Você recebeu este email porque uma ação foi solicitada na sua conta Supercursos.
                  Se não foi você, pode ignorar esta mensagem com segurança.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function emailButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <td style="border-radius:10px; background-color:${BRAND.navy};">
        <a
          href="${href}"
          target="_blank"
          style="display:inline-block; padding:14px 28px; font-size:15px; font-weight:600; color:#ffffff; text-decoration:none; border-radius:10px;"
        >
          ${label}
        </a>
      </td>
    </tr>
  </table>`;
}

export const emailColors = BRAND;
