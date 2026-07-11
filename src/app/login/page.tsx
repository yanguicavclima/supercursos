"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logomark } from "@/components/logomark";
import { logIn, type AuthFormState } from "@/modules/auth/actions";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Entrando..." : "Entrar"}
    </Button>
  );
}

const initialState: AuthFormState = null;

export default function LoginPage() {
  const [state, formAction] = useActionState(logIn, initialState);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-muted p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Logomark variant="solid" className="size-11 rounded-xl text-xl" />
          <span className="font-heading text-xl font-bold tracking-tight text-foreground">
            Super<span className="text-brand-gold">cursos</span>
          </span>
        </div>

        <Card className="border-0 shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="font-heading text-2xl font-bold tracking-tight">
              Bem-vindo de volta
            </CardTitle>
            <CardDescription>
              Faça login com seu email e senha para continuar seu aprendizado.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form action={formAction} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password">Senha</Label>
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </div>

              {state?.error && (
                <p role="alert" className="text-sm text-destructive">
                  {state.error}
                </p>
              )}

              <SubmitButton />
            </form>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Ainda não tem uma conta?{" "}
              <Button
                variant="link"
                size="default"
                className="h-auto p-0 text-sm"
                nativeButton={false}
                render={<Link href="/signup" />}
              >
                Criar conta
              </Button>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
