## 1. Schema e migration

- [x] 1.1 Editar `prisma/schema.prisma`: novo enum `LessonType { content media }`; `Lesson.type LessonType @default(content)`; `Lesson.content` vira `String?`; novo model `LessonAttachment` (`id`, `lessonId` FK cascade, `fileName`, `storagePath`, `mimeType`, `sizeBytes`, `order`, `createdAt`), com `@map`/`@@map` snake_case e `@db.Timestamptz(3)` em `createdAt`, seguindo o padrão dos models existentes
- [x] 1.2 Adicionar relação inversa `attachments LessonAttachment[]` em `Lesson`
- [x] 1.3 Gerar a migration (`prisma migrate dev`) e revisar o SQL: confirmar que `Lesson` existentes recebem `type = 'content'` via `DEFAULT` sem perda de `content`, e que a nova tabela/enum seguem `snake_case`/`TIMESTAMPTZ`
- [x] 1.4 Aplicar a migration localmente e rodar `prisma generate`

## 2. Bucket de Storage

- [x] 2.1 Adicionar `[storage.buckets."lesson-attachments"]` em `supabase/config.toml` (`public = false`, `file_size_limit`, `allowed_mime_types` para PDF/PNG/JPEG/WEBP) e validar com `supabase start` local
- [x] 2.2 Criar migration SQL do Supabase (`supabase/migrations/`) que insere o bucket `lesson-attachments` em produção (privado, mesmos mime types/limite), sem policies de `anon`/`authenticated` (deny-by-default) — aplicada localmente via `supabase migration up --local` e confirmada em `storage.buckets`
- [x] 2.3 Adicionar `@supabase/supabase-js` ao `package.json`
- [x] 2.4 Criar `src/infra/storage.ts`: cliente Supabase server-only usando `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` (service role), nunca importado em componentes cliente
- [x] 2.5 Adicionar `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` ao `.env.example` (e `.env` local) com comentário explicando que é server-only; configurar as mesmas variáveis nas envs de produção (Vercel) fica pendente para o momento do deploy
- [x] 2.6 Configurar `serverActions.bodySizeLimit` em `next.config.ts` alinhado ao `file_size_limit` do bucket (21mb, com folga sobre os 20MiB do bucket)

## 3. Backend — anexos e tipo de aula

- [x] 3.1 Em `src/modules/courses/authoring.service.ts`: expor `type`, `content` e `attachments` (`fileName`, `mimeType`, `sizeBytes`, `order`) em `TeacherLessonDetail`/`getLessonForTeacher`, e adicionar `resolveLessonAttachmentOwnership(attachmentId)` (retorna a mesma forma de `LessonOwnership` a partir do `lessonId` do anexo)
- [x] 3.2 Em `src/modules/courses/authoring-actions.ts`: atualizar `createLesson`/`updateLesson` para aceitar `type`, validando: `type: content` exige `content` não vazio (mantendo a regra atual); `type: media` não exige `content`
- [x] 3.3 Implementar Server Action `uploadLessonAttachment(lessonId, formData)`: valida dono/admin via `requireLessonOwnership`, valida mime type (allow-list) e tamanho, envia para o bucket via `src/infra/storage.ts` com path `lessons/<lessonId>/<uuid>-<nome-sanitizado>`, cria o `LessonAttachment`; em caso de falha ao gravar no banco após upload bem-sucedido, remove o objeto recém-criado do bucket (best-effort) antes de retornar erro
- [x] 3.4 Implementar Server Action `deleteLessonAttachment(attachmentId)`: valida dono/admin via `resolveLessonAttachmentOwnership`, remove o objeto do bucket e o registro `LessonAttachment`
- [x] 3.5 Geração de URL assinada implementada dentro de `courses.service.ts#getLessonDetail` (em vez de uma Server Action separada): já reaproveita a checagem `unlocked` existente e gera a `createSignedUrl` no mesmo carregamento de página que autoriza o aluno/professor — mesma propriedade de segurança do design, sem round-trip extra do cliente. Anexos só recebem `url` quando `unlocked` é verdadeiro.
- [x] 3.6 Adicionada validação em `createLesson`/`updateLesson` rejeitando `type: media` sem ao menos um `LessonAttachment` vinculado no momento de salvar (em `createLesson`, os arquivos vêm no mesmo `FormData` do submit; em `updateLesson`, conta os anexos já persistidos via ações imediatas)
- [x] 3.7 Em `src/modules/courses/courses.service.ts`: incluir `type`, `content` e `attachments` (ordenados por `order`, com `url` assinada) no retorno de `getLessonDetail`, para consumo pela tela de aula do aluno

