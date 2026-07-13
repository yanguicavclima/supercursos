import { redirect } from "next/navigation";
import { UserRound } from "lucide-react";
import authService from "@/modules/auth/auth.service";
import usersService from "@/modules/users/users.service";
import { Navbar } from "@/modules/courses/components/navbar";
import { Card, CardContent } from "@/components/ui/card";
import { ApproveButton } from "@/modules/users/components/approve-button";
import { SignupDate } from "@/modules/users/components/signup-date";

export default async function AdminUsersPage() {
  const user = await authService.getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "admin") {
    redirect("/courses");
  }

  const pendingUsers = await usersService.listPendingSpectators();

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <p className="mb-3 font-mono text-xs font-semibold tracking-widest text-brand-gold uppercase">
            Área administrativa
          </p>
          <h1 className="mb-3 font-heading text-3xl leading-tight font-extrabold text-foreground sm:text-4xl">
            Aprovação de usuários
          </h1>
          <p className="max-w-xl text-base text-muted-foreground">
            Aprove novos cadastros para liberar a matrícula em cursos.
          </p>
        </div>

        {pendingUsers.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum usuário pendente de aprovação.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pendingUsers.map((pendingUser) => (
              <li key={pendingUser.id}>
                <Card>
                  <CardContent className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-brand-navy">
                        <UserRound className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-heading text-[15px] font-semibold text-foreground">
                          {pendingUser.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {pendingUser.email} · cadastrado em{" "}
                          <SignupDate isoDate={pendingUser.createdAt.toISOString()} />
                        </p>
                      </div>
                    </div>
                    <ApproveButton userId={pendingUser.id} />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
