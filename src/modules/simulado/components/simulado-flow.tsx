"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { COURSE_CATEGORIES } from "@/modules/courses/categories";
import {
  startSimulado,
  submitSimulado,
  type SimuladoQuestionForTaking,
  type SubmitSimuladoResult,
} from "@/modules/simulado/actions";

const DEFAULT_COUNT = 10;

function questionKey(question: { id: string; source: string }) {
  return `${question.source}:${question.id}`;
}

export function SimuladoFlow({ poolSize }: { poolSize: number }) {
  const [requestedCount, setRequestedCount] = useState(Math.min(DEFAULT_COUNT, poolSize) || 1);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [questions, setQuestions] = useState<SimuladoQuestionForTaking[] | null>(null);
  const [adjustedNotice, setAdjustedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, startStartTransition] = useTransition();

  function toggleCategory(category: string) {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
  }

  function handleStart() {
    setError(null);
    startStartTransition(async () => {
      const result = await startSimulado(requestedCount, selectedCategories);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setQuestions(result.questions);
      setAdjustedNotice(
        result.totalQuestions < requestedCount
          ? `Você pediu ${requestedCount} questões, mas só há ${result.totalQuestions} disponíveis no momento — o simulado foi montado com todas elas.`
          : null,
      );
    });
  }

  function handleRestart() {
    setQuestions(null);
    setAdjustedNotice(null);
    setError(null);
  }

  if (questions) {
    return (
      <SimuladoRunner
        requestedCount={requestedCount}
        questions={questions}
        adjustedNotice={adjustedNotice}
        onRestart={handleRestart}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div>
        <h2 className="mb-1 font-heading text-lg font-bold text-foreground">
          Configure seu simulado
        </h2>
        <p className="text-sm text-muted-foreground">
          Escolha quantas questões você quer responder e, se quiser, restrinja a categorias
          específicas. Por padrão, as questões são sorteadas de todo o banco da plataforma, de
          qualquer curso ou categoria.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Categorias/temas (opcional — nenhuma marcada inclui todas)
        </label>
        <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
          {COURSE_CATEGORIES.map((category) => (
            <label key={category} className="flex min-h-6 items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={selectedCategories.includes(category)}
                onChange={() => toggleCategory(category)}
                className="size-4 rounded border-input accent-brand-gold"
              />
              {category}
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Número de questões (banco atual: {poolSize})
        </label>
        <Input
          type="number"
          min={1}
          max={poolSize}
          value={requestedCount}
          onChange={(e) => setRequestedCount(Math.max(1, Number(e.target.value) || 1))}
          className="max-w-32"
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button
        size="lg"
        className="min-h-11 w-full sm:w-auto"
        onClick={handleStart}
        disabled={isStarting || poolSize === 0}
      >
        {isStarting ? "Montando simulado..." : "Iniciar simulado"}
      </Button>
    </div>
  );
}

function SimuladoRunner({
  requestedCount,
  questions,
  adjustedNotice,
  onRestart,
}: {
  requestedCount: number;
  questions: SimuladoQuestionForTaking[];
  adjustedNotice: string | null;
  onRestart: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Extract<SubmitSimuladoResult, { ok: true }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const allAnswered = questions.every((question) => answers[questionKey(question)] !== undefined);
  const currentQuestion = questions[currentIndex];

  function selectAnswer(key: string, index: number) {
    setAnswers((prev) => ({ ...prev, [key]: index }));
  }

  function handleSubmit() {
    setError(null);
    startTransition(async () => {
      const response = await submitSimulado(
        requestedCount,
        questions.map((question) => ({
          id: question.id,
          source: question.source,
          selectedIndex: answers[questionKey(question)],
        })),
      );
      if (response.ok) {
        setResult(response);
      } else {
        setError(response.error);
      }
    });
  }

  if (result) {
    return <SimuladoResult result={result} onRestart={onRestart} />;
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="flex flex-col gap-6">
      {adjustedNotice && (
        <p className="rounded-lg border border-brand-gold/30 bg-brand-gold/10 px-3 py-2 text-xs text-brand-gold-dark">
          {adjustedNotice}
        </p>
      )}

      <div>
        <div className="mb-2 flex justify-between text-xs text-muted-foreground">
          <span>Progresso</span>
          <span className="font-mono">
            {answeredCount}/{questions.length}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-brand-gold transition-all duration-500"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {questions.map((question, index) => {
          const key = questionKey(question);
          return (
            <button
              key={key}
              type="button"
              onClick={() => setCurrentIndex(index)}
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-semibold transition-all",
                index === currentIndex
                  ? "bg-brand-navy text-white"
                  : answers[key] !== undefined
                    ? "bg-brand-gold/15 text-brand-gold-dark"
                    : "bg-muted text-muted-foreground hover:bg-secondary",
              )}
              aria-label={`Questão ${index + 1}${answers[key] !== undefined ? " (respondida)" : ""}`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-navy font-mono text-xs font-bold text-white">
            {currentIndex + 1}
          </span>
          <div className="flex flex-col gap-1.5 pt-0.5">
            <Badge variant="outline" className="w-fit">
              {currentQuestion.category}
            </Badge>
            <p className="leading-snug font-medium text-foreground">{currentQuestion.question}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2.5">
          {currentQuestion.options.map((option, optionIndex) => {
            const key = questionKey(currentQuestion);
            const isSelected = answers[key] === optionIndex;
            return (
              <button
                key={optionIndex}
                type="button"
                onClick={() => selectAnswer(key, optionIndex)}
                className={cn(
                  "min-h-11 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all duration-150",
                  isSelected
                    ? "border-brand-gold bg-brand-gold/10 text-foreground"
                    : "border-border bg-muted/40 text-foreground/80 hover:border-brand-navy/30 hover:bg-card",
                )}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      isSelected ? "border-brand-gold bg-brand-gold" : "border-border",
                    )}
                  >
                    {isSelected && <span className="size-2 rounded-full bg-white" />}
                  </span>
                  {option}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="lg"
          className="min-h-11"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
        >
          Anterior
        </Button>

        {currentIndex < questions.length - 1 ? (
          <Button
            variant="secondary"
            size="lg"
            className="min-h-11"
            onClick={() => setCurrentIndex((index) => Math.min(questions.length - 1, index + 1))}
          >
            Próxima
          </Button>
        ) : (
          <Button
            size="lg"
            className="min-h-11"
            disabled={!allAnswered || isPending}
            onClick={handleSubmit}
          >
            {isPending ? "Enviando..." : "Enviar respostas"}
          </Button>
        )}
      </div>
    </div>
  );
}

function SimuladoResult({
  result,
  onRestart,
}: {
  result: Extract<SubmitSimuladoResult, { ok: true }>;
  onRestart: () => void;
}) {
  const pct = Math.round((result.score / result.totalQuestions) * 100);
  const categoryEntries = Object.entries(result.categoryBreakdown)
    .map(([category, { correct, total }]) => ({
      category,
      correct,
      total,
      pct: Math.round((correct / total) * 100),
    }))
    .sort((a, b) => a.pct - b.pct);
  const lowestPct = categoryEntries[0]?.pct ?? 100;
  // Só sinaliza "estudar mais" quando há de fato uma categoria abaixo de 100% —
  // uma única categoria (ou todas empatadas) em 100% não deve ser marcada como fraca.
  const hasWeakCategory = lowestPct < 100;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-border bg-card p-6 text-center sm:p-8">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-brand-gold/15">
          <span className="font-heading text-2xl font-extrabold text-brand-gold-dark">%</span>
        </div>
        <p className="mb-1 font-heading text-4xl font-extrabold text-foreground">{pct}%</p>
        <p className="text-sm text-muted-foreground">
          {result.score} de {result.totalQuestions} questões corretas
        </p>
      </div>

      <div>
        <h2 className="mb-3 font-heading text-lg font-bold text-foreground">
          Desempenho por categoria
        </h2>
        <div className="flex flex-col gap-2">
          {categoryEntries.map((entry) => {
            const isWeakest = hasWeakCategory && entry.pct === lowestPct;
            return (
              <div
                key={entry.category}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5",
                  isWeakest ? "border-red-200 bg-red-50" : "border-border bg-muted/40",
                )}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium text-foreground">
                    {entry.category}
                  </span>
                  {isWeakest && (
                    <Badge variant="destructive" className="shrink-0">
                      Estudar mais
                    </Badge>
                  )}
                </div>
                <span
                  className={cn(
                    "shrink-0 font-mono text-sm font-semibold",
                    isWeakest ? "text-red-600" : "text-foreground",
                  )}
                >
                  {entry.correct}/{entry.total} · {entry.pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <h2 className="font-heading text-lg font-bold text-foreground">Revisão das respostas</h2>

      <div className="flex flex-col gap-4">
        {result.review.map((item, index) => (
          <div key={questionKey(item)} className="overflow-hidden rounded-xl border border-border">
            <div className="flex items-start justify-between gap-3 bg-muted px-4 py-3">
              <p className="font-medium text-foreground">
                {index + 1}. {item.question}
              </p>
              {item.correct ? (
                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
              ) : (
                <XCircle className="size-4 shrink-0 text-red-500" />
              )}
            </div>
            <div className="flex flex-col gap-1.5 bg-card p-4">
              {item.options.map((option, optionIndex) => {
                const isUserChoice = item.selectedIndex === optionIndex;
                const isCorrectChoice = item.correctIndex === optionIndex;
                return (
                  <div
                    key={optionIndex}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm",
                      isCorrectChoice && "bg-emerald-50 text-emerald-800",
                      isUserChoice && !isCorrectChoice && "bg-red-50 text-red-700",
                      !isUserChoice && !isCorrectChoice && "text-muted-foreground",
                    )}
                  >
                    {option}
                    {isCorrectChoice && " ✓"}
                    {isUserChoice && !isCorrectChoice && " (sua resposta)"}
                  </div>
                );
              })}
            </div>
            <div className="border-t border-border bg-muted/60 px-4 py-3">
              <p className="mb-1 text-xs font-semibold text-muted-foreground">Explicação</p>
              <p className="text-xs leading-relaxed text-foreground/80">{item.explanation}</p>
            </div>
          </div>
        ))}
      </div>

      <Button size="lg" className="min-h-11 w-full sm:w-auto" onClick={onRestart}>
        Novo simulado
      </Button>
    </div>
  );
}
