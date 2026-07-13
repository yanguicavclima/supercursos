## MODIFIED Requirements

### Requirement: Aluno se matricula em um curso
O sistema SHALL permitir que um usuário autenticado cujo `role` não seja `spectator` se matricule em um `Course` através de uma ação explícita ("Matricular-se"), criando um registro `Enrollment` vinculando `userId` e `courseId`. A matrícula SHALL ser idempotente: repetir a ação para o mesmo usuário e curso não SHALL criar múltiplos registros nem falhar. Um usuário `spectator` SHALL NOT conseguir se matricular (ver `spectator-role`).

#### Scenario: Matricular-se em um curso pela primeira vez
- **WHEN** um usuário autenticado sem `Enrollment` prévio e cujo `role` não é `spectator` aciona "Matricular-se" em um `Course`
- **THEN** um registro `Enrollment` é criado vinculando esse usuário e esse curso, e o usuário passa a ter acesso ao conteúdo do curso

#### Scenario: Matricular-se em um curso já matriculado
- **WHEN** um usuário aciona "Matricular-se" em um `Course` no qual já possui `Enrollment`
- **THEN** a operação é bem-sucedida e nenhum registro duplicado é criado

#### Scenario: Spectator tenta se matricular
- **WHEN** um usuário cujo `role` é `spectator` aciona "Matricular-se" em um `Course`, diretamente ou via UI
- **THEN** a operação é rejeitada, nenhum registro `Enrollment` é criado, e o sistema comunica que o acesso está pendente de aprovação por um `admin`
