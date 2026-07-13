## Context

Hoje toda `QuizQuestion` pertence a um `Quiz`, que pertence 1:1 a um `Module`, que pertence a um `Course` (`prisma/schema.prisma:67-175`). Não existe FK direta de questão para curso — a categoria de uma questão de módulo só é conhecida via `QuizQuestion → Quiz → Module → Course.category`. O fluxo de quiz existente (`src/modules/quiz/quiz.service.ts`, `src/modules/courses/components/quiz-runner.tsx`, `submitQuizAttempt` em `src/modules/courses/actions.ts`) sempre opera sobre um único `Quiz` de um módulo desbloqueado, com sanitização de `correctIndex`/`explanation` na tela de execução e revelação apenas na correção server-side.

O simulado precisa de um pool de questões que (a) não pertence a nenhum módulo/curso específico (questões avulsas do professor) e (b) inclui também as questões de módulo já existentes, ignorando matrícula/curso/módulo. Isso exige um modelo novo para as questões avulsas e uma lógica de sorteio que combine as duas fontes.

## Goals / Non-Goals

**Goals:**
- Permitir que professor crie questões de múltipla escolha sem vínculo a curso/módulo, apenas com uma `category` (mesmo domínio de `COURSE_CATEGORIES`).
- Permitir que aluno (role `student`+) monte um simulado com N questões sorteadas de **todo** o banco (avulsas + `QuizQuestion` de qualquer curso/módulo), sem checar matrícula.
- Corrigir o simulado no servidor e apresentar feedback com % de acerto por categoria.
- Manter histórico de tentativas de simulado, análogo ao histórico de `QuizAttempt`.
- Não alterar o comportamento do quiz-por-módulo existente (`module-quiz`) nem do catálogo (`course-learning-player`).

**Non-Goals:**
- Balanceamento por categoria na composição do simulado (ex.: "N questões de cada categoria") — o sorteio é uniforme sobre o pool inteiro, não estratificado.
- Ponderação estatística quando uma categoria tem poucas questões no pool (ex.: 1 questão = 0% ou 100%) — é uma limitação conhecida, não resolvida nesta mudança.
- Edição em massa ou importação de questões avulsas (CSV/bulk) — CRUD unitário apenas.
- Timer/cronômetro de prova — fora de escopo.

## Decisions

### 1. Novo modelo `PracticeQuestion` (questões avulsas) em vez de tornar `QuizQuestion.quizId` opcional
Alternativa considerada: tornar `quizId` opcional em `QuizQuestion` e adicionar `category` nela, permitindo questões "soltas" na mesma tabela. Rejeitada porque quebraria a garantia atual de `QuizQuestion` sempre pertencer a um `Quiz` (usada em `authoring-actions.ts`, `quiz-manager.tsx`, ordenação por `order` dentro do quiz) e exigiria migração mais invasiva + checagem condicional em todo lugar que hoje assume `quizId` presente. Um modelo novo é puramente aditivo: nenhuma tabela/fluxo existente muda.

`PracticeQuestion`: `id`, `teacherId` (autor, para ownership igual a `Course.teacherId`), `category String` (validada com `isCourseCategory`), `question`, `options String[]`, `correctIndex Int`, `explanation String`, `createdAt`, `updatedAt`.

### 2. Categoria de questões de módulo é derivada (join), não duplicada
Para `QuizQuestion`, a categoria usada no simulado é lida via `question.quiz.module.course.category` no momento do sorteio — não é copiada para a tabela. Evita inconsistência caso um curso mude de categoria depois. `PracticeQuestion.category` é um campo direto porque não há curso para derivar.

### 3. Sorteio em aplicação (não SQL `UNION` + `random()`)
Para montar o pool: duas queries leves (`select id, category-relevant fields`) — uma em `PracticeQuestion`, outra em `QuizQuestion` com include mínimo até `module.course.category` — depois shuffle Fisher-Yates em memória e corte nos N primeiros, seguido de uma segunda query buscando os dados completos só das questões sorteadas. Alternativa (`$queryRaw` com `UNION ALL ... ORDER BY random() LIMIT N`) traria paridade de performance melhor em bases grandes, mas o volume de questões desta plataforma é pequeno (banco de cursos educacionais, não milhões de linhas) e a abordagem em aplicação evita SQL manual fora do Prisma Client, mantendo o padrão do resto do código (sem `$queryRaw` em uso hoje).

