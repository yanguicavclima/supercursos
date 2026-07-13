## Context

O app é Next.js (App Router) com Prisma/Postgres (hospedado no Supabase, ver `database-provisioning`) e autenticação própria por sessão em cookie (ver `user-authentication`) — **não** Supabase Auth. O acesso do aluno a módulo/aula/quiz já é gated por matrícula ativa via `computeCourseModuleProgress` em `src/modules/courses/courses.service.ts`; o acesso do professor é gated por `teacherId`/`role: admin` em `src/modules/courses/authoring-actions.ts` (`requireLessonOwnership` etc). `Lesson.content` hoje é `String` obrigatório, e a spec `course-content-structure` declara explicitamente que a `Lesson` **não** deve ter campo de "tipo". Nenhuma integração com Supabase Storage existe hoje — o único uso do Supabase é como provider de Postgres (via `DATABASE_URL`/`DIRECT_URL` do Prisma). Não há `@supabase/supabase-js` no projeto.

## Goals / Non-Goals

**Goals:**
- Permitir que uma `Lesson` seja do tipo `media`, com um ou mais arquivos de apoio (PDF ou imagem) anexados, além do fluxo `content` (Markdown) existente permanecer inalterado para aulas `type: content`.
- Upload, download e exclusão de anexos mediados 100% pelo backend (Server Actions), sem expor credenciais de Storage ao navegador e sem depender de Supabase Auth/RLS baseado em JWT do Supabase (que o app não usa).
- Reaproveitar as checagens de autorização já existentes (dono do curso/admin para escrever; matrícula ativa para o aluno ler) em vez de criar um novo mecanismo de autorização paralelo.
- Manter a hierarquia de posse forte (cascade delete): apagar uma `Lesson` remove seus `LessonAttachment` (registro no banco) e os objetos correspondentes no bucket.

**Non-Goals:**
- Editor/visualizador de PDF customizado — abrir o PDF via URL assinada em nova aba (visualizador nativo do navegador) é suficiente.
- Transformação/otimização de imagem (thumbnails, resize) — fora de escopo; a imagem é exibida como enviada.
- Upload direto do navegador para o Storage (signed upload URL client-side) — todo upload passa pelo servidor Next.js nesta primeira versão, aceitando o limite de payload de Server Actions.
- Suporte a outros tipos de arquivo além de PDF/imagem (vídeo, áudio, docx, etc.) — pode ser adicionado depois ampliando o allow-list.
- Migrar aulas `content` existentes para `media`, ou permitir converter uma aula já criada de um tipo para o outro livremente sem validação — a troca de tipo é permitida, mas sujeita às mesmas regras de obrigatoriedade (não se salva `media` sem anexo nem `content` sem texto).

## Decisions

### 1. `Lesson.type: LessonType` (`content` | `media`), revertendo a decisão anterior de não ter campo de tipo
A spec atual optou por não ter campo de tipo porque um único `content` Markdown cobria texto/vídeo/equação sem ambiguidade. Anexos binários (PDF/imagem) não cabem nessa mesma notação — não faz sentido "embutir" um PDF no meio de um Markdown. Em vez de forçar um novo tipo de notação dentro do texto (ex.: `[attachment](<path>)`), um campo `type` explícito deixa claro qual é o modo de exibição principal da aula e evita que o renderizador tenha que adivinhar a partir do conteúdo. `content: content` continua com as mesmas regras (obrigatório, vídeo/equação embutidos via notação); `type: media` é aditivo, não substitui o modelo existente para aulas de texto/vídeo.

**Alternativa considerada**: notação de anexo dentro do `content` (ex. `[attachment](<storage_path>)`), sem campo `type`. Rejeitada porque exigiria fazer parsing de Markdown para descobrir quais storage paths estão "vivos" (necessário para autorização de download e para exclusão em cascata), acoplando o parser de Markdown à lógica de Storage — mais frágil que uma tabela relacional dedicada.

### 2. `content` passa a `String?` (opcional) no banco; obrigatoriedade por tipo fica na camada de aplicação
O banco não sabe validar "obrigatório se X, opcional se Y" via `NOT NULL` simples. Em vez de uma `CHECK` constraint condicional no Postgres, a validação por tipo (`content` obrigatório quando `type: content`; ao menos 1 `LessonAttachment` quando `type: media`) fica em `authoring-actions.ts`, no mesmo padrão já usado para outras regras de negócio (ex.: `title`/`category` obrigatórios em `createCourse`). Reduz a complexidade da migration e mantém a validação num único lugar (a Server Action), igual ao resto do código.

### 3. `LessonAttachment` como tabela dedicada, não um array/JSON em `Lesson`
Cada anexo precisa de metadados individualmente enderaçáveis (para gerar URL assinada e para excluir um arquivo específico sem reescrever a lista inteira). Uma tabela com FK para `Lesson` e `onDelete: Cascade` também garante a exclusão em cascata gratuitamente (mesmo padrão de `Module`→`Lesson`), sem lógica adicional para limpar um JSON.

### 4. Bucket privado único (`lesson-attachments`), sem Storage RLS baseado em Supabase Auth
Como a autenticação é por sessão própria (cookie + JWT interno), não existe `auth.uid()` do Supabase para as políticas de RLS do Storage usarem. A alternativa de mapear usuários para o sistema de Auth do Supabase só para ganhar RLS de Storage é um escopo muito maior que o desta mudança. Em vez disso: o bucket fica privado (`public = false`) e **sem** política de acesso para `anon`/`authenticated` (deny-by-default); todo acesso (upload, `createSignedUrl`, remove) passa exclusivamente pela `SUPABASE_SERVICE_ROLE_KEY` dentro de Server Actions no servidor, que já reaplicam a autorização de dono/matrícula do app antes de tocar no Storage. O service role nunca é enviado ao cliente.

