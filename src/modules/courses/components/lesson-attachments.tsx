import { Download, FileText, Image as ImageIcon } from "lucide-react";
import { formatFileSize } from "@/modules/courses/attachment-rules";
import type { LessonAttachmentView } from "@/modules/courses/courses.service";
import { cn } from "@/lib/utils";

function isImage(mimeType: string) {
  return mimeType.startsWith("image/");
}

export function LessonAttachments({
  attachments,
  className,
}: {
  attachments: LessonAttachmentView[];
  className?: string;
}) {
  if (attachments.length === 0) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>
        Nenhum arquivo disponível para esta aula no momento.
      </p>
    );
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {attachments.map((attachment) => (
        <div key={attachment.id} className="overflow-hidden rounded-xl border border-border">
          {isImage(attachment.mimeType) && attachment.url && (
            <a href={attachment.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachment.url}
                alt={attachment.fileName}
                loading="lazy"
                className="max-h-[32rem] w-full bg-muted object-contain"
              />
            </a>
          )}
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              {attachment.mimeType === "application/pdf" ? (
                <FileText className="size-4 shrink-0 text-muted-foreground" />
              ) : (
                <ImageIcon className="size-4 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate text-sm font-medium text-foreground">
                {attachment.fileName}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatFileSize(attachment.sizeBytes)}
              </span>
            </div>
            {attachment.url ? (
              <a
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
              >
                <Download className="size-3.5" />
                {isImage(attachment.mimeType) ? "Abrir" : "Baixar"}
              </a>
            ) : (
              <span className="text-xs text-destructive">Indisponível</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
