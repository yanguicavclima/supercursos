## ADDED Requirements

### Requirement: Conteúdo da aula do tipo mídia exibe os arquivos de apoio anexados
Para uma `Lesson` com `type: media`, a tela de conteúdo de aula SHALL exibir a lista de arquivos anexados (`LessonAttachment`), com pré-visualização inline para arquivos de imagem e um link de abertura/download para arquivos PDF. Quando a `Lesson` também tiver `content` preenchido, esse texto SHALL ser exibido como descrição, acima ou junto da lista de arquivos. O acesso a cada arquivo SHALL respeitar a mesma exigência de matrícula ativa já aplicada ao restante da tela de aula.

#### Scenario: Aula de mídia com imagem exibe preview inline
- **WHEN** um aluno com matrícula ativa acessa uma `Lesson` do tipo `media` que tem um anexo de imagem
- **THEN** a imagem é exibida inline na tela de conteúdo de aula, sem exigir uma ação extra de download

#### Scenario: Aula de mídia com PDF exibe link de abertura
- **WHEN** um aluno com matrícula ativa acessa uma `Lesson` do tipo `media` que tem um anexo PDF
- **THEN** a tela exibe um link/botão para abrir ou baixar o PDF, que abre o arquivo em uma nova aba

#### Scenario: Aula de mídia com múltiplos anexos lista todos
- **WHEN** uma `Lesson` do tipo `media` tem mais de um arquivo anexado
- **THEN** todos os arquivos anexados são listados na tela, na ordem de exibição configurada

#### Scenario: Aula de mídia com descrição exibe o texto junto dos arquivos
- **WHEN** uma `Lesson` do tipo `media` tem `content` preenchido além dos arquivos anexados
- **THEN** o texto de `content` é renderizado como descrição, e a lista de arquivos continua acessível na mesma tela