## 4. Editor de aula (professor)

- [x] 4.1 Adicionado seletor de tipo de aula (Conteúdo / Mídia) via `Tabs` em `lesson-editor.tsx`, alternando entre o editor de Markdown existente e a nova área de anexos + descrição opcional
- [x] 4.2 Criado `lesson-attachment-manager.tsx`: input de múltiplos arquivos (accept PDF/imagem), lista dos anexos (nome, tamanho, ação de remover); em modo `create` acumula localmente (upload real só ocorre no submit, dentro de `createLesson`); em modo `edit` chama `uploadLessonAttachment`/`deleteLessonAttachment` imediatamente
- [x] 4.3 Mensagens de erro específicas (tipo não suportado / tamanho excedido) via `validateAttachmentFile` (client-side, em `attachment-rules.ts`) e servidor; `handleSave` em `lesson-editor.tsx` bloqueia o salvamento de aula Mídia sem nenhum arquivo antes mesmo de chamar a Server Action
- [x] 4.4 Página de edição (`.../lessons/[lessonId]/page.tsx`) passa `initialType`/`initialAttachments`; página de criação (`.../lessons/new/page.tsx`) usa o padrão `type: content`, e o `type` selecionado é enviado no `FormData` de `createLesson`/objeto de `updateLesson`

## 5. Player de aula (aluno)

- [x] 5.1 Criado `lesson-attachments.tsx`: preview inline para imagem, link de abrir/baixar para PDF, usando a `url` assinada já resolvida por `courses.service.ts#getLessonDetail` (ver nota na tarefa 3.5 sobre a simplificação em relação a uma Server Action `getLessonAttachmentUrl` separada)
- [x] 5.2 Tela de conteúdo de aula (`.../lessons/[lessonId]/page.tsx`) renderiza `LessonAttachments` quando `lesson.type === "media"`, exibindo `content` (se houver) como descrição acima da lista

## 6. Validação final

- [x] 6.1 Testado via navegador headless (Playwright + Chrome local) contra o dev server real: criar aula do tipo Mídia bloqueia sem anexo ("Anexe ao menos um arquivo..."), rejeita `.txt` ("Tipo de arquivo não suportado..."), aceita PNG+PDF, salva com sucesso; reabrir para editar mostra os 2 anexos; remover um anexo funciona (confirmado por screenshot — a lista atualiza e some o item removido)
- [x] 6.2 Testado: aluno matriculado (`aluno.teste@supercursos.dev`) vê a aula, o preview de imagem renderiza inline via URL assinada (fetch direto da URL assinada retornou 200), e aluno sem matrícula (`aluno.sem.matricula@supercursos.dev`) é redirecionado para o detalhe do curso em vez de acessar a aula — sem erros no console do navegador
- [x] 6.3 **Gap encontrado e corrigido**: `deleteLesson`/`deleteModule`/`deleteCourse` em `authoring-actions.ts` só confiavam no cascade do Postgres (que remove os registros `LessonAttachment`) mas nunca removiam os objetos correspondentes no bucket, deixando arquivos órfãos no Storage indefinidamente. Corrigido: as três actions agora coletam os `storagePath` dos anexos afetados antes de deletar e removem os objetos do bucket (best-effort) após o delete no banco. Verificado via teste ponta a ponta: criar aula de mídia com anexo → contagem de objetos no bucket sobe em 1 → excluir a aula pela UI → contagem volta ao valor original e `lesson_attachments` fica em 0 linhas
- [x] 6.4 `openspec validate add-lesson-media-attachments --strict` executado com sucesso (ver abaixo)
