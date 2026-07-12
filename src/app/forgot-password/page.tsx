"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logomark } from "@/components/logomark";
import {
  requestPasswordReset,
  type ForgotPasswordFormState,
} from "@/modules/auth/actions";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      size="lg"
      className="w-full font-semibold"
      disabled={pending}
    >
      {pending ? "Enviando..." : "Enviar link de redefinição"}
    </Button>
  );
}

const initialState: ForgotPasswordFormState = null;

export default function ForgotPasswordPage() {
  const [state, formAction] = useActionState(
    requestPasswordReset,
    initialState,
  );

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-muted p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-brand-navy/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full bg-brand-gold/10 blur-3xl"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Logomark variant="solid" className="size-11 rounded-xl text-xl" />
          <span className="font-heading text-xl font-bold tracking-tight text-foreground">
            Super<span className="text-brand-gold">cursos</span>
          </span>
        </div>

        <Card className="border-border/60 shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="font-heading text-2xl font-bold tracking-tight">
              Esqueceu sua senha?
            </CardTitle>
            <CardDescription>
              Informe seu email e enviaremos um link para redefinir sua senha.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {state && "message" in state ? (
              <p role="status" className="text-sm text-brand-green">
                {state.message}
              </p>
            ) : (
              <form action={formAction} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                {state?.error && (
                  <p role="alert" className="text-sm text-destructive">
                    {state.error}
                  </p>
                )}

                <SubmitButton />
              </form>
            )}
          </CardContent>

          <CardFooter className="justify-center border-t text-center text-sm text-muted-foreground">
            Lembrou a senha?{" "}
            <Button
              variant="link"
              size="default"
              className="h-auto p-0 pl-1 text-sm"
              nativeButton={false}
              render={<Link href="/login" />}
            >
              Entrar
            </Button>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
