import { redirect } from "next/navigation";
import authService from "@/modules/auth/auth.service";
import practiceQuestionsService from "@/modules/practice-questions/practice-questions.service";
import { Navbar } from "@/modules/courses/components/navbar";
import { PracticeQuestionManager } from "@/modules/practice-questions/components/practice-question-manager";

export default async function TeacherPracticeQuestionsPage() {
  const user = await authService.getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "teacher" && user.role !== "admin") {
    redirect("/courses");
  }

  const isAdmin = user.role === "admin";
  const questions = await practiceQuestionsService.listByTeacher(user.id, user.role);

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <p className="mb-3 font-mono text-xs font-semibold tracking-widest text-brand-gold uppercase">
            {isAdmin ? "Área administrativa" : "Área do professor"}
          </p>
          <h1 className="mb-3 font-heading text-3xl leading-tight font-extrabold text-foreground sm:text-4xl">
            Banco de questões
          </h1>
          <p className="max-w-xl text-base text-muted-foreground">
            Crie perguntas avulsas, sem vínculo com um curso ou módulo específico, apenas com uma
            categoria. Elas alimentam o simulado sorteado para os alunos.
          </p>
        </div>

        <PracticeQuestionManager questions={questions} />
      </main>
    </>
  );
}
