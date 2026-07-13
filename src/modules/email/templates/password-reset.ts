import { buildEmailLayout, emailButton, emailColors } from "./layout";

interface PasswordResetEmailInput {
  resetLink: string;
}

export function buildPasswordResetEmail({ resetLink }: PasswordResetEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = "Redefinição de senha - Supercursos";

  const bodyHtml = `
    <h1 style="margin:0 0 12px; font-size:20px; line-height:28px; color:${emailColors.foreground};">
      Redefinir sua senha
    </h1>
    <p style="margin:0 0 8px; font-size:15px; line-height:24px; color:${emailColors.foreground};">
      Recebemos uma solicitação para redefinir a senha da sua conta Supercursos.
    </p>
    <p style="margin:0; font-size:15px; line-height:24px; color:${emailColors.foreground};">
      Clique no botão abaixo para criar uma nova senha:
    </p>
    ${emailButton(resetLink, "Criar nova senha")}
    <p style="margin:0 0 8px; font-size:13px; line-height:20px; color:${emailColors.muted};">
      Este link expira em 1 hora.
    </p>
    <p style="margin:0 0 20px; font-size:13px; line-height:20px; color:${emailColors.muted};">
      Se você não solicitou essa alteração, pode ignorar este email — sua senha continuará a mesma.
    </p>
    <p style="margin:0; font-size:12px; line-height:20px; color:${emailColors.muted}; word-break:break-all;">
      Se o botão não funcionar, copie e cole este link no navegador:<br />
      <a href="${resetLink}" style="color:${emailColors.navy};">${resetLink}</a>
    </p>
  `;

  const html = buildEmailLayout({
    previewText: "Use o link para criar uma nova senha. Ele expira em 1 hora.",
    bodyHtml,
  });

  const text = `Recebemos uma solicitação para redefinir sua senha. Acesse o link a seguir para criar uma nova senha (expira em 1 hora): ${resetLink}`;

  return { subject, html, text };
}
