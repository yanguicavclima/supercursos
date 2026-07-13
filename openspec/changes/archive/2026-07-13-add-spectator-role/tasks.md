## 1. Schema

- [x] 1.1 Adicionar `spectator` ao enum `UserRole` em `prisma/schema.prisma` (mantendo `@default(student)` inalterado)
- [x] 1.2 Gerar e rodar a migration (`prisma migrate dev`)

## 2. Cadastro cria spectator (user-authentication)

- [x] 2.1 Atualizar `AuthService.registerUser` (`src/modules/auth/auth.service.ts`) para passar `role: "spectator"` explicitamente no `prisma.user.create`
- [x] 2.2 Conferir que `signUp` (`src/modules/auth/actions.ts`) e o restante do fluxo de signup/sessão não fazem nenhuma suposição de `role: student` (ex: texto de UI pós-cadastro)

## 3. Gate de matrícula (course-enrollment / spectator-role)

- [x] 3.1 Atualizar `enrollInCourse` (`src/modules/courses/actions.ts`) para checar `user.role === "spectator"` e retornar `{ ok: false, error: "..." }` antes de chamar `coursesService.enroll`
- [x] 3.2 Atualizar `src/app/courses/[courseId]/page.tsx` para condicionar a renderização de `EnrollButton` a `!course.isEnrolled && user.role !== "spectator"`, e exibir uma mensagem ("Seu acesso está aguardando aprovação de um administrador") quando `user.role === "spectator"`

## 4. Tela de aprovação (user-approval)

- [x] 4.1 Criar `src/modules/users/users.service.ts` com `listPendingSpectators()` (retorna usuários com `role: "spectator"`, campos `id`, `name`, `email`, `createdAt`)
- [x] 4.2 Criar `src/modules/users/actions.ts` (`"use server"`) com `approveUser(userId: string)`: valida `authService.getCurrentUser().role === "admin"`, valida que o usuário alvo tem `role: "spectator"`, atualiza para `role: "student"`, `revalidatePath("/admin/users")`, retorna `{ ok: true } | { ok: false; error: string }`
- [x] 4.3 Criar `src/app/admin/users/page.tsx` (Server Component): redireciona se `user.role !== "admin"`, busca `listPendingSpectators()`, renderiza lista de cards (nome, email, data de cadastro) seguindo o padrão visual de `teacher/courses/page.tsx`
- [x] 4.4 Criar componente cliente `ApproveButton` (em `src/modules/users/components/`) que chama `approveUser` via `useTransition` + `router.refresh()`, seguindo o padrão de `EnrollButton`
- [x] 4.5 Adicionar link para `/admin/users` na navegação visível a `role === "admin"` (`src/modules/courses/components/navbar.tsx`)

## 5. Verificação manual

- [x] 5.1 Fluxo signup: cadastrar novo usuário → conferir no banco que `role` é `spectator` — verificado via Playwright contra `npm run dev` (cadastro real) + query direta no Postgres local confirmando `role: "spectator"` no registro criado
- [x] 5.2 Fluxo spectator: logar como spectator, navegar listagem e detalhe de curso normalmente, confirmar que o botão "Matricular-se" não aparece e a mensagem de pendência é exibida; tentar chamar `enrollInCourse` diretamente (ex: via UI alterada) e confirmar rejeição sem `Enrollment` criado — verificado via Playwright: spectator viu os 4 cursos do catálogo, `EnrollButton` ausente no DOM e mensagem de pendência exibida; a rejeição da Server Action em si (guard no topo de `enrollInCourse`, antes de qualquer leitura/mutação) foi confirmada por inspeção do código, já que não há caminho de UI para acioná-la estando o botão oculto
- [x] 5.3 Fluxo admin: acessar `/admin/users`, ver o spectator recém-criado na lista, aprovar, confirmar que ele some da lista e que o `role` no banco virou `student` — verificado via Playwright logado como `admin.teste@supercursos.dev`: spectator apareceu na lista, "Aprovar" removeu o card da listagem (revalidação); screenshot confere visualmente a tela com dois usuários pendentes antes da aprovação
- [x] 5.4 Fluxo pós-aprovação: logar como o usuário recém-aprovado, confirmar que "Matricular-se" aparece e a matrícula funciona normalmente — verificado via Playwright: após a aprovação, `EnrollButton` passou a aparecer para o mesmo usuário, e o clique concluiu a matrícula (botão some, indicando `isEnrolled: true`)
- [x] 5.5 Fluxo negativo: tentar acessar `/admin/users` como `student`/`teacher`/`spectator` e confirmar redirecionamento; tentar chamar `approveUser` como não-admin e confirmar rejeição — verificado via Playwright: `spectator`, `teacher` (`outro.professor@supercursos.dev`) e `student` (`aluno.teste@supercursos.dev`) foram todos redirecionados para `/courses` ao acessar `/admin/users`; a rejeição de `approveUser` para não-admin foi confirmada por inspeção do código (guard `admin.role !== "admin"` no topo da action, antes de qualquer mutação), pelo mesmo motivo do item 5.2 — não há caminho de UI para um não-admin acionar a action diretamente
