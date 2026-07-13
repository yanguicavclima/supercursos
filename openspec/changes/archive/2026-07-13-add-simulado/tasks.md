## 1. Schema

- [x] 1.1 Adicionar modelo `PracticeQuestion` em `prisma/schema.prisma` (`id`, `teacherId`, `category`, `question`, `options String[]`, `correctIndex`, `explanation`, `createdAt`, `updatedAt`, relação com `User`/teacher, índice em `teacherId`)
- [x] 1.2 Adicionar modelo `SimuladoAttempt` em `prisma/schema.prisma` (`id`, `userId`, `requestedCount`, `totalQuestions`, `score`, `answers Json`, `categoryBreakdown Json`, `createdAt`, relação com `User`, índice em `userId`)
- [x] 1.3 Rodar `prisma migrate dev` para gerar a migration e atualizar o client gerado (`src/generated/prisma`)
- [x] 1.4 Atualizar `prisma/seed.ts` com algumas `PracticeQuestion` de exemplo cobrindo mais de uma categoria (para permitir testar o simulado localmente sem depender só de questões de módulo)

## 2. Banco de questões avulsas (professor)

- [x] 2.1 Criar `src/modules/practice-questions/` (ou local equivalente) com service para criar/listar/atualizar/remover `PracticeQuestion`, validando `category` com `isCourseCategory` de `src/modules/courses/categories.ts`
- [x] 2.2 Criar Server Actions (`createPracticeQuestion`, `updatePracticeQuestion`, `deletePracticeQuestion`) reaproveitando o padrão `requireTeacher()` de `src/modules/courses/authoring-actions.ts`, com checagem de ownership por `teacherId` (bypass para `admin`)
- [x] 2.3 Criar tela do professor para gerenciar questões avulsas (listar com categoria visível em cada item, criar, editar, remover), reaproveitando o formulário de questão existente (`quiz-question-form.tsx`) como base, adaptado para incluir o seletor de categoria e sem os campos de `quizId`/`order`
- [x] 2.4 Adicionar link de navegação para essa tela (navbar/dashboard do professor), visível para `teacher` e `admin`

## 3. Pool e sorteio do simulado (backend)

- [x] 3.1 Criar `src/modules/simulado/` com service contendo: contagem do pool total (`PracticeQuestion` + `QuizQuestion` de todos os módulos/cursos), função de sorteio (buscar ids+categoria de ambas as fontes, shuffle Fisher-Yates, cortar em N, buscar dados completos das selecionadas), e função de resolução de categoria por questão (direta para avulsa, via `quiz.module.course.category` para questão de módulo)
- [x] 3.2 Implementar sanitização das questões sorteadas para a tela de execução (remover `correctIndex`/`explanation`), espelhando `quiz.service.ts`
- [x] 3.3 Implementar Server Action `startSimulado(count)`: clampa `count` ao tamanho do pool, retorna as questões sanitizadas + um identificador da "sessão" de simulado (ex.: lista de ids sorteados) para a submissão posterior
- [x] 3.4 Implementar Server Action `submitSimulado(...)`: exige resposta para todas as questões sorteadas, recalcula a nota no servidor buscando o `correctIndex` real de cada questão, monta `answers` (snapshot por questão) e `categoryBreakdown`, cria o `SimuladoAttempt`
- [x] 3.5 Bloquear `startSimulado`/`submitSimulado` para role `spectator`

## 4. UI do simulado (aluno)

- [x] 4.1 Criar tela de configuração do simulado (escolher quantidade de questões), exibindo o total de questões disponíveis no pool e desabilitando a ação se o pool estiver vazio
- [x] 4.2 Criar componente de execução do simulado reaproveitando a estrutura de `quiz-runner.tsx` (navegação entre questões, seleção de opção, barra de progresso), adaptado para não depender de `moduleId`/`quizId`
- [x] 4.3 Criar tela de resultado exibindo nota geral e um detalhamento por categoria (acertos/total e %), destacando visualmente a(s) categoria(s) com menor percentual
- [x] 4.4 Tratar o aviso de "quantidade ajustada" quando o N pedido excede o pool disponível

## 5. Integração na home e navegação

- [x] 5.1 Adicionar card/CTA "Simulado" em `src/app/courses/page.tsx`, visível apenas para `student`, `teacher` e `admin`
- [x] 5.2 Adicionar item de navegação "Simulado" em `src/modules/courses/components/navbar.tsx` com a mesma visibilidade
- [x] 5.3 Garantir que a rota do simulado redirecione/negue acesso a `spectator` (mesmo padrão usado para bloquear matrícula)

## 6. Verificação

- [x] 6.1 Testar manualmente: professor cria questão avulsa em uma categoria, ela aparece com a categoria visível na listagem (verificado via Playwright: criada em "Redação", listada com badge de categoria)
- [x] 6.2 Testar manualmente: aluno inicia simulado, responde questões vindas de cursos distintos (inclusive não matriculados), submete e vê nota + breakdown por categoria coerente com os acertos/erros (verificado via Playwright: fluxo completo config → 5 perguntas → envio → tela de resultado com "Desempenho por categoria" e destaque "Estudar mais")
- [x] 6.3 Testar manualmente: pedir mais questões do que o pool disponível e confirmar o clamp + aviso (verificado via script contra o banco seedado: pedir pool+50 retornou exatamente `poolSize` questões)
- [x] 6.4 Testar manualmente: `spectator` não vê a opção de simulado na home nem consegue acessar a rota diretamente (verificado via Playwright: signup fresco vira `spectator`, sem CTA/link de Simulado, e `/simulado` redireciona para `/courses`)
- [x] 6.5 Rodar typecheck/build do projeto para garantir que o schema novo e os módulos novos compilam sem erros

## 7. Filtro de categorias/temas no simulado

- [x] 7.1 Estender `simuladoService` para aceitar uma lista opcional de categorias em `listPoolRefs`/`getPoolSize`/`drawQuestions`, filtrando `PracticeQuestion.category` e `QuizQuestion.quiz.module.course.category` quando a lista não estiver vazia (vazia/ausente = todas as categorias, comportamento atual)
- [x] 7.2 Atualizar `startSimulado` para aceitar e validar (via `isCourseCategory`) uma lista opcional de categorias, retornando erro se nenhuma questão estiver disponível para a seleção
- [x] 7.3 Adicionar lista de seleção múltipla de categorias (`COURSE_CATEGORIES`) na tela de configuração do simulado, junto ao campo de quantidade
- [x] 7.4 Verificar manualmente: filtrar por uma categoria retorna apenas questões dela; não selecionar nenhuma mantém o comportamento atual (todas as categorias) (verificado via Playwright MCP: marcar só "Redação" e pedir 5 questões produziu 5/5 questões de "Redação" — mesclando `QuizQuestion` de curso e a `PracticeQuestion` avulsa criada antes — e o resultado mostrou só essa categoria no breakdown; verificado também via script contra o banco seedado que filtrar por categoria sem questões zera o pool e que array vazio == sem filtro)

## 8. Correção: "Estudar mais" marcado incorretamente em categoria com 100%

- [x] 8.1 Corrigir `SimuladoResult` (`simulado-flow.tsx`) para só destacar a categoria de menor percentual como "Estudar mais" quando esse percentual for menor que 100% — antes, uma única categoria (ou todas empatadas) em 100% ainda era marcada como "mais fraca" por ser, trivialmente, a de menor valor do conjunto
- [x] 8.2 Atualizar `specs/simulado/spec.md` deixando explícito que uma categoria com 100% nunca é destacada como "estudar mais", incluindo o caso de categoria única
