-- CreateTable
CREATE TABLE "practice_questions" (
    "id" TEXT NOT NULL,
    "teacher_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "options" TEXT[],
    "correct_index" INTEGER NOT NULL,
    "explanation" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "practice_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "simulado_attempts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "requested_count" INTEGER NOT NULL,
    "total_questions" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "answers" JSONB NOT NULL,
    "category_breakdown" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "simulado_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_practice_questions_teacher_id" ON "practice_questions"("teacher_id");

-- CreateIndex
CREATE INDEX "idx_simulado_attempts_user_id" ON "simulado_attempts"("user_id");

-- AddForeignKey
ALTER TABLE "practice_questions" ADD CONSTRAINT "practice_questions_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "simulado_attempts" ADD CONSTRAINT "simulado_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
