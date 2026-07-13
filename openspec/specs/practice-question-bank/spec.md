## Purpose

Banco de questões de múltipla escolha avulsas, criadas pelo professor sem vínculo com nenhum `Course`, `Module` ou `Quiz`, cada uma com uma categoria obrigatória compatível com `COURSE_CATEGORIES`. Questões avulsas (`PracticeQuestion`) alimentam o mesmo pool sorteado pelo [[simulado]], junto com as `QuizQuestion` de módulos existentes.

## Requirements

### Requirement: Professor cria questão avulsa com categoria obrigatória
Um usuário com role `teacher` ou `admin` SHALL poder criar uma `PracticeQuestion` (questão de múltipla escolha) sem vinculá-la a nenhum `Course`, `Module` ou `Quiz`. A questão SHALL ter uma `category` obrigatória, cujo valor deve pertencer ao mesmo conjunto usado pelos cursos (`COURSE_CATEGORIES`). A questão SHALL ter entre 2 e 6 opções, exatamente um índice correto e uma explicação.

#### Scenario: Criação com categoria válida
- **WHEN** um `teacher` submete uma nova questão avulsa com texto, opções, índice correto, explicação e uma categoria pertencente a `COURSE_CATEGORIES`
- **THEN** a `PracticeQuestion` é criada, associada ao `teacher` como autor, sem qualquer vínculo a curso/módulo/quiz

#### Scenario: Categoria inválida é rejeitada
- **WHEN** um `teacher` submete uma questão avulsa com uma `category` que não pertence a `COURSE_CATEGORIES`
- **THEN** a submissão é rejeitada e nenhuma `PracticeQuestion` é criada

#### Scenario: Aluno não pode criar questão avulsa
- **WHEN** um usuário com role `student` ou `spectator` tenta criar uma `PracticeQuestion`
- **THEN** a ação é negada

### Requirement: Categoria da questão é sempre exibida
Em qualquer listagem ou tela que exiba uma questão de múltipla escolha (avulsa ou de módulo), o sistema SHALL exibir a categoria correspondente: para `PracticeQuestion`, a `category` do próprio registro; para `QuizQuestion`, a `category` do `Course` ao qual seu módulo pertence.

#### Scenario: Questão avulsa mostra sua própria categoria
- **WHEN** o professor visualiza a lista de questões avulsas que criou
- **THEN** cada questão exibe a categoria anexada a ela no momento da criação

### Requirement: Professor gerencia (edita e remove) suas próprias questões avulsas
Um `teacher` SHALL poder editar e remover apenas as `PracticeQuestion` das quais é autor; um `admin` SHALL poder editar e remover qualquer `PracticeQuestion`.

#### Scenario: Professor edita questão própria
- **WHEN** o `teacher` autor de uma `PracticeQuestion` altera seu texto, opções, categoria ou explicação
- **THEN** a questão é atualizada

#### Scenario: Professor não pode editar questão de outro professor
- **WHEN** um `teacher` tenta editar ou remover uma `PracticeQuestion` da qual não é autor
- **THEN** a ação é negada

#### Scenario: Admin edita ou remove qualquer questão avulsa
- **WHEN** um `admin` edita ou remove uma `PracticeQuestion` de qualquer autor
- **THEN** a ação é permitida e aplicada normalmente

### Requirement: Questão avulsa removida sai do pool de sorteio do simulado
Ao remover uma `PracticeQuestion`, ela SHALL deixar de poder ser sorteada em novos simulados, mas simulados já respondidos anteriormente que a incluíram SHALL preservar seu registro histórico (ver `simulado`).

#### Scenario: Remoção não afeta histórico
- **WHEN** uma `PracticeQuestion` incluída em um `SimuladoAttempt` passado é removida
- **THEN** o histórico daquele `SimuladoAttempt` continua exibindo a questão normalmente, mas ela não é mais sorteada em simulados futuros
