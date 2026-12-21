"use client";

import { useT } from "@/lib/useI18n";
import { useMoreBelow, type ScrollTarget } from "./useMoreBelow";

/**
 * Calm "Scroll down to see more" cue for people unused to scrolling. Shows
 * only while content is hidden below and before the person has scrolled, so
 * it never lingers over content. Tapping it scrolls down a step.
 *
 * `placement="page"` pins it above the page's sticky bottom bar;
 * `placement="container"` sits at the bottom of a relative scroll area.
 */
export function ScrollHint({
  target,
  placement,
}: {
  target: ScrollTarget;
  placement: "page" | "container";
}) {
  const t = useT();
  const more = useMoreBelow(target);
  if (!more) return null;

  function scrollDown() {
    if (target === null) return;
    const el: HTMLElement | Window = target === "window" ? window : target;
    const height = target === "window" ? window.innerHeight : target.clientHeight;
    el.scrollBy({ top: Math.round(height * 0.6), behavior: "smooth" });
  }

  return (
    <div
      className={`pointer-events-none z-10 flex justify-center px-4 ${
        placement === "page" ? "fixed inset-x-0 bottom-20 sm:bottom-28" : "absolute inset-x-0 bottom-2"
      }`}
    >
      <button
        type="button"
        onClick={scrollDown}
        className="pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-md backdrop-blur"
      >
        <span className="min-w-0">{t.scroll.hint}</span>
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 animate-bounce text-blue-700" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}
