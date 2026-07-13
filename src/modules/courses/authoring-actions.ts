"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import prisma from "@/infra/database";
import authService from "@/modules/auth/auth.service";
import type { LessonType, User } from "@/generated/prisma/client";
import storageClient, { LESSON_ATTACHMENTS_BUCKET } from "@/infra/storage";
import authoringService from "./authoring.service";
import type { TeacherLessonAttachment } from "./authoring.service";
import { isCourseCategory } from "./categories";
import { validateAttachmentFile } from "./attachment-rules";

export type AuthoringActionResult = { ok: true } | { ok: false; error: string };
export type CreateCourseResult = { ok: true; courseId: string } | { ok: false; error: string };
export type CreateLessonResult = { ok: true; lessonId: string } | { ok: false; error: string };
export type CreateQuizResult = { ok: true; quizId: string } | { ok: false; error: string };
export type CreateQuizQuestionResult =
  | { ok: true; questionId: string }
  | { ok: false; error: string };
export type UploadAttachmentResult =
  | { ok: true; attachment: TeacherLessonAttachment }
  | { ok: false; error: string };

function buildAttachmentPath(lessonId: string, fileName: string): string {
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `lessons/${lessonId}/${randomUUID()}-${sanitized}`;
}

export type QuizQuestionInput = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

const ACCESS_DENIED_ERROR = "Acesso negado.";
type ReorderDirection = "up" | "down";

async function requireTeacher() {
  const user = await authService.getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return null;
  }
  return user;
}

/** Admin edita qualquer curso; teacher só o que possui (ver platform-admin). */
async function requireCourseOwnership(courseId: string, user: User): Promise<boolean> {
  if (user.role === "admin") {
    return true;
  }
  const ownerId = await authoringService.getCourseTeacherId(courseId);
  return ownerId === user.id;
}

async function requireModuleOwnership(moduleId: string, user: User) {
  const ownership = await authoringService.resolveModuleOwnership(moduleId);
  if (!ownership || (user.role !== "admin" && ownership.teacherId !== user.id)) {
    return null;
  }
  return ownership;
}

async function requireLessonOwnership(lessonId: string, user: User) {
  const ownership = await authoringService.resolveLessonOwnership(lessonId);
  if (!ownership || (user.role !== "admin" && ownership.teacherId !== user.id)) {
    return null;
  }
  return ownership;
}

async function requireQuizOwnership(quizId: string, user: User) {
  const ownership = await authoringService.resolveQuizOwnership(quizId);
  if (!ownership || (user.role !== "admin" && ownership.teacherId !== user.id)) {
    return null;
  }
  return ownership;
}

async function requireQuizQuestionOwnership(questionId: string, user: User) {
  const ownership = await authoringService.resolveQuizQuestionOwnership(questionId);
  if (!ownership || (user.role !== "admin" && ownership.teacherId !== user.id)) {
    return null;
  }
  return ownership;
}

export type CourseInput = {
  title: string;
  description: string;
  category: string;
  coverImageUrl: string;
};

export async function createCourse(input: CourseInput): Promise<CreateCourseResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  if (!input.title.trim() || !input.category.trim()) {
    return { ok: false, error: "Título e categoria são obrigatórios." };
  }
  if (!isCourseCategory(input.category)) {
    return { ok: false, error: "Categoria inválida." };
  }

  const course = await prisma.course.create({
    data: {
      teacherId: user.id,
      title: input.title.trim(),
      description: input.description.trim() || null,
      category: input.category.trim(),
      coverImageUrl: input.coverImageUrl.trim() || null,
    },
  });

  revalidatePath("/teacher/courses");
  return { ok: true, courseId: course.id };
}

