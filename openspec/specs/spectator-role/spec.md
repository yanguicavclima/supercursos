## Purpose

Define the `spectator` role: a restricted authenticated role assigned to every user on signup. A `spectator` can browse the platform like any other authenticated user but cannot enroll in courses until an `admin` explicitly promotes them to `student` (see `user-approval`).

## Requirements

### Requirement: Papel spectator existe no sistema
O `UserRole` SHALL incluir o valor `spectator`, além de `student`, `teacher` e `admin`. Não há autopromoção: a única forma de um usuário `spectator` passar a `student` é a aprovação explícita de um `admin` (ver `user-approval`).

#### Scenario: Usuário com role spectator autentica normalmente
- **WHEN** um usuário cujo `role` é `spectator` faz login
- **THEN** a sessão é criada normalmente, como para qualquer outro `role`

### Requirement: Spectator navega o catálogo de cursos como qualquer usuário autenticado
O sistema SHALL permitir que um usuário `spectator` veja a listagem de cursos e a grade de cada curso (nomes dos `Module` em ordem, títulos das `Lesson`, existência de `Quiz`) exatamente como qualquer outro usuário autenticado sem `Enrollment`, sem nenhuma restrição de navegação adicional decorrente do `role`.

#### Scenario: Spectator vê catálogo e grade de curso
- **WHEN** um usuário `spectator` acessa a listagem de cursos ou o detalhe de um `Course`
- **THEN** vê o mesmo conteúdo de navegação (listagem completa e grade do curso, sem conteúdo de aula) que qualquer outro usuário autenticado não matriculado veria

### Requirement: Spectator não pode se matricular em cursos
O sistema SHALL impedir que um usuário `spectator` crie um registro `Enrollment`, tanto pela UI quanto pela Server Action de matrícula, independentemente do curso.

#### Scenario: Spectator tenta se matricular
- **WHEN** um usuário `spectator` aciona "Matricular-se" em qualquer `Course`
- **THEN** nenhum registro `Enrollment` é criado, e o sistema comunica que o acesso está pendente de aprovação por um `admin`
