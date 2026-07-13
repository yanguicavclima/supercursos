export const MAX_ATTACHMENT_SIZE_BYTES = 20 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
];

export function validateAttachmentFile(file: { type: string; size: number }): string | null {
  if (file.size === 0) {
    return "O arquivo está vazio.";
  }
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.type)) {
    return "Tipo de arquivo não suportado. Envie um PDF ou uma imagem (PNG, JPEG ou WEBP).";
  }
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return "Arquivo muito grande. O tamanho máximo por arquivo é 20MB.";
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(0)} KB`;
  }
  return `${(kb / 1024).toFixed(1)} MB`;
}
