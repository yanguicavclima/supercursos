"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/infra/database";
import authService from "@/modules/auth/auth.service";
import type { User } from "@/generated/prisma/client";
import { isCourseCategory } from "@/modules/courses/categories";
import practiceQuestionsService from "./practice-questions.service";

export type PracticeQuestionInput = {
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type PracticeQuestionActionResult = { ok: true } | { ok: false; error: string };
export type CreatePracticeQuestionResult =
  | { ok: true; questionId: string }
  | { ok: false; error: string };

const ACCESS_DENIED_ERROR = "Acesso negado.";
const TEACHER_PRACTICE_QUESTIONS_PATH = "/teacher/practice-questions";

async function requireTeacher() {
  const user = await authService.getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return null;
  }
  return user;
}

async function requireOwnership(questionId: string, user: User) {
  const ownership = await practiceQuestionsService.resolveOwnership(questionId);
  if (!ownership || (user.role !== "admin" && ownership.teacherId !== user.id)) {
    return null;
  }
  return ownership;
}

function validatePracticeQuestionInput(input: PracticeQuestionInput): string | null {
  if (!isCourseCategory(input.category)) {
    return "Categoria inválida.";
  }
  if (!input.question.trim()) {
    return "O enunciado da pergunta é obrigatório.";
  }
  const options = input.options.map((option) => option.trim());
  if (options.length < 2) {
    return "A pergunta precisa de ao menos 2 alternativas.";
  }
  if (options.some((option) => !option)) {
    return "Todas as alternativas precisam de um texto.";
  }
  if (
    !Number.isInteger(input.correctIndex) ||
    input.correctIndex < 0 ||
    input.correctIndex >= options.length
  ) {
    return "Selecione qual alternativa é a correta.";
  }
  if (!input.explanation.trim()) {
    return "A explicação da resposta é obrigatória.";
  }
  return null;
}

export async function createPracticeQuestion(
  input: PracticeQuestionInput,
): Promise<CreatePracticeQuestionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const validationError = validatePracticeQuestionInput(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const question = await prisma.practiceQuestion.create({
    data: {
      teacherId: user.id,
      category: input.category,
      question: input.question.trim(),
      options: input.options.map((option) => option.trim()),
      correctIndex: input.correctIndex,
      explanation: input.explanation.trim(),
    },
  });

  revalidatePath(TEACHER_PRACTICE_QUESTIONS_PATH);
  return { ok: true, questionId: question.id };
}

export async function updatePracticeQuestion(
  questionId: string,
  input: PracticeQuestionInput,
): Promise<PracticeQuestionActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  if (!(await requireOwnership(questionId, user))) {
    return { ok: false, error: "Você não tem permissão para editar esta pergunta." };
  }
  const validationError = validatePracticeQuestionInput(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  await prisma.practiceQuestion.update({
    where: { id: questionId },
    data: {
      category: input.category,
      question: input.question.trim(),
      options: input.options.map((option) => option.trim()),
      correctIndex: input.correctIndex,
      explanation: input.explanation.trim(),
    },
  });

  revalidatePath(TEACHER_PRACTICE_QUESTIONS_PATH);
  return { ok: true };
}

export async function deletePracticeQuestion(
  questionId: string,
): Promise<PracticeQuestionActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  if (!(await requireOwnership(questionId, user))) {
    return { ok: false, error: "Você não tem permissão para excluir esta pergunta." };
  }

  await prisma.practiceQuestion.delete({ where: { id: questionId } });

  revalidatePath(TEACHER_PRACTICE_QUESTIONS_PATH);
  return { ok: true };
}
