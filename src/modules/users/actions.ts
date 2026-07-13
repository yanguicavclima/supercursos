"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/infra/database";
import authService from "@/modules/auth/auth.service";

export type ApproveUserResult = { ok: true } | { ok: false; error: string };

export async function approveUser(userId: string): Promise<ApproveUserResult> {
  const admin = await authService.getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return { ok: false, error: "Acesso restrito a administradores." };
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target || target.role !== "spectator") {
    return { ok: false, error: "Usuário não encontrado ou já aprovado." };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { role: "student" },
  });

  revalidatePath("/admin/users");
  return { ok: true };
}