### 4. Se N pedido > pool disponível, clamp para o tamanho do pool
Em vez de rejeitar o pedido, o simulado é montado com `min(N, poolSize)` questões e a UI informa quantas foram efetivamente incluídas. Se `poolSize === 0`, a opção de simulado fica desabilitada com uma mensagem ("nenhuma questão disponível ainda").

### 5. `SimuladoAttempt` guarda snapshot das respostas, não apenas FKs
Como as questões sorteadas podem vir de `QuizQuestion` (que pode ser editada/removida depois pelo professor) ou `PracticeQuestion`, o `answers` (Json) de `SimuladoAttempt` snapshota por questão: `{ source: "quiz_question" | "practice_question", questionId, category, questionText, selectedIndex, correctIndex, correct }`. Isso garante que a tela de resultado/revisão continue correta mesmo que a questão de origem seja editada ou apagada depois — mesmo padrão de "corrigir e congelar no server" já usado em `QuizAttempt.answers`.

`categoryBreakdown` (Json) agrega `{ [category]: { correct, total } }`, calculado uma vez na submissão e persistido (evita recomputar via join no histórico).

### 6. Correção e amostragem sempre no servidor
Igual ao quiz de módulo: a tela de execução do simulado recebe questões sanitizadas (sem `correctIndex`/`explanation`); a Server Action de submissão recebe apenas `questionId + selectedIndex` por resposta, re-busca as respostas corretas no servidor e calcula a nota — nunca confia em nota calculada no cliente.

### 7. Filtro de categorias é opcional, e vazio = todas
`startSimulado` aceita uma lista opcional de categorias (mesmo domínio de `COURSE_CATEGORIES`). O pool (`listPoolRefs`) passa a aceitar esse filtro e aplica `where: { category: { in: categories } }` em `PracticeQuestion` e `where: { quiz: { module: { course: { category: { in: categories } } } } }` em `QuizQuestion` quando a lista não está vazia; lista vazia ou ausente preserva o comportamento atual (todas as categorias). Cada categoria recebida é validada com `isCourseCategory` antes de ser usada — evita filtrar por um valor arbitrário não pertencente ao domínio de categorias. Não há necessidade de mudar `SimuladoAttempt`: o `categoryBreakdown` já é calculado a partir das questões efetivamente sorteadas, então naturalmente só contém as categorias filtradas.

### 8. Controle de acesso reaproveita padrões existentes
- Rota do simulado: qualquer usuário autenticado com `role !== "spectator"` (`student`, `teacher`, `admin`) — mesmo estilo de checagem usada em `enrollInCourse` para bloquear `spectator`.
- Criação/edição/remoção de questão avulsa: reaproveita `requireTeacher()` (teacher|admin) de `authoring-actions.ts`; ownership por `teacherId` com bypass para `admin`, mesmo padrão de `requireCourseOwnership`.

## Risks / Trade-offs

- **[Risco] Categorias com poucas questões geram feedback pouco confiável (ex.: 1 questão errada = "0% em Redação").** → Mitigação: não resolvido nesta mudança (non-goal); documentar no spec que o breakdown é sobre as questões *sorteadas naquele simulado*, não uma amostra representativa da categoria inteira.
- **[Risco] Sorteio em aplicação (buscar todos os ids antes de embaralhar) escala mal se o banco de questões crescer muito.** → Mitigação: query de amostragem busca apenas colunas leves (id + fields para resolver categoria), não o texto completo das questões; aceitável para a escala atual da plataforma. Revisitar com `$queryRaw`/`TABLESAMPLE` se o volume crescer.
- **[Risco] Deletar um `Course`/`Module`/`Quiz` em cascata (`onDelete: Cascade` já existente) apaga `QuizQuestion` referenciadas em um `SimuladoAttempt` antigo.** → Mitigação: por isso o `answers` do `SimuladoAttempt` snapshota o texto da questão em vez de só o FK; a revisão do histórico não depende da questão original continuar existindo.

