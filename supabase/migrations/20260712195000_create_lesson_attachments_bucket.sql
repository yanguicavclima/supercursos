-- Bucket privado para arquivos de apoio (PDF/imagem) anexados a Lesson do tipo "media".
-- Sem policies para `anon`/`authenticated` (deny-by-default): todo acesso passa pela
-- service role key no backend (ver src/infra/storage.ts), que já reaplica a autorização
-- de dono do curso/admin ou matrícula ativa antes de tocar no Storage.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lesson-attachments',
  'lesson-attachments',
  false,
  20971520, -- 20 MiB
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
