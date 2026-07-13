## Why

Hoje toda `Lesson` só pode ter material via o campo `content` (Markdown, com vídeo do YouTube embutido por notação). Professores não têm como anexar arquivos de apoio como PDFs (apostilas, exercícios) ou imagens (diagramas, slides) a uma aula — o único jeito seria colar um link externo dentro do Markdown, o que exige hospedar o arquivo em outro lugar. Isso limita o tipo de material que pode ser oferecido e não usa a infraestrutura de Storage que o Supabase (já usado como provider de Postgres, ver `database-provisioning`) oferece nativamente.

## What Changes

- **BREAKING**: `Lesson` ganha um campo `type` (`content` | `media`), revertendo a decisão anterior de não ter um campo de "tipo de aula" (ver `course-content-structure`, Requirement "Aula suporta conteúdo textual, em vídeo ou misto via Markdown"). Aulas existentes são migradas para `type: content`.
- `Lesson.content` deixa de ser obrigatório no banco: aulas `type: content` continuam exigindo `content` (validado na aplicação); aulas `type: media` podem ter `content` vazio (usado só como descrição opcional) e exigem ao menos um arquivo anexado.
- Novo model `LessonAttachment`: cada `Lesson` pode ter múltiplos arquivos anexados (nome original, caminho no bucket, mime type, tamanho, ordem de exibição), com exclusão em cascata quando a `Lesson` é apagada.
- Novo bucket privado no Supabase Storage (`lesson-attachments`) para armazenar os arquivos. Upload/download/exclusão são mediados inteiramente pelo backend (Server Actions) usando a service role key — nunca exposto diretamente ao navegador — reaproveitando a autorização de dono de aula (professor/admin) já existente, e a checagem de matrícula ativa já existente para o aluno.
- Tipos de arquivo aceitos: PDF (`application/pdf`) e imagens (`image/png`, `image/jpeg`, `image/webp`); limite de tamanho por arquivo (ex.: 20 MB).
- Editor de aula (`lesson-content-editor`) ganha um seletor de tipo de aula (Conteúdo / Mídia) e, no modo Mídia, uma área de upload/gerenciamento dos arquivos anexados (adicionar, remover, ver nome/tamanho).
- Tela de conteúdo de aula do aluno (`course-learning-player`) passa a exibir, para aulas `type: media`, a lista de arquivos anexados com pré-visualização inline para imagens e link de abertura/download para PDFs.
- Nova dependência: `@supabase/supabase-js` (cliente de Storage server-side), e novas variáveis de ambiente server-only (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).

## Capabilities

### New Capabilities
- `lesson-media-attachments`: upload, listagem, download e exclusão de arquivos de apoio (PDF/imagem) anexados a uma aula do tipo mídia, armazenados em um bucket privado do Supabase Storage e servidos via URL assinada de curta duração após checagem de autorização (dono do curso ou aluno matriculado).

### Modified Capabilities
- `course-content-structure`: `Lesson` ganha o campo `type` (`content` | `media`) e passa a ter `content` opcional no banco; novo model `LessonAttachment` vinculado a `Lesson`.
- `lesson-content-editor`: novo controle de tipo de aula e nova área de upload/gerenciamento de arquivos anexados quando o tipo é "Mídia".
- `course-learning-player`: a tela de conteúdo de aula passa a renderizar os arquivos anexados de aulas `type: media` (preview de imagem inline, link para PDF), além do `content` Markdown já existente.

## Impact

- `prisma/schema.prisma`: novo enum `LessonType`, campo `Lesson.type`, `Lesson.content` passa a opcional, novo model `LessonAttachment`.
- `prisma/migrations/`: nova migration para o enum/coluna/tabela nova.
- `supabase/config.toml`: novo bucket local `lesson-attachments` (privado, com `file_size_limit` e `allowed_mime_types`).
- Nova migration SQL do Supabase (`supabase/migrations/`) criando o bucket em produção e as políticas de Storage (deny-all para `anon`/`authenticated`, já que todo acesso passa pela service role key no backend).
- `src/infra/storage.ts` (novo): cliente Supabase Storage server-side.
- `src/modules/courses/authoring.service.ts` e `authoring-actions.ts`: novas operações de anexo (upload, remover, listar) e ajuste de `createLesson`/`updateLesson` para o campo `type`.
- `src/modules/courses/courses.service.ts`: exposição dos anexos na leitura de aula para o aluno, reaproveitando a checagem de matrícula existente.
- `src/modules/courses/components/*`: novo controle de tipo de aula + área de upload no editor; novo componente de lista de anexos no player.
- `.env.example`, `package.json` (`@supabase/supabase-js`).
