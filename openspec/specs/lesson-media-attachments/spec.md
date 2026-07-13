## Purpose

Suporte a aulas do tipo "mídia", cujo material principal é um conjunto de arquivos de apoio (PDF ou imagem) anexados à `Lesson` em vez de (ou além de) Markdown. Cobre o modelo de dados de `LessonAttachment`, as restrições de tipo/tamanho de arquivo aceitas, o controle de acesso para upload/exclusão (professor dono do curso ou admin) e para download/visualização (professor dono, admin, ou aluno com matrícula ativa), via URLs assinadas de curta duração.

## Requirements

### Requirement: Aula do tipo mídia tem arquivos de apoio anexados
Uma `Lesson` com `type: media` SHALL ter ao menos um `LessonAttachment` vinculado. Cada `LessonAttachment` SHALL registrar o nome original do arquivo, o caminho no bucket de Storage, o mime type, o tamanho em bytes e uma ordem de exibição. Apagar uma `Lesson` SHALL apagar em cascata todos os seus `LessonAttachment`.

#### Scenario: Criar aula do tipo mídia sem nenhum anexo é rejeitado
- **WHEN** o professor tenta salvar uma `Lesson` com `type: media` sem nenhum arquivo anexado
- **THEN** a operação falha e o professor vê uma mensagem pedindo ao menos um arquivo

#### Scenario: Apagar aula remove seus anexos
- **WHEN** uma `Lesson` do tipo `media` com anexos é deletada
- **THEN** todos os registros de `LessonAttachment` vinculados a ela são deletados em cascata

### Requirement: Somente PDF e imagem são aceitos como anexo, com limite de tamanho
O sistema SHALL aceitar como anexo somente arquivos com mime type `application/pdf`, `image/png`, `image/jpeg` ou `image/webp`, e SHALL rejeitar qualquer upload que exceda o limite de tamanho configurado por arquivo.

#### Scenario: Upload de tipo de arquivo não suportado é rejeitado
- **WHEN** o professor tenta anexar um arquivo com mime type fora da lista permitida (ex.: `.docx`, `.zip`)
- **THEN** o upload é rejeitado e uma mensagem explica quais tipos são aceitos

#### Scenario: Upload acima do limite de tamanho é rejeitado
- **WHEN** o professor tenta anexar um arquivo maior que o limite configurado
- **THEN** o upload é rejeitado e uma mensagem informa o limite máximo

#### Scenario: Upload de PDF dentro do limite é aceito
- **WHEN** o professor anexa um arquivo `application/pdf` dentro do limite de tamanho
- **THEN** o arquivo é armazenado e um `LessonAttachment` é criado vinculado à aula

#### Scenario: Upload de imagem dentro do limite é aceito
- **WHEN** o professor anexa um arquivo `image/png`, `image/jpeg` ou `image/webp` dentro do limite de tamanho
- **THEN** o arquivo é armazenado e um `LessonAttachment` é criado vinculado à aula

### Requirement: Upload e exclusão de anexo restritos ao dono da aula
Somente o professor dono do curso (ou um usuário com `role: admin`) SHALL poder enviar ou remover um `LessonAttachment` de uma `Lesson`.

#### Scenario: Professor de outro curso não pode anexar arquivo
- **WHEN** um professor que não é dono do curso tenta enviar um arquivo para uma `Lesson` de outro professor
- **THEN** a operação é rejeitada por falta de permissão, e nenhum arquivo é armazenado

#### Scenario: Admin pode gerenciar anexos de qualquer aula
- **WHEN** um usuário com `role: admin` envia ou remove um anexo de qualquer `Lesson`
- **THEN** a operação é aceita independentemente de quem é o professor dono do curso

### Requirement: Download de anexo restrito a dono do curso ou aluno matriculado
O sistema SHALL gerar uma URL assinada de curta duração para download/visualização de um `LessonAttachment` somente para o professor dono do curso, um usuário `role: admin`, ou um aluno com matrícula ativa no curso da aula correspondente. Nenhum anexo SHALL ser acessível por uma URL pública permanente.

#### Scenario: Aluno matriculado consegue baixar/visualizar um anexo
- **WHEN** um aluno com matrícula ativa no curso solicita o download de um `LessonAttachment` de uma aula desse curso
- **THEN** o sistema retorna uma URL assinada válida por tempo limitado para aquele arquivo

#### Scenario: Aluno não matriculado é bloqueado
- **WHEN** um aluno sem matrícula ativa no curso solicita o download de um `LessonAttachment` de uma aula desse curso
- **THEN** o pedido é rejeitado e nenhuma URL é retornada

#### Scenario: URL assinada expira
- **WHEN** o tempo de validade da URL assinada gerada para um anexo se esgota
- **THEN** o arquivo deixa de ser acessível por aquela URL, exigindo um novo pedido de download autorizado
