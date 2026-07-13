import { createClient } from "@supabase/supabase-js";

export const LESSON_ATTACHMENTS_BUCKET = "lesson-attachments";

/**
 * Cliente server-only com a service role key: bypassa RLS/policies do Storage.
 * Nunca importar este módulo em um componente cliente ("use client") — a service
 * role key concede acesso total ao bucket. Toda autorização (dono do curso/admin,
 * matrícula ativa) é responsabilidade de quem chama, antes de usar este cliente.
 */
const storageClient = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);

export default storageClient;
