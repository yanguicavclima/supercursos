## Context

`UserRole` hoje tem `student`, `teacher`, `admin`. Cadastro (`AuthService.registerUser` em `src/modules/auth/auth.service.ts`) cria o `User` sem passar `role` explicitamente, dependendo só do `@default(student)` do Prisma. Não existe hoje nenhum campo de aprovação/status no `User`, nenhuma rota `/admin/**`, e a matrícula (`enrollInCourse` em `src/modules/courses/actions.ts`) não faz nenhuma checagem de `role` — qualquer usuário autenticado pode se matricular. `role` é sempre checado por comparação de string direta (`user.role !== "teacher" && user.role !== "admin"`) no topo de cada Server Component/Server Action, sem middleware central — esse é o padrão a seguir (ver `authoring-actions.ts`, páginas sob `teacher/**`).

Não existe também nenhuma tela sob `src/app/admin`; a única forma de administração hoje é o `role: admin` funcionar como superset de `teacher`, reaproveitando as telas de `teacher/**`. A tela de aprovação de usuários é a primeira funcionalidade exclusiva de admin que não é "curso" — cria o primeiro namespace `/admin/**`.

## Goals / Non-Goals

**Goals:**
- Novo cadastro passa a nascer com `role: spectator`, sem alterar o `role` de usuários já existentes.
- `spectator` navega o catálogo normalmente (nenhuma mudança necessária — a grade de curso já é visível a qualquer autenticado, sem checagem de `role`), mas é bloqueado de se matricular, tanto na Server Action quanto na UI.
- Tela `/admin/users` lista `spectator`s pendentes e permite ao `admin` promover um para `student` com uma ação explícita.

**Non-Goals:**
- Rejeitar/banir um `spectator` (fluxo é só aprovar; não há "negar cadastro" nesse escopo).
- Notificar o usuário (email) quando aprovado — fica para iteração futura, quando `email-delivery` for reaproveitado.
- Paginação/busca na listagem de pendentes — volume esperado é pequeno o suficiente para uma lista simples, igual ao padrão já usado em `teacher/courses`.
- Mudar o `role` de `student` de volta para `spectator`, ou qualquer outro ciclo de vida de aprovação além de "pendente → aprovado".

## Decisions

### 1. `role: spectator` é setado explicitamente em `registerUser`, sem mudar o `@default` do Prisma
`prisma.user.create` em `AuthService.registerUser` passa a incluir `role: "spectator"` explicitamente, em vez de depender do default do schema. O `@default` do Prisma continua `student`. Alternativa considerada: mudar `@default(student)` para `@default(spectator)` no schema — rejeitada porque deixaria implícito e distante do ponto de decisão real (o fluxo de signup), tornando fácil esquecer o motivo ao ler o schema isoladamente; setar explicitamente também é consistente com o padrão do projeto de checagens/atribuições de `role` sempre explícitas no código, nunca escondidas em default de banco.

### 2. Gate de matrícula vive na Server Action `enrollInCourse`, não só na UI
`enrollInCourse` (`src/modules/courses/actions.ts`) ganha uma checagem `user.role === "spectator"` → retorna `{ ok: false, error: "..." }` antes de chamar `coursesService.enroll`. O botão "Matricular-se" (`EnrollButton`, renderizado em `src/app/courses/[courseId]/page.tsx`) passa a ser condicionado também por `user.role !== "spectator"`, mostrando em vez disso uma mensagem ("Seu acesso está aguardando aprovação de um administrador"). Mesmo padrão já usado em `course-enrollment`/`course-learning-player` para o gate de matrícula ativa: checagem centralizada na Server Action é a fonte de verdade; a UI só evita mostrar uma ação que vai falhar.

### 3. Nova tela `/admin/users`, guardada por `role === "admin"`, seguindo o padrão de página existente
Cria-se `src/app/admin/users/page.tsx`, Server Component que redireciona (`redirect("/courses")`) se `user.role !== "admin"` — mesmo padrão usado em `teacher/courses/page.tsx`. Alternativa considerada: reaproveitar `/teacher/courses` como fizeram para curso-listagem-de-admin — rejeitada porque usuários não são cursos; é um domínio novo, então ganha namespace próprio (`/admin/**`) em vez de forçar dentro de `/teacher/**`.

### 4. Listagem/ação de aprovação seguem o padrão "lista de cards" + Server Action com resultado tipado
Sem componente de tabela no design system atual (`src/components/ui` só tem `badge, button, card, input, label, ...`), a listagem de pendentes usa o mesmo padrão de grid de `<Card>` já usado em `teacher/courses/page.tsx`. A ação `approveUser(userId)` em um novo `src/modules/users/actions.ts` (`"use server"`) segue o padrão `{ ok: true } | { ok: false; error: string }` de `courses/actions.ts`: valida que quem chama é `admin`, valida que o alvo tem `role: spectator`, atualiza para `student`, `revalidatePath("/admin/users")`.

### 5. Novo módulo `src/modules/users/` em vez de estender `src/modules/auth/`
A leitura/mutação de usuários por um admin (listar pendentes, aprovar) é um caso de uso de administração de usuários, não de autenticação — `auth.service.ts` continua só cuidando de sessão/login/signup. Cria-se `src/modules/users/users.service.ts` (`listPendingSpectators()`) e `src/modules/users/actions.ts` (`approveUser`), reaproveitando `authService.getCurrentUser()` para o guard de admin, igual ao padrão de `stats.service.ts` reaproveitando os guards de `authoring-actions.ts`.

## Risks / Trade-offs

- **[Risco] Qualquer usuário já cadastrado antes desta mudança continua `student`, então o efeito só aparece em cadastros novos — pode gerar confusão se o time achar que usuários antigos também precisam de aprovação.** → Mitigação: proposal.md já deixa explícito que não há migração retroativa; comunicar isso como parte do release.
- **[Trade-off] Sem notificação por email na aprovação, o usuário só percebe a mudança ao tentar se matricular de novo ou relogar.** → Aceito no escopo atual (Non-Goal); revisitar se o fluxo de aprovação tiver volume alto o suficiente para justificar o custo de integrar com `email-delivery`.
- **[Risco] Novo namespace `/admin/**` introduz uma segunda forma de "ser admin" na UI (a de `teacher/courses` com `isAdmin` e a nova, dedicada) — pode divergir de padrão ao longo do tempo.** → Mitigação: ambos reaproveitam o mesmo guard (`role === "admin"`) e o mesmo `authService.getCurrentUser()`; se surgir uma terceira tela admin, vale considerar um layout `/admin/**` compartilhado nesse momento.

## Migration Plan

1. Migration Prisma: adicionar `spectator` ao enum `UserRole` (aditiva, sem default novo).
2. Deploy do backend: `registerUser` passa a criar `spectator`; `enrollInCourse` passa a rejeitar `spectator`. A partir daqui, todo cadastro novo nasce sem poder se matricular até ser aprovado.
3. Deploy da tela `/admin/users`: a partir daqui, um `admin` existente (promovido manualmente via banco, como hoje) consegue aprovar os `spectator`s acumulados desde o passo 2.
4. Sem passo de rollback de dado: migration é aditiva (novo enum value); pode ser revertida via novo deploy que volte `registerUser` a criar `student` diretamente, sem precisar reverter a migration em si (usuários já criados como `spectator` continuam válidos, é só o enum ganhando um valor a mais).

## Open Questions

- Deve existir alguma comunicação (mesmo que só um texto na tela de signup) avisando o novo usuário que o acesso de matrícula depende de aprovação? Fica em aberto para `tasks.md` decidir se cabe no escopo atual ou fica para depois.
