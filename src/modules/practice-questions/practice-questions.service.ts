import prisma from "@/infra/database";

export type PracticeQuestionSummary = {
  id: string;
  teacherId: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  createdAt: Date;
};

export type PracticeQuestionOwnership = { teacherId: string };

class PracticeQuestionsService {
  /** Admin vê todas as questões avulsas da plataforma; teacher só as que criou. */
  async listByTeacher(
    teacherId: string,
    role: "teacher" | "admin" = "teacher",
  ): Promise<PracticeQuestionSummary[]> {
    return prisma.practiceQuestion.findMany({
      where: role === "admin" ? {} : { teacherId },
      orderBy: { createdAt: "desc" },
    });
  }

  async resolveOwnership(questionId: string): Promise<PracticeQuestionOwnership | null> {
    const question = await prisma.practiceQuestion.findUnique({
      where: { id: questionId },
      select: { teacherId: true },
    });
    return question ? { teacherId: question.teacherId } : null;
  }
}

const practiceQuestionsService = new PracticeQuestionsService();

export default practiceQuestionsService;
