"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import authService, { MIN_PASSWORD_LENGTH } from "./auth.service";
import sessionService from "./session.service";
import emailService from "@/modules/email/email.service";
import { buildPasswordResetEmail } from "@/modules/email/templates/password-reset";

export type AuthFormState = { error: string } | null;
export type ForgotPasswordFormState = { message: string } | { error: string } | null;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_RESET_REQUEST_MESSAGE =
  "Se esse email estiver cadastrado, enviamos um link de redefinição de senha para ele.";

async function setSessionCookie(sessionId: string) {
  const token = await sessionService.encrypt({ sessionId });
  const cookieStore = await cookies();

  cookieStore.set(sessionService.cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionService.cookieMaxAge,
  });
}

export async function signUp(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name) {
    return { error: "Informe seu nome." };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Informe um email válido." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  const user = await authService.registerUser({ name, email, password });
  if (!user) {
    return { error: "Este email já está cadastrado." };
  }

  const sessionId = await authService.createSessionForUser(user.id);
  await setSessionCookie(sessionId);

  redirect("/");
}

export async function logIn(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email ou senha inválidos." };
  }

  const user = await authService.verifyCredentials({ email, password });
  if (!user) {
    return { error: "Email ou senha inválidos." };
  }

  const sessionId = await authService.createSessionForUser(user.id);
  await setSessionCookie(sessionId);

  redirect("/");
}

export async function requestPasswordReset(
  _prevState: ForgotPasswordFormState,
  formData: FormData,
): Promise<ForgotPasswordFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Informe um email válido." };
  }

  const user = await authService.getUserByEmail(email);

  if (user) {
    const token = await authService.createPasswordResetToken(user.id);
    const resetLink = `${process.env.APP_URL}/reset-password?token=${token}`;
    const { subject, html, text } = buildPasswordResetEmail({ resetLink });

    await emailService
      .sendEmail({
        to: user.email,
        subject,
        html,
        text,
      })
      .catch(() => {});
  }

  return { message: GENERIC_RESET_REQUEST_MESSAGE };
}

export async function resetPassword(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!token) {
    return { error: "Link de redefinição inválido." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  const user = await authService.consumePasswordResetToken(token, password);
  if (!user) {
    return { error: "Este link de redefinição é inválido ou expirou." };
  }

  redirect("/login?reset=success");
}

export async function logOut() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionService.cookieName)?.value;
  const payload = await sessionService.decrypt(token);

  await authService.destroySession(payload?.sessionId);
  cookieStore.delete(sessionService.cookieName);

  redirect("/login");
}
