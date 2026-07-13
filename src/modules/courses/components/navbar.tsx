"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/modules/auth/auth.context";
import { logOut } from "@/modules/auth/actions";
import { Logomark } from "@/components/logomark";
import { Button } from "@/components/ui/button";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function Navbar() {
  const user = useAuth();
  const pathname = usePathname();
  const onCourses = pathname?.startsWith("/courses") ?? false;
  const onTeacher = pathname?.startsWith("/teacher/courses") ?? false;
  const onPracticeQuestions = pathname?.startsWith("/teacher/practice-questions") ?? false;
  const onAdminUsers = pathname?.startsWith("/admin/users") ?? false;
  const onSimulado = pathname?.startsWith("/simulado") ?? false;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/courses" className="group flex min-h-11 items-center gap-2.5">
          <Logomark className="size-7 text-sm" />
          <span className="truncate font-heading text-[15px] font-bold tracking-tight text-foreground">
            Super<span className="text-brand-gold">cursos</span>
          </span>
        </Link>

        <nav className="flex min-h-11 items-center gap-1">
          <Link
            href="/courses"
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              onCourses
                ? "bg-secondary text-brand-navy"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            Cursos
          </Link>

          {user && user.role !== "spectator" && (
            <Link
              href="/simulado"
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                onSimulado
                  ? "bg-secondary text-brand-navy"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              Simulado
            </Link>
          )}

          {(user?.role === "teacher" || user?.role === "admin") && (
            <Link
              href="/teacher/courses"
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                onTeacher
                  ? "bg-secondary text-brand-navy"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {user?.role === "admin" ? "Todos os Cursos" : "Meus Cursos"}
            </Link>
          )}

          {(user?.role === "teacher" || user?.role === "admin") && (
            <Link
              href="/teacher/practice-questions"
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                onPracticeQuestions
                  ? "bg-secondary text-brand-navy"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              Banco de Questões
            </Link>
          )}

          {user?.role === "admin" && (
            <Link
              href="/admin/users"
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                onAdminUsers
                  ? "bg-secondary text-brand-navy"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              Aprovações
            </Link>
          )}

          {user && (
            <>
              <div className="mx-1.5 h-4 w-px bg-border" />
              <div className="flex items-center gap-2">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="size-7 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-navy text-xs font-semibold text-white">
                    {initials(user.name)}
                  </span>
                )}
                <span className="hidden max-w-40 truncate text-sm font-medium text-foreground sm:inline">
                  {user.name}
                </span>
              </div>
              <form action={logOut}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                >
                  Sair
                </Button>
              </form>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