export async function updateCourse(
  courseId: string,
  input: CourseInput,
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  if (!(await requireCourseOwnership(courseId, user))) {
    return { ok: false, error: "Você não tem permissão para editar este curso." };
  }
  if (!input.title.trim() || !input.category.trim()) {
    return { ok: false, error: "Título e categoria são obrigatórios." };
  }
  if (!isCourseCategory(input.category)) {
    return { ok: false, error: "Categoria inválida." };
  }

  await prisma.course.update({
    where: { id: courseId },
    data: {
      title: input.title.trim(),
      description: input.description.trim() || null,
      category: input.category.trim(),
      coverImageUrl: input.coverImageUrl.trim() || null,
    },
  });

  revalidatePath("/teacher/courses");
  revalidatePath(`/teacher/courses/${courseId}`);
  revalidatePath(`/courses/${courseId}`);
  return { ok: true };
}

export async function deleteCourse(courseId: string): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  if (!(await requireCourseOwnership(courseId, user))) {
    return { ok: false, error: "Você não tem permissão para excluir este curso." };
  }

  const attachments = await prisma.lessonAttachment.findMany({
    where: { lesson: { module: { courseId } } },
    select: { storagePath: true },
  });

  await prisma.course.delete({ where: { id: courseId } });
  if (attachments.length > 0) {
    await storageClient.storage
      .from(LESSON_ATTACHMENTS_BUCKET)
      .remove(attachments.map((attachment) => attachment.storagePath))
      .catch(() => {});
  }

  revalidatePath("/teacher/courses");
  revalidatePath("/courses");
  return { ok: true };
}

export async function createModule(
  courseId: string,
  title: string,
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  if (!(await requireCourseOwnership(courseId, user))) {
    return { ok: false, error: "Você não tem permissão para editar este curso." };
  }
  if (!title.trim()) {
    return { ok: false, error: "Título do módulo é obrigatório." };
  }

  const lastModule = await prisma.module.findFirst({
    where: { courseId },
    orderBy: { order: "desc" },
    select: { order: true },
  });
  await prisma.module.create({
    data: { courseId, title: title.trim(), order: (lastModule?.order ?? 0) + 1 },
  });

  revalidatePath(`/teacher/courses/${courseId}`);
  return { ok: true };
}

export async function updateModule(
  moduleId: string,
  title: string,
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireModuleOwnership(moduleId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para editar este módulo." };
  }
  if (!title.trim()) {
    return { ok: false, error: "Título do módulo é obrigatório." };
  }

  await prisma.module.update({ where: { id: moduleId }, data: { title: title.trim() } });

  revalidatePath(`/teacher/courses/${ownership.courseId}`);
  return { ok: true };
}

export async function deleteModule(moduleId: string): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireModuleOwnership(moduleId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para excluir este módulo." };
  }

  const attachments = await prisma.lessonAttachment.findMany({
    where: { lesson: { moduleId } },
    select: { storagePath: true },
  });

  await prisma.module.delete({ where: { id: moduleId } });
  if (attachments.length > 0) {
    await storageClient.storage
      .from(LESSON_ATTACHMENTS_BUCKET)
      .remove(attachments.map((attachment) => attachment.storagePath))
      .catch(() => {});
  }

  revalidatePath(`/teacher/courses/${ownership.courseId}`);
  revalidatePath(`/courses/${ownership.courseId}`);
  return { ok: true };
}

export async function reorderModule(
  moduleId: string,
  direction: ReorderDirection,
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireModuleOwnership(moduleId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para reordenar este módulo." };
  }

  const current = await prisma.module.findUniqueOrThrow({
    where: { id: moduleId },
    select: { order: true },
  });
  const targetOrder = direction === "up" ? current.order - 1 : current.order + 1;
  const sibling = await prisma.module.findFirst({
    where: { courseId: ownership.courseId, order: targetOrder },
  });
  if (!sibling) {
    return { ok: false, error: "Não há módulo adjacente para trocar de posição." };
  }

  await prisma.$transaction([
    prisma.module.update({ where: { id: moduleId }, data: { order: sibling.order } }),
    prisma.module.update({ where: { id: sibling.id }, data: { order: current.order } }),
  ]);

  revalidatePath(`/teacher/courses/${ownership.courseId}`);
  return { ok: true };
}

