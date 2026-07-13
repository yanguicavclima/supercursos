## Why

Hoje o único jeito de um aluno praticar com questões é fazer o quiz de um módulo específico, dentro de um curso em que está matriculado. Não existe uma forma de revisão ampla, cross-curso, que ajude o aluno a identificar em quais áreas de conteúdo (categorias) ele está mais fraco antes de uma prova/concurso real. Além disso, o banco de questões hoje só cresce atrelado à criação de aulas/módulos de um curso — não há como um professor alimentar o banco de questões com conteúdo de revisão geral sem precisar criar um curso e um módulo só para abrigar essas perguntas.

## What Changes

- Adiciona uma nova opção **"Simulado"** na página inicial do aluno (`/courses`, role mínimo `student` — ou seja, `student`, `teacher` e `admin`, mas não `spectator`), onde o usuário escolhe quantas questões quer responder e o sistema monta o simulado sorteando questões aleatoriamente de **todo o banco de questões existente**, cruzando `QuizQuestion` de qualquer módulo/curso (independente de matrícula do aluno nesse curso) com o novo banco de questões avulsas.
- Além da quantidade, o aluno pode opcionalmente **filtrar por categorias/temas** através de uma lista de seleção múltipla (mesmo conjunto de `COURSE_CATEGORIES`), restringindo o sorteio às categorias marcadas. Sem nenhuma marcada, o comportamento padrão é considerar todas as categorias.
- Adiciona uma nova capacidade para o professor: criar **questões avulsas** (sem vínculo com um curso ou módulo específico), anexando apenas uma categoria compatível com `COURSE_CATEGORIES` (`src/modules/courses/categories.ts`). Essas questões entram no mesmo pool sorteado pelo simulado.
- Cada questão exibida (tanto no simulado quanto na tela de gerenciamento de questões avulsas do professor) SHALL mostrar sua categoria — para questões avulsas, a categoria é o campo direto da questão; para questões de um quiz de módulo, a categoria é herdada da `category` do `Course` ao qual o módulo pertence.
- Ao final do simulado, o aluno recebe uma tela de feedback com o percentual de acerto **por categoria** (não só a nota geral), destacando quais categorias tiveram desempenho abaixo do esperado como sugestão de "o que estudar mais".
- Resultado de simulado é registrado com histórico (como já ocorre com `QuizAttempt` de módulo), mas em um modelo separado, já que simulado não pertence a nenhum `Quiz`/`Module` específico.

## Capabilities

### New Capabilities
- `practice-question-bank`: professor cria, edita e remove questões de múltipla escolha avulsas (sem curso/módulo), cada uma com uma categoria obrigatória compatível com `COURSE_CATEGORIES`; questões avulsas alimentam o pool usado pelo simulado.
- `simulado`: aluno (role `student` ou superior) escolhe a quantidade de questões, o sistema sorteia esse número de questões do pool combinado (questões avulsas + `QuizQuestion` de qualquer módulo/curso, ignorando matrícula), o aluno responde e submete, e recebe um resultado com nota geral e detalhamento de acerto por categoria.

### Modified Capabilities
(nenhuma — `module-quiz` e `course-learning-player` continuam com o mesmo comportamento; o simulado apenas lê `QuizQuestion` existentes sem alterar suas regras de quiz-por-módulo)

## Impact

- **Schema** (`prisma/schema.prisma`): novo modelo `PracticeQuestion` (questão avulsa: `category`, `question`, `options`, `correctIndex`, `explanation`, `teacherId`, timestamps) e novo modelo `SimuladoAttempt` (histórico de tentativas de simulado: `userId`, `totalQuestions`, `score`, detalhamento por categoria, respostas); nova migration.
- **Novo módulo** `src/modules/simulado/` (service + server actions + componentes) e/ou extensão de `src/modules/courses/` para a criação de questões avulsas pelo professor.
- **Rotas novas**: uma tela para o aluno configurar/iniciar o simulado, uma tela de execução (reaproveitando o padrão de `quiz-runner.tsx`) e uma tela de resultado com breakdown por categoria; uma tela para o professor gerenciar questões avulsas (listar com categoria visível, criar, editar, remover).
- **Home do aluno** (`src/app/courses/page.tsx`): novo card/CTA "Simulado", visível para `student`, `teacher` e `admin` (oculto para `spectator`).
- **Navbar** (`src/modules/courses/components/navbar.tsx`): possível novo item de navegação para "Simulado" (aluno) e "Banco de Questões" (professor).
