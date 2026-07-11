## Why

As categorias de curso atuais (`Automação`, `Elétrica`, `Marketing`, `Comercial`) refletem um catálogo industrial/comercial que não corresponde mais ao domínio da plataforma, que agora é voltada a cursos de formação educacional. As categorias precisam ser substituídas por um conjunto alinhado a esse novo domínio. Além disso, com o novo conjunto de categorias (6 no total, mais que as 4 atuais), o filtro do catálogo — hoje uma linha de botões (chips) — deixa de caber bem na tela e precisa virar um dropdown.

## What Changes

- **BREAKING**: Substituir a lista de `COURSE_CATEGORIES` em `src/modules/courses/categories.ts` pelas categorias: `Língua Portuguesa`, `Legislação Educacional`, `BNCC`, `Psicologia Educacional`, `Gestão escolar`, `Redação`. As categorias antigas deixam de ser opções válidas nos formulários de criação/edição de curso.
- Reescrever o conteúdo dos 4 cursos de seed (`prisma/seed.ts`) para temas de fato alinhados às novas categorias — os cursos atuais são todos sobre elétrica/automação industrial e não têm relação temática com nenhuma das 6 novas categorias, então apenas trocar o valor de `category` produziria dados de demonstração incoerentes (ex.: um curso de CLP industrial rotulado como "BNCC"). Estrutura de módulos/aulas/quiz (contagens e resultados de progresso simulado) é preservada.
- Trocar o filtro de categoria do catálogo de cursos (`course-catalog.tsx`), atualmente uma lista de botões (`FilterChip`), por um dropdown (`Select`), devido ao maior número de opções.
- Atualizar as frases de efeito e textos de exemplo da plataforma que ainda descreviam o posicionamento antigo (elétrica/automação industrial) — meta description (`layout.tsx`), eyebrow e subtítulo do catálogo (`courses/page.tsx`), e os placeholders de exemplo nos editores de aula/quiz do professor — para refletir o novo posicionamento: plataforma de estudos para concursos na área da educação.
- O campo `category` do `Course` continua sendo uma `String` livre no banco (sem enum/constraint), então cursos já existentes com categorias antigas continuam funcionando como estão — apenas não poderão mais ser recriados/reeditados para essas categorias antigas pela UI.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities
- `course-learning-player`: O requirement de filtro do catálogo passa a exigir explicitamente que o filtro de categoria seja um dropdown (em vez de deixar a apresentação implícita), refletindo a mudança de UI pedida. A lista específica de categorias continua sendo um detalhe de implementação (`categories.ts`), não normatizado no spec.

## Impact

- `src/modules/courses/categories.ts` — lista `COURSE_CATEGORIES` substituída
- `prisma/seed.ts` — os 4 cursos de seed são reescritos com títulos, descrições, módulos, aulas e quizzes sobre temas educacionais (Língua Portuguesa, BNCC, Redação, Legislação Educacional), preservando a estrutura (quantidade de módulos/aulas/perguntas de quiz e o resultado de progresso simulado do aluno de teste) para não quebrar a lógica de seed em `main()`
- `src/modules/courses/components/course-catalog.tsx` — filtro de categoria migrado de botões para dropdown (`Select`)
- `src/modules/courses/components/course-create-form.tsx` e `course-metadata-form.tsx` — nenhuma mudança estrutural (já usam `Select` com `COURSE_CATEGORIES`), passam a exibir as novas opções automaticamente
- Cursos existentes em produção com categorias antigas (`Automação`, `Elétrica`, `Marketing`, `Comercial`) não são migrados automaticamente; continuam exibindo a categoria antiga como texto livre até serem editados
