import { cache } from "react";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import prisma from "@/infra/database";
import sessionService from "./session.service";

const PASSWORD_HASH_ROUNDS = 12;
export const MIN_PASSWORD_LENGTH = 8;

class AuthService {
  getCurrentUser = cache(async () => {
    const cookieStore = await cookies();
    const token = cookieStore.get(sessionService.cookieName)?.value;
    const payload = await sessionService.decrypt(token);

    if (!payload) {
      return null;
    }

    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
      include: { user: true },
    });

    if (!session) {
      return null;
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }

    return session.user;
  });

  async registerUser(input: { name: string; email: string; password: string }) {
    const { name, email, password } = input;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return null;
    }

    const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);

    return prisma.user.create({
      data: { name, email, passwordHash },
    });
  }

  async verifyCredentials(input: { email: string; password: string }) {
    const { email, password } = input;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return null;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return null;
    }

    return user;
  }

  async createSessionForUser(userId: string) {
    const expiresAt = new Date(Date.now() + sessionService.sessionDurationMs);

    const session = await prisma.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId } });
      return tx.session.create({ data: { userId, expiresAt } });
    });

    return session.id;
  }

  async destroySession(sessionId: string | undefined) {
    if (!sessionId) {
      return;
    }

    await prisma.session.delete({ where: { id: sessionId } }).catch(() => {});
  }
}

const authService = new AuthService();

export default authService;
