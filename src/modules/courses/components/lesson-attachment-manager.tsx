"use client";

import { useRef, useState, useTransition } from "react";
import { FileText, Image as ImageIcon, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  formatFileSize,
  validateAttachmentFile,
} from "@/modules/courses/attachment-rules";
import { deleteLessonAttachment, uploadLessonAttachment } from "@/modules/courses/authoring-actions";
import type { TeacherLessonAttachment } from "@/modules/courses/authoring.service";

export type PendingAttachment = { key: string; file: File };

type LessonAttachmentManagerProps =
  | {
      mode: "create";
      files: PendingAttachment[];
      onFilesChange: (files: PendingAttachment[]) => void;
    }
  | {
      mode: "edit";
      lessonId: string;
      attachments: TeacherLessonAttachment[];
      onAttachmentsChange: (attachments: TeacherLessonAttachment[]) => void;
    };

function AttachmentIcon({ mimeType }: { mimeType: string }) {
  const Icon = mimeType === "application/pdf" ? FileText : ImageIcon;
  return <Icon className="size-4 shrink-0 text-muted-foreground" />;
}

export function LessonAttachmentManager(props: LessonAttachmentManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, startUploadTransition] = useTransition();
  const [removingId, setRemovingId] = useState<string | null>(null);

  function resetInput() {
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const incoming = Array.from(fileList);

    for (const file of incoming) {
      const validationError = validateAttachmentFile(file);
      if (validationError) {
        setError(validationError);
        resetInput();
        return;
      }
    }

    if (props.mode === "create") {
      const nextFiles = incoming.map((file) => ({
        key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
      }));
      props.onFilesChange([...props.files, ...nextFiles]);
      resetInput();
      return;
    }

    const { lessonId, attachments, onAttachmentsChange } = props;
    startUploadTransition(async () => {
      let current = attachments;
      for (const file of incoming) {
        const formData = new FormData();
        formData.set("file", file);
        const result = await uploadLessonAttachment(lessonId, formData);
        if (!result.ok) {
          setError(result.error);
          break;
        }
        current = [...current, result.attachment];
        onAttachmentsChange(current);
      }
      resetInput();
    });
  }

  function handleRemovePending(key: string) {
    if (props.mode !== "create") return;
    props.onFilesChange(props.files.filter((entry) => entry.key !== key));
  }

  function handleRemoveUploaded(attachmentId: string) {
    if (props.mode !== "edit") return;
    const { attachments, onAttachmentsChange } = props;
    setError(null);
    setRemovingId(attachmentId);
    startUploadTransition(async () => {
      const result = await deleteLessonAttachment(attachmentId);
      if (!result.ok) {
        setError(result.error);
      } else {
        onAttachmentsChange(attachments.filter((attachment) => attachment.id !== attachmentId));
      }
      setRemovingId(null);
    });
  }

  const items =
    props.mode === "create"
      ? props.files.map((entry) => ({
          id: entry.key,
          fileName: entry.file.name,
          mimeType: entry.file.type,
          sizeBytes: entry.file.size,
        }))
      : props.attachments;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Arquivos de apoio
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
        >
          <Upload className="size-3.5" />
          {isUploading ? "Enviando..." : "Adicionar arquivo"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_ATTACHMENT_MIME_TYPES.join(",")}
          className="hidden"
          onChange={(e) => handleFilesSelected(e.target.files)}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum arquivo anexado ainda. Adicione ao menos um PDF ou imagem (máx. 20MB por arquivo).
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const isRemoving = props.mode === "edit" && removingId === item.id;
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <AttachmentIcon mimeType={item.mimeType} />
                  <span className="truncate text-sm text-foreground">{item.fileName}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatFileSize(item.sizeBytes)}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remover arquivo"
                  disabled={isRemoving}
                  onClick={() =>
                    props.mode === "create"
                      ? handleRemovePending(item.id)
                      : handleRemoveUploaded(item.id)
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