export async function createLesson(
  moduleId: string,
  formData: FormData,
): Promise<CreateLessonResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireModuleOwnership(moduleId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para editar este módulo." };
  }

  const title = String(formData.get("title") ?? "");
  const type: LessonType = formData.get("type") === "media" ? "media" : "content";
  const content = String(formData.get("content") ?? "");
  const files = formData.getAll("files").filter((entry): entry is File => entry instanceof File);

  if (!title.trim()) {
    return { ok: false, error: "Título é obrigatório." };
  }
  if (type === "content" && !content.trim()) {
    return { ok: false, error: "Título e conteúdo são obrigatórios." };
  }
  if (type === "media") {
    if (files.length === 0) {
      return { ok: false, error: "Anexe ao menos um arquivo para uma aula do tipo mídia." };
    }
    for (const file of files) {
      const validationError = validateAttachmentFile(file);
      if (validationError) {
        return { ok: false, error: validationError };
      }
    }
  }

  const lastLesson = await prisma.lesson.findFirst({
    where: { moduleId },
    orderBy: { order: "desc" },
    select: { order: true },
  });
  const lesson = await prisma.lesson.create({
    data: {
      moduleId,
      title: title.trim(),
      type,
      content: type === "content" ? content : content.trim() || null,
      order: (lastLesson?.order ?? 0) + 1,
    },
  });

  if (type === "media") {
    const uploadedPaths: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        const path = buildAttachmentPath(lesson.id, file.name);
        const buffer = Buffer.from(await file.arrayBuffer());
        const { error: uploadError } = await storageClient.storage
          .from(LESSON_ATTACHMENTS_BUCKET)
          .upload(path, buffer, { contentType: file.type });
        if (uploadError) {
          throw new Error(uploadError.message);
        }
        uploadedPaths.push(path);
        await prisma.lessonAttachment.create({
          data: {
            lessonId: lesson.id,
            fileName: file.name,
            storagePath: path,
            mimeType: file.type,
            sizeBytes: file.size,
            order: index,
          },
        });
      }
    } catch {
      await storageClient.storage
        .from(LESSON_ATTACHMENTS_BUCKET)
        .remove(uploadedPaths)
        .catch(() => {});
      await prisma.lesson.delete({ where: { id: lesson.id } }).catch(() => {});
      return { ok: false, error: "Falha ao enviar os arquivos anexados. Tente novamente." };
    }
  }

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${moduleId}`);
  revalidatePath(`/courses/${ownership.courseId}`);
  return { ok: true, lessonId: lesson.id };
}

export async function updateLesson(
  lessonId: string,
  input: { title: string; type: LessonType; content: string },
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireLessonOwnership(lessonId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para editar esta aula." };
  }
  if (!input.title.trim()) {
    return { ok: false, error: "Título é obrigatório." };
  }
  if (input.type === "content" && !input.content.trim()) {
    return { ok: false, error: "Título e conteúdo são obrigatórios." };
  }
  if (input.type === "media") {
    const attachmentCount = await prisma.lessonAttachment.count({ where: { lessonId } });
    if (attachmentCount === 0) {
      return { ok: false, error: "Anexe ao menos um arquivo para uma aula do tipo mídia." };
    }
  }

  await prisma.lesson.update({
    where: { id: lessonId },
    data: {
      title: input.title.trim(),
      type: input.type,
      content: input.type === "content" ? input.content : input.content.trim() || null,
    },
  });

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  revalidatePath(
    `/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}/lessons/${lessonId}`,
  );
  revalidatePath(`/courses/${ownership.courseId}`);
  return { ok: true };
}

export async function uploadLessonAttachment(
  lessonId: string,
  formData: FormData,
): Promise<UploadAttachmentResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireLessonOwnership(lessonId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para editar esta aula." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "Nenhum arquivo enviado." };
  }
  const validationError = validateAttachmentFile(file);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const lastAttachment = await prisma.lessonAttachment.findFirst({
    where: { lessonId },
    orderBy: { order: "desc" },
    select: { order: true },
  });
  const path = buildAttachmentPath(lessonId, file.name);
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await storageClient.storage
    .from(LESSON_ATTACHMENTS_BUCKET)
    .upload(path, buffer, { contentType: file.type });
  if (uploadError) {
    return { ok: false, error: "Falha ao enviar o arquivo. Tente novamente." };
  }

  try {
    const attachment = await prisma.lessonAttachment.create({
      data: {
        lessonId,
        fileName: file.name,
        storagePath: path,
        mimeType: file.type,
        sizeBytes: file.size,
        order: (lastAttachment?.order ?? 0) + 1,
      },
    });

    revalidatePath(
      `/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}/lessons/${lessonId}`,
    );
    return {
      ok: true,
      attachment: {
        id: attachment.id,
        fileName: attachment.fileName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        order: attachment.order,
      },
    };
  } catch {
    await storageClient.storage
      .from(LESSON_ATTACHMENTS_BUCKET)
      .remove([path])
      .catch(() => {});
    return { ok: false, error: "Falha ao salvar o arquivo enviado. Tente novamente." };
  }
}

export async function deleteLessonAttachment(attachmentId: string): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await authoringService.resolveLessonAttachmentOwnership(attachmentId);
  if (!ownership || (user.role !== "admin" && ownership.teacherId !== user.id)) {
    return { ok: false, error: "Você não tem permissão para remover este arquivo." };
  }

  const attachment = await prisma.lessonAttachment.findUnique({
    where: { id: attachmentId },
    select: { storagePath: true },
  });
  await prisma.lessonAttachment.delete({ where: { id: attachmentId } });
  if (attachment) {
    await storageClient.storage
      .from(LESSON_ATTACHMENTS_BUCKET)
      .remove([attachment.storagePath])
      .catch(() => {});
  }

  revalidatePath(
    `/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}/lessons/${ownership.lessonId}`,
  );
  return { ok: true };
}

export async function deleteLesson(lessonId: string): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireLessonOwnership(lessonId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para excluir esta aula." };
  }

  const attachments = await prisma.lessonAttachment.findMany({
    where: { lessonId },
    select: { storagePath: true },
  });

  // DB cascade (onDelete: Cascade em LessonAttachment) já remove os registros;
  // o Storage não sabe disso sozinho, então os objetos precisam ser removidos aqui.
  await prisma.lesson.delete({ where: { id: lessonId } });
  if (attachments.length > 0) {
    await storageClient.storage
      .from(LESSON_ATTACHMENTS_BUCKET)
      .remove(attachments.map((attachment) => attachment.storagePath))
      .catch(() => {});
  }

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  revalidatePath(`/courses/${ownership.courseId}`);
  return { ok: true };
}

export async function reorderLesson(
  lessonId: string,
  direction: ReorderDirection,
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireLessonOwnership(lessonId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para reordenar esta aula." };
  }

  const current = await prisma.lesson.findUniqueOrThrow({
    where: { id: lessonId },
    select: { order: true },
  });
  const targetOrder = direction === "up" ? current.order - 1 : current.order + 1;
  const sibling = await prisma.lesson.findFirst({
    where: { moduleId: ownership.moduleId, order: targetOrder },
  });
  if (!sibling) {
    return { ok: false, error: "Não há aula adjacente para trocar de posição." };
  }

  await prisma.$transaction([
    prisma.lesson.update({ where: { id: lessonId }, data: { order: sibling.order } }),
    prisma.lesson.update({ where: { id: sibling.id }, data: { order: current.order } }),
  ]);

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  return { ok: true };
}

function validateQuizQuestionInput(input: QuizQuestionInput): string | null {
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
  if (!Number.isInteger(input.correctIndex) || input.correctIndex < 0 || input.correctIndex >= options.length) {
    return "Selecione qual alternativa é a correta.";
  }
  if (!input.explanation.trim()) {
    return "A explicação da resposta é obrigatória.";
  }
  return null;
}

export async function createQuiz(moduleId: string): Promise<CreateQuizResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireModuleOwnership(moduleId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para editar este módulo." };
  }

  const existing = await prisma.quiz.findUnique({ where: { moduleId }, select: { id: true } });
  if (existing) {
    return { ok: false, error: "Este módulo já possui um quiz." };
  }

  const quiz = await prisma.quiz.create({ data: { moduleId } });

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${moduleId}`);
  return { ok: true, quizId: quiz.id };
}

