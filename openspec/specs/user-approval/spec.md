## Purpose

Permite que um `admin` revise usuários `spectator` pendentes e promova um deles para `student`, liberando o acesso à matrícula em cursos (ver `spectator-role`).

## Requirements

### Requirement: Admin lista usuários spectator pendentes
O sistema SHALL exibir, em uma tela dedicada acessível apenas a usuários `admin`, a lista de todos os usuários cujo `role` é `spectator`, incluindo nome e email de cada um.

#### Scenario: Admin acessa a tela de aprovação
- **WHEN** um usuário `admin` acessa a tela de aprovação de usuários
- **THEN** vê a lista de todos os usuários com `role: spectator` cadastrados na plataforma

#### Scenario: Não-admin tenta acessar a tela de aprovação
- **WHEN** um usuário autenticado cujo `role` não é `admin` tenta acessar a tela de aprovação de usuários
- **THEN** o sistema o redireciona, sem exibir a listagem de usuários pendentes

#### Scenario: Nenhum spectator pendente
- **WHEN** um `admin` acessa a tela de aprovação e não há nenhum usuário com `role: spectator`
- **THEN** o sistema exibe a tela com uma indicação de que não há usuários pendentes, sem erro

### Requirement: Admin aprova um spectator, promovendo para student
O sistema SHALL permitir que um usuário `admin` aprove um usuário `spectator` específico através de uma ação explícita, alterando o `role` desse usuário de `spectator` para `student`. A ação SHALL ser restrita a usuários cujo `role` atual é `spectator`.

#### Scenario: Aprovação bem-sucedida
- **WHEN** um `admin` aciona "Aprovar" para um usuário com `role: spectator`
- **THEN** o `role` desse usuário é atualizado para `student`, e ele deixa de aparecer na lista de pendentes

#### Scenario: Usuário aprovado pode se matricular
- **WHEN** um usuário cujo `role` foi promovido de `spectator` para `student` aciona "Matricular-se" em um `Course`
- **THEN** a matrícula é aceita normalmente, sujeita às mesmas regras de qualquer `student`

#### Scenario: Não-admin tenta aprovar um usuário
- **WHEN** um usuário autenticado cujo `role` não é `admin` chama a ação de aprovação, diretamente ou via UI
- **THEN** a operação é rejeitada e o `role` do usuário alvo permanece inalterado
