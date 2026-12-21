"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useT } from "@/lib/useI18n";

/**
 * Keeps <html lang> and the tab title in step with the active language.
 * React 19 hoists the <title> below into <head>; pages export no static title.
 */
export function LangSync() {
  const t = useT();
  const pathname = usePathname();
  useEffect(() => {
    document.documentElement.lang = t.meta.htmlLang;
  }, [t]);
  const title =
    pathname === "/passenger" ? t.meta.passenger : pathname === "/redat" ? t.meta.redat : t.meta.home;
  return <title>{title}</title>;
}
