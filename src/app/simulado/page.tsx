import { redirect } from "next/navigation";
import authService from "@/modules/auth/auth.service";
import simuladoService from "@/modules/simulado/simulado.service";
import { Navbar } from "@/modules/courses/components/navbar";
import { SimuladoFlow } from "@/modules/simulado/components/simulado-flow";

export default async function SimuladoPage() {
  const user = await authService.getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "spectator") {
    redirect("/courses");
  }

  const poolSize = await simuladoService.getPoolSize();

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-8 sm:px-6">
        <div className="mb-8">
          <p className="mb-3 font-mono text-xs font-semibold tracking-widest text-brand-gold uppercase">
            Revisão geral
          </p>
          <h1 className="mb-3 font-heading text-3xl leading-tight font-extrabold text-foreground sm:text-4xl">
            Simulado
          </h1>
          <p className="max-w-xl text-base text-muted-foreground">
            Questões sorteadas de toda a plataforma, de qualquer curso ou
            categoria Ao final, veja em quais assuntos você deve focar.
          </p>
        </div>

        {poolSize === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Ainda não há questões cadastradas na plataforma para montar um
              simulado. Volte em breve.
            </p>
          </div>
        ) : (
          <SimuladoFlow poolSize={poolSize} />
        )}
      </main>
    </>
  );
}
