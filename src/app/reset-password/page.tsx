import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logomark } from "@/components/logomark";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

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
              Redefinir senha
            </CardTitle>
            <CardDescription>
              Escolha uma nova senha para sua conta.
            </CardDescription>
          </CardHeader>

          {token ? (
            <>
              <CardContent>
                <ResetPasswordForm token={token} />
              </CardContent>
              <CardFooter className="justify-center border-t text-center text-sm text-muted-foreground">
                Link expirado ou inválido?{" "}
                <Button
                  variant="link"
                  size="default"
                  className="h-auto p-0 pl-1 text-sm"
                  nativeButton={false}
                  render={<Link href="/forgot-password" />}
                >
                  Solicitar um novo
                </Button>
              </CardFooter>
            </>
          ) : (
            <>
              <CardContent>
                <p role="alert" className="text-sm text-destructive">
                  Este link de redefinição é inválido.
                </p>
              </CardContent>
              <CardFooter className="justify-center border-t">
                <Button
                  size="lg"
                  className="w-full font-semibold"
                  nativeButton={false}
                  render={<Link href="/forgot-password" />}
                >
                  Solicitar um novo link
                </Button>
              </CardFooter>
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
