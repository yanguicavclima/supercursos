## 1. Categorias

- [x] 1.1 Substituir os valores de `COURSE_CATEGORIES` em `src/modules/courses/categories.ts` por `"Língua Portuguesa"`, `"Legislação Educacional"`, `"BNCC"`, `"Psicologia Educacional"`, `"Gestão escolar"`, `"Redação"`.
- [x] 1.2 Reescrever em `prisma/seed.ts` o título, descrição, categoria, módulos, aulas e (quando existir) quiz dos 4 cursos de seed (`COURSE_A`-`COURSE_D`) para temas educacionais reais (ex.: Língua Portuguesa, BNCC, Redação, Legislação Educacional), preservando por curso/módulo a mesma quantidade de módulos, aulas e perguntas de quiz — e o mesmo padrão de acertos/erros nas respostas simuladas — que hoje existe, para que a simulação de progresso do aluno em `main()` continue produzindo os mesmos estados (aula concluída, quiz reprovado depois aprovado, módulo bloqueado, etc.) sem precisar alterar essa lógica.

## 2. Catálogo — filtro em dropdown

- [x] 2.1 Em `src/modules/courses/components/course-catalog.tsx`, substituir a lista de `FilterChip` do filtro de categoria por um `Select` (`@/components/ui/select`), com uma opção "Todas categorias" (valor vazio/null) seguida das categorias derivadas de `categories` (memo existente com valores distintos dos cursos carregados).
- [x] 2.2 Remover o componente `FilterChip` (e o import de `cn` se ficar sem uso) já que não há mais nenhum outro uso dele no arquivo.
- [x] 2.3 Conferir manualmente no layout mobile e desktop que o dropdown de categoria fica alinhado com o campo de busca, mantendo a altura/estilo consistente com os demais campos (`Select` já usado nos formulários de curso).

## 3. Frases de efeito da plataforma

- [x] 3.1 Atualizar `src/app/layout.tsx` (meta description) e `src/app/courses/page.tsx` (eyebrow "Plataforma de capacitações" e o parágrafo "Aprofunde suas habilidades em engenharia elétrica e automação...") para refletir o novo posicionamento: plataforma de estudos para concursos na área da educação.
- [x] 3.2 Atualizar os textos de exemplo (`placeholder`) em `quiz-question-form.tsx` e `lesson-editor.tsx` que citam "tensão elétrica"/"riscos elétricos" para exemplos do domínio educacional.

## 4. Verificação

- [x] 4.1 Rodar `npx prisma db seed` (ou equivalente do projeto) localmente e confirmar que os cursos de seed aparecem no catálogo com as novas categorias.
- [x] 4.2 Testar manualmente: criar/editar um curso e confirmar que o dropdown de categoria do formulário mostra somente as 6 novas opções.
- [x] 4.3 Testar manualmente o catálogo (`/courses`): abrir o dropdown de categoria, filtrar por uma categoria e confirmar que só os cursos daquela categoria aparecem; confirmar que "Todas categorias" volta a listar tudo.
- [x] 4.4 Conferir visualmente as novas frases de efeito em `/courses` e re-rodar `openspec validate replace-course-categories --strict` antes de aplicar.
