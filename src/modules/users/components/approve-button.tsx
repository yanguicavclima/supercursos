"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { approveUser } from "@/modules/users/actions";

export function ApproveButton({ userId }: { userId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleApprove() {
    startTransition(async () => {
      const result = await approveUser(userId);
      if (result.ok) {
        router.refresh();
      }
    });
  }

  return (
    <Button variant="accent" size="sm" onClick={handleApprove} disabled={isPending}>
      <UserCheck className="size-4" />
      {isPending ? "Aprovando..." : "Aprovar"}
    </Button>
  );
}
