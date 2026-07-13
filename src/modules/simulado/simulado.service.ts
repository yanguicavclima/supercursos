import prisma from "@/infra/database";

export type SimuladoQuestionSource = "practice_question" | "quiz_question";

export type SimuladoQuestionWithAnswer = {
  id: string;
  source: SimuladoQuestionSource;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type SimuladoQuestionRef = { id: string; source: SimuladoQuestionSource };

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

class SimuladoService {
  /** Total de questões elegíveis para o simulado (avulsas + de qualquer módulo/curso); `categories` vazio/ausente = todas. */
  async getPoolSize(categories?: string[]): Promise<number> {
    const hasFilter = categories !== undefined && categories.length > 0;
    const [practiceCount, quizQuestionCount] = await Promise.all([
      prisma.practiceQuestion.count(hasFilter ? { where: { category: { in: categories } } } : undefined),
      prisma.quizQuestion.count(
        hasFilter
          ? { where: { quiz: { module: { course: { category: { in: categories } } } } } }
          : undefined,
      ),
    ]);
    return practiceCount + quizQuestionCount;
  }

  /** Sorteia até `count` questões do pool combinado, com dados completos (uso restrito ao servidor). */
  async drawQuestions(count: number, categories?: string[]): Promise<SimuladoQuestionWithAnswer[]> {
    if (count <= 0) {
      return [];
    }

    const refs = shuffle(await this.listPoolRefs(categories)).slice(0, count);
    return this.getQuestionsByRef(refs);
  }

  /** Rebusca os dados completos de um conjunto específico de questões (id+fonte) — usado na correção. */
  async getQuestionsByRef(refs: SimuladoQuestionRef[]): Promise<SimuladoQuestionWithAnswer[]> {
    const practiceIds = refs.filter((ref) => ref.source === "practice_question").map((ref) => ref.id);
    const quizQuestionIds = refs.filter((ref) => ref.source === "quiz_question").map((ref) => ref.id);

    const [practiceQuestions, quizQuestions] = await Promise.all([
      practiceIds.length > 0
        ? prisma.practiceQuestion.findMany({ where: { id: { in: practiceIds } } })
        : Promise.resolve([]),
      quizQuestionIds.length > 0
        ? prisma.quizQuestion.findMany({
            where: { id: { in: quizQuestionIds } },
            include: {
              quiz: { select: { module: { select: { course: { select: { category: true } } } } } },
            },
          })
        : Promise.resolve([]),
    ]);

    const byKey = new Map<string, SimuladoQuestionWithAnswer>();
    for (const q of practiceQuestions) {
      byKey.set(`practice_question:${q.id}`, {
        id: q.id,
        source: "practice_question",
        category: q.category,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      });
    }
    for (const q of quizQuestions) {
      byKey.set(`quiz_question:${q.id}`, {
        id: q.id,
        source: "quiz_question",
        category: q.quiz.module.course.category,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      });
    }

    return refs
      .map((ref) => byKey.get(`${ref.source}:${ref.id}`))
      .filter((question): question is SimuladoQuestionWithAnswer => question != null);
  }

  private async listPoolRefs(categories?: string[]): Promise<SimuladoQuestionRef[]> {
    const hasFilter = categories !== undefined && categories.length > 0;
    const [practiceQuestions, quizQuestions] = await Promise.all([
      prisma.practiceQuestion.findMany({
        where: hasFilter ? { category: { in: categories } } : undefined,
        select: { id: true },
      }),
      prisma.quizQuestion.findMany({
        where: hasFilter ? { quiz: { module: { course: { category: { in: categories } } } } } : undefined,
        select: { id: true },
      }),
    ]);

    return [
      ...practiceQuestions.map((q): SimuladoQuestionRef => ({ id: q.id, source: "practice_question" })),
      ...quizQuestions.map((q): SimuladoQuestionRef => ({ id: q.id, source: "quiz_question" })),
    ];
  }
}

const simuladoService = new SimuladoService();

export default simuladoService;
