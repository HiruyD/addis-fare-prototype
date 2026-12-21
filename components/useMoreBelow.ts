"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Pixels of hidden content below the fold before the hint appears. */
const THRESHOLD = 48;
/** Once someone has scrolled this far they know how, so the hint steps aside. */
const SCROLLED = 40;

export type ScrollTarget = HTMLElement | "window" | null;

function measure(target: ScrollTarget): boolean {
  if (target === null || typeof window === "undefined") return false;
  if (target === "window") {
    const doc = document.documentElement;
    return window.scrollY < SCROLLED && doc.scrollHeight - (window.scrollY + window.innerHeight) > THRESHOLD;
  }
  return target.scrollTop < SCROLLED && target.scrollHeight - target.scrollTop - target.clientHeight > THRESHOLD;
}

/**
 * True while content is hidden below the visible area of `target` (the page,
 * or a scroll container) AND the person hasn't started scrolling yet.
 * Updates on scroll, resize and content changes. Server snapshot is `false`,
 * so no hint is prerendered.
 */
export function useMoreBelow(target: ScrollTarget): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (target === null) return () => {};
      const scroller: HTMLElement | Window = target === "window" ? window : target;
      const root = target === "window" ? document.body : target;
      scroller.addEventListener("scroll", notify, { passive: true });
      window.addEventListener("resize", notify);
      const resize = new ResizeObserver(notify);
      resize.observe(root);
      for (const child of Array.from(root.children)) resize.observe(child);
      const mutate = new MutationObserver(notify);
      mutate.observe(root, { childList: true, subtree: true });
      return () => {
        scroller.removeEventListener("scroll", notify);
        window.removeEventListener("resize", notify);
        resize.disconnect();
        mutate.disconnect();
      };
    },
    [target],
  );
  return useSyncExternalStore(
    subscribe,
    () => measure(target),
    () => false,
  );
}
