"use server";

import prisma from "@/infra/database";
import authService from "@/modules/auth/auth.service";
import { isCourseCategory } from "@/modules/courses/categories";
import simuladoService, {
  type SimuladoQuestionSource,
} from "./simulado.service";

const SPECTATOR_ERROR = "Seu acesso está aguardando aprovação de um administrador.";

export type SimuladoQuestionForTaking = {
  id: string;
  source: SimuladoQuestionSource;
  category: string;
  question: string;
  options: string[];
};

export type StartSimuladoResult =
  | {
      ok: true;
      requestedCount: number;
      totalQuestions: number;
      poolSize: number;
      questions: SimuladoQuestionForTaking[];
    }
  | { ok: false; error: string };

export async function startSimulado(
  count: number,
  categories?: string[],
): Promise<StartSimuladoResult> {
  const user = await authService.getCurrentUser();
  if (!user) {
    return { ok: false, error: "Sessão inválida." };
  }
  if (user.role === "spectator") {
    return { ok: false, error: SPECTATOR_ERROR };
  }
  if (!Number.isInteger(count) || count < 1) {
    return { ok: false, error: "Escolha ao menos 1 questão." };
  }
  const selectedCategories = (categories ?? []).filter((category) => category.trim());
  if (selectedCategories.some((category) => !isCourseCategory(category))) {
    return { ok: false, error: "Categoria inválida." };
  }

  const poolSize = await simuladoService.getPoolSize(selectedCategories);
  if (poolSize === 0) {
    return {
      ok: false,
      error:
        selectedCategories.length > 0
          ? "Não há questões disponíveis para as categorias selecionadas."
          : "Ainda não há questões cadastradas para o simulado.",
    };
  }

  const drawn = await simuladoService.drawQuestions(count, selectedCategories);

  return {
    ok: true,
    requestedCount: count,
    totalQuestions: drawn.length,
    poolSize,
    questions: drawn.map(({ correctIndex: _correctIndex, explanation: _explanation, ...rest }) => rest),
  };
}

export type SimuladoAnswerInput = {
  id: string;
  source: SimuladoQuestionSource;
  selectedIndex: number;
};

export type CategoryBreakdownEntry = { correct: number; total: number };

export type SimuladoAttemptReview = {
  id: string;
  source: SimuladoQuestionSource;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  selectedIndex: number;
  correct: boolean;
};

export type SubmitSimuladoResult =
  | {
      ok: true;
      attemptId: string;
      score: number;
      totalQuestions: number;
      categoryBreakdown: Record<string, CategoryBreakdownEntry>;
      review: SimuladoAttemptReview[];
    }
  | { ok: false; error: string };

export async function submitSimulado(
  requestedCount: number,
  answers: SimuladoAnswerInput[],
): Promise<SubmitSimuladoResult> {
  const user = await authService.getCurrentUser();
  if (!user) {
    return { ok: false, error: "Sessão inválida." };
  }
  if (user.role === "spectator") {
    return { ok: false, error: SPECTATOR_ERROR };
  }
  if (answers.length === 0) {
    return { ok: false, error: "Nenhuma resposta enviada." };
  }

  const refs = answers.map((answer) => ({ id: answer.id, source: answer.source }));
  const questions = await simuladoService.getQuestionsByRef(refs);
  if (questions.length !== answers.length) {
    return {
      ok: false,
      error: "Alguma questão deste simulado não está mais disponível. Inicie um novo simulado.",
    };
  }

  const selectedByKey = new Map(
    answers.map((answer) => [`${answer.source}:${answer.id}`, answer.selectedIndex]),
  );
  const allAnswered = questions.every((question) =>
    selectedByKey.has(`${question.source}:${question.id}`),
  );
  if (!allAnswered) {
    return { ok: false, error: "Responda todas as questões antes de enviar." };
  }

  const totalQuestions = questions.length;
  const categoryBreakdown: Record<string, CategoryBreakdownEntry> = {};
  let score = 0;

  const review: SimuladoAttemptReview[] = questions.map((question) => {
    const selectedIndex = selectedByKey.get(`${question.source}:${question.id}`)!;
    const correct = selectedIndex === question.correctIndex;
    if (correct) {
      score += 1;
    }

    const bucket = categoryBreakdown[question.category] ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (correct) {
      bucket.correct += 1;
    }
    categoryBreakdown[question.category] = bucket;

    return {
      id: question.id,
      source: question.source,
      category: question.category,
      question: question.question,
      options: question.options,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      selectedIndex,
      correct,
    };
  });

  const safeRequestedCount =
    Number.isInteger(requestedCount) && requestedCount > 0 ? requestedCount : totalQuestions;

  const attempt = await prisma.simuladoAttempt.create({
    data: {
      userId: user.id,
      requestedCount: safeRequestedCount,
      totalQuestions,
      score,
      answers: review,
      categoryBreakdown,
    },
  });

  return { ok: true, attemptId: attempt.id, score, totalQuestions, categoryBreakdown, review };
}
