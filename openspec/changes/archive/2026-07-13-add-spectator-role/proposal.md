## Why

Hoje qualquer cadastro novo já nasce com `role: student` e matrícula liberada em qualquer curso, sem nenhuma etapa de aprovação. A plataforma quer um portão de entrada: visitantes que se cadastram devem poder navegar e conhecer o catálogo de cursos antes de ganhar acesso de fato, e só um admin decide quando liberar a matrícula. Isso exige um novo papel (`spectator`) como padrão de cadastro, uma trava de matrícula para esse papel, e uma tela para o admin promover `spectator` → `student`.

## What Changes

- Adiciona `spectator` ao enum `UserRole`.
- **BREAKING**: o cadastro (signup) passa a criar usuários com `role: spectator` em vez de `role: student`. Usuários já existentes com `role: student` não são afetados retroativamente.
- `spectator` pode navegar e ver a grade de todos os cursos (mesmo comportamento de currículo pré-matrícula que já existe hoje para qualquer usuário autenticado), mas **não pode se matricular** — a ação "Matricular-se" é bloqueada tanto na UI quanto na Server Action de matrícula.
- Adiciona uma tela de administração (`/admin/users` ou equivalente) onde um usuário `admin` vê a lista de usuários com `role: spectator` pendentes e pode aprová-los individualmente, promovendo o `role` para `student`. Após aprovação, o usuário passa a poder se matricular normalmente.
- Não há autopromoção nem aprovação automática: a única forma de um `spectator` virar `student` é a ação explícita de um `admin` nessa tela.

## Capabilities

### New Capabilities
- `spectator-role`: papel `spectator` no `UserRole`, usado como padrão de cadastro, com acesso de navegação ao catálogo de cursos mas sem permissão de matrícula.
- `user-approval`: tela administrativa onde um `admin` lista usuários `spectator` e aprova a promoção de `role` para `student`.

### Modified Capabilities
- `user-authentication`: o requisito de signup passa a criar o novo usuário com `role: spectator` em vez de `role: student`.
- `course-enrollment`: a ação de matrícula passa a rejeitar usuários com `role: spectator`, além do fluxo já existente para usuários autenticados sem restrição de papel.

## Impact

- **Schema** (`prisma/schema.prisma`): `UserRole` ganha o valor `spectator`; nova migration.
- **Auth/cadastro**: a Server Action de signup passa a atribuir `role: spectator` como padrão, no lugar do default atual (`student`) do Prisma.
- **Matrícula**: a Server Action/serviço de matrícula (`course-enrollment`) ganha checagem de `role !== spectator` antes de criar `Enrollment`; a UI oculta ou desabilita o botão "Matricular-se" para `spectator`, com uma mensagem indicando que o acesso está pendente de aprovação.
- **Rotas novas**: tela admin de aprovação de usuários (listagem de `spectator` + ação de aprovar), reaproveitando o padrão de guard de `role: admin` já usado em `platform-admin`.
- **Sem dado retroativo**: usuários existentes mantêm seu `role` atual; a mudança de default só vale para novos cadastros a partir do deploy.
