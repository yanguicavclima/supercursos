"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { deletePracticeQuestion } from "@/modules/practice-questions/actions";
import { PracticeQuestionForm } from "./practice-question-form";
import type { PracticeQuestionSummary } from "@/modules/practice-questions/practice-questions.service";

export function PracticeQuestionManager({
  questions,
}: {
  questions: PracticeQuestionSummary[];
}) {
  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-sm font-bold text-foreground">Banco de questões</h2>
          <Badge variant="outline">
            {questions.length} {questions.length === 1 ? "pergunta" : "perguntas"}
          </Badge>
        </div>
      </div>

      {questions.length === 0 && !addingNew && (
        <p className="mb-3 text-sm text-muted-foreground">
          Nenhuma pergunta avulsa ainda. Adicione perguntas para alimentar o simulado dos alunos.
        </p>
      )}

      <ol className="flex flex-col gap-2">
        {questions.map((question) => (
          <QuestionRow
            key={question.id}
            question={question}
            isEditing={editingId === question.id}
            onEdit={() => setEditingId(question.id)}
            onCancelEdit={() => setEditingId(null)}
            onSaved={() => setEditingId(null)}
          />
        ))}
      </ol>

      {addingNew ? (
        <div className="mt-3">
          <PracticeQuestionForm
            onDone={() => setAddingNew(false)}
            onCancel={() => setAddingNew(false)}
          />
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => {
            setEditingId(null);
            setAddingNew(true);
          }}
        >
          <Plus className="size-3.5" />
          Nova pergunta
        </Button>
      )}
    </div>
  );
}

function QuestionRow({
  question,
  isEditing,
  onEdit,
  onCancelEdit,
  onSaved,
}: {
  question: PracticeQuestionSummary;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  function handleDelete() {
    if (!window.confirm("Tem certeza que deseja excluir esta pergunta?")) {
      return;
    }
    setError(null);
    startDeleteTransition(async () => {
      const result = await deletePracticeQuestion(question.id);
      if (!result.ok) {
        setError(result.error);
      }
    });
  }

  if (isEditing) {
    return (
      <li>
        <PracticeQuestionForm
          questionId={question.id}
          initial={{
            category: question.category,
            question: question.question,
            options: question.options,
            correctIndex: question.correctIndex,
            explanation: question.explanation,
          }}
          onDone={onSaved}
          onCancel={onCancelEdit}
        />
      </li>
    );
  }

  return (
    <li className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="shrink-0">{question.category}</Badge>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {question.question}
        </span>
        <Button
          type="button"
          size="icon-sm"
          variant="destructive"
          aria-label="Excluir pergunta"
          onClick={handleDelete}
          disabled={isDeleting}
        >
          <Trash2 className="size-3.5" />
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onEdit}>
          <Pencil className="size-3.5" />
          Editar
        </Button>
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </li>
  );
}