**Alternativa considerada**: bucket público com URLs diretas. Rejeitada porque os arquivos de apoio são conteúdo pago/gated por matrícula — um bucket público vazaria material para qualquer pessoa com a URL, sem checagem de matrícula.

### 5. Download via `createSignedUrl` de curta duração (ex.: 5 minutos), gerada sob demanda
Em vez de armazenar/reusar uma URL pública fixa, cada pedido de download/visualização passa por uma Server Action (`getLessonAttachmentUrl`) que revalida a autorização (dono/admin OU matrícula ativa, verificando que o `attachment.lessonId` bate com a aula pedida) e só então chama `createSignedUrl` no bucket. A URL expira sozinha, então não há necessidade de invalidação manual se o aluno perder acesso (ex.: matrícula cancelada) depois de gerada.

### 6. Upload via Server Action com `FormData`/`File`, sem endpoint de Storage direto no navegador
Next.js Server Actions aceitam `File` dentro de `FormData` nativamente. O arquivo chega ao servidor, é validado (mime type allow-list, tamanho) e então enviado ao Storage com o cliente service-role — o navegador nunca recebe credenciais de Storage. Trade-off aceito: o arquivo trafega servidor↔Vercel↔Storage em vez de navegador→Storage direto, o que é mais simples de proteger mas depende do limite de payload de Server Actions (ver Riscos).

### 7. Nome do objeto no bucket: `lessons/<lessonId>/<uuid>-<nome-sanitizado>`
Path previsível por aula (facilita limpeza manual/auditoria) mas com UUID no nome do objeto para evitar colisão entre uploads com o mesmo nome de arquivo original. O nome original do arquivo é preservado separadamente em `LessonAttachment.fileName` para exibição.

## Risks / Trade-offs

- **[Risco] Limite de payload de Server Actions no Vercel** (padrão 1MB, configurável via `serverActions.bodySizeLimit` em `next.config.ts`) → Mitigação: configurar explicitamente esse limite (ex.: 20MB) alinhado ao `file_size_limit` do bucket; documentado na migration plan.
- **[Trade-off] Upload passa pelo servidor em vez de direto navegador→Storage** → Aceito nesta primeira versão por simplicidade de autorização; se uploads grandes/frequentes viraram gargalo, uma iteração futura pode trocar para signed upload URLs geradas pelo servidor e enviadas direto do navegador.
- **[Risco] Upload no Storage bem-sucedido seguido de falha ao gravar `LessonAttachment` no Postgres** → gera um objeto órfão no bucket. Mitigação: em caso de erro na escrita do banco após upload, a Server Action tenta remover o objeto recém-criado antes de retornar erro (best-effort; um objeto órfão ocasional não é destrutivo, só desperdiça espaço).
- **[Trade-off] Sem RLS do Storage por usuário** → toda a superfície de autorização fica concentrada nas Server Actions; um bug ali expõe o Storage inteiro (mitigado pelo bucket ser privado e a service role key nunca sair do servidor, mas vale revisão extra de código nessas actions).
- **[Trade-off] `content` opcional no banco quebra a garantia atual de "toda Lesson tem conteúdo"** → aceito porque a obrigatoriedade condicional (por `type`) é aplicada na Server Action; um seed ou script que insira direto no banco sem passar pela Action pode criar uma `Lesson` com ambos vazios — aceitável pois hoje não há acesso de escrita ao banco fora da aplicação.

## Migration Plan

1. Editar `prisma/schema.prisma`: novo enum `LessonType`, `Lesson.type` (default `content`), `Lesson.content` vira `String?`, novo model `LessonAttachment`.
2. Gerar e revisar a migration Prisma (`prisma migrate dev`), confirmando que aulas existentes recebem `type = 'content'` automaticamente (via `DEFAULT`) sem perda de dado em `content`.
3. Adicionar bucket local em `supabase/config.toml` (`[storage.buckets.lesson_attachments]`, `public = false`, `file_size_limit`, `allowed_mime_types`) e reiniciar `supabase start` para validar localmente.
4. Criar uma migration SQL do Supabase (`supabase/migrations/`) que insere o bucket em produção (`insert into storage.buckets ...`) e não cria nenhuma policy de `anon`/`authenticated` (deny-by-default é o comportamento padrão do Storage sem policies).
5. Adicionar `@supabase/supabase-js` e `src/infra/storage.ts` (cliente service-role, server-only), mais `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` em `.env.example` e nas envs de produção (Vercel).
6. Configurar `serverActions.bodySizeLimit` em `next.config.ts` alinhado ao limite de arquivo.
7. Implementar as Server Actions de anexo (upload/remover/gerar URL assinada) e o ajuste de `createLesson`/`updateLesson` para `type`.
8. Implementar UI (editor: seletor de tipo + upload; player: lista de anexos) e validar manualmente os fluxos de professor e aluno.

Rollback: como o campo `content` vira opcional (não há perda de dado ao reverter) e `LessonAttachment`/bucket são aditivos, reverter a migration Prisma e remover o bucket é seguro caso necessário antes de uso em produção.

## Open Questions

- Limite de tamanho por arquivo (20MB sugerido) e limite de arquivos por aula (nenhum limite explícito sugerido, apenas os limites de tipo/tamanho) — confirmar com o time se algum teto é necessário.