export async function deleteQuiz(quizId: string): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireQuizOwnership(quizId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para excluir este quiz." };
  }

  await prisma.quiz.delete({ where: { id: quizId } });

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  revalidatePath(`/courses/${ownership.courseId}`);
  return { ok: true };
}

export async function createQuizQuestion(
  quizId: string,
  input: QuizQuestionInput,
): Promise<CreateQuizQuestionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireQuizOwnership(quizId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para editar este quiz." };
  }
  const validationError = validateQuizQuestionInput(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const lastQuestion = await prisma.quizQuestion.findFirst({
    where: { quizId },
    orderBy: { order: "desc" },
    select: { order: true },
  });
  const question = await prisma.quizQuestion.create({
    data: {
      quizId,
      question: input.question.trim(),
      options: input.options.map((option) => option.trim()),
      correctIndex: input.correctIndex,
      explanation: input.explanation.trim(),
      order: (lastQuestion?.order ?? 0) + 1,
    },
  });

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  return { ok: true, questionId: question.id };
}

export async function updateQuizQuestion(
  questionId: string,
  input: QuizQuestionInput,
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireQuizQuestionOwnership(questionId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para editar esta pergunta." };
  }
  const validationError = validateQuizQuestionInput(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  await prisma.quizQuestion.update({
    where: { id: questionId },
    data: {
      question: input.question.trim(),
      options: input.options.map((option) => option.trim()),
      correctIndex: input.correctIndex,
      explanation: input.explanation.trim(),
    },
  });

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  return { ok: true };
}

export async function deleteQuizQuestion(questionId: string): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireQuizQuestionOwnership(questionId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para excluir esta pergunta." };
  }

  await prisma.quizQuestion.delete({ where: { id: questionId } });

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  return { ok: true };
}

export async function reorderQuizQuestion(
  questionId: string,
  direction: ReorderDirection,
): Promise<AuthoringActionResult> {
  const user = await requireTeacher();
  if (!user) {
    return { ok: false, error: ACCESS_DENIED_ERROR };
  }
  const ownership = await requireQuizQuestionOwnership(questionId, user);
  if (!ownership) {
    return { ok: false, error: "Você não tem permissão para reordenar esta pergunta." };
  }

  const current = await prisma.quizQuestion.findUniqueOrThrow({
    where: { id: questionId },
    select: { order: true },
  });
  const targetOrder = direction === "up" ? current.order - 1 : current.order + 1;
  const sibling = await prisma.quizQuestion.findFirst({
    where: { quizId: ownership.quizId, order: targetOrder },
  });
  if (!sibling) {
    return { ok: false, error: "Não há pergunta adjacente para trocar de posição." };
  }

  await prisma.$transaction([
    prisma.quizQuestion.update({ where: { id: questionId }, data: { order: sibling.order } }),
    prisma.quizQuestion.update({ where: { id: sibling.id }, data: { order: current.order } }),
  ]);

  revalidatePath(`/teacher/courses/${ownership.courseId}/modules/${ownership.moduleId}`);
  return { ok: true };
}
