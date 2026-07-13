## MODIFIED Requirements

### Requirement: Aula suporta conteúdo textual, em vídeo ou misto via Markdown
Uma `Lesson` SHALL ter um campo `type` (`content` | `media`, padrão `content`) que determina seu modo principal de material.

Para `type: content`, a `Lesson` SHALL ter `content` (Markdown) obrigatório como fonte de todo o seu material. Vídeos do YouTube SHALL ser referenciados dentro do `content` usando a notação `[youtube_video](<url>)`, que o renderizador de aulas interpreta e transforma em embed. Equações matemáticas SHALL ser referenciadas usando notação LaTeX delimitada por `$...$` (inline) ou `$$...$$` (bloco), que o renderizador de aulas interpreta e transforma em fórmula renderizada via KaTeX.

Para `type: media`, o campo `content` SHALL ser opcional (usado apenas como descrição complementar) e a `Lesson` SHALL ter ao menos um arquivo anexado (`LessonAttachment`, ver `lesson-media-attachments`).

O sistema SHALL NOT ter um campo `videoUrl` separado nem um campo `equations` separado — dentro de `type: content`, o tipo de conteúdo (texto/vídeo/misto/equação) continua determinado pelo Markdown em `content`, não por um campo dedicado.

#### Scenario: Aula somente com vídeo
- **WHEN** uma `Lesson` com `type: content` é criada com `content` contendo apenas a notação `[youtube_video](<url>)`
- **THEN** o registro é salvo com sucesso

#### Scenario: Aula somente com texto
- **WHEN** uma `Lesson` com `type: content` é criada com `content` contendo texto em Markdown sem nenhuma notação `[youtube_video](<url>)`
- **THEN** o registro é salvo com sucesso

#### Scenario: Aula mista (texto e vídeo)
- **WHEN** uma `Lesson` com `type: content` é criada com `content` combinando texto em Markdown e a notação `[youtube_video](<url>)`
- **THEN** o registro é salvo com sucesso

#### Scenario: Aula do tipo conteúdo sem `content` é rejeitada
- **WHEN** uma `Lesson` com `type: content` é criada sem `content`
- **THEN** a operação falha por violação de regra de negócio

#### Scenario: Aula com equação matemática
- **WHEN** uma `Lesson` com `type: content` é criada com `content` contendo uma expressão delimitada por `$...$` ou `$$...$$`
- **THEN** o registro é salvo com sucesso, e a tela de aula renderiza a expressão como fórmula matemática em vez de texto literal

#### Scenario: Aula do tipo mídia sem `content` é aceita
- **WHEN** uma `Lesson` com `type: media` e ao menos um `LessonAttachment` é criada sem `content`
- **THEN** o registro é salvo com sucesso, com `content` nulo

#### Scenario: Aula padrão continua do tipo conteúdo
- **WHEN** uma `Lesson` é criada sem informar `type` explicitamente
- **THEN** o registro é salvo com `type: content`, preservando o comportamento anterior a esta mudança
