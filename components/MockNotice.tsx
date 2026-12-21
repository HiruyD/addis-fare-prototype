"use client";

import { useT } from "@/lib/useI18n";

/** Reminder shown wherever a payment or transfer state is displayed. */
export function MockNotice({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <p
      className={`rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 ${className}`}
    >
      {t.common.mockNotice}
    </p>
  );
}
