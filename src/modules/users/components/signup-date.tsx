"use client";

export function SignupDate({ isoDate }: { isoDate: string }) {
  const formatted = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(isoDate),
  );

  return <>{formatted}</>;
}
