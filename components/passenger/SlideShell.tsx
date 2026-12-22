"use client";

import { useRef, useState, type ReactNode } from "react";
import { ScrollHint } from "@/components/ScrollHint";
import { useT } from "@/lib/useI18n";

export const STEP_COUNT = 4;

/**
 * Phone-style frame for the passenger flow: blue app bar, progress bar and a
 * horizontal slider that shows exactly one activity (step) at a time.
 */
export function SlideShell({
  step,
  onBack,
  onSwipe,
  slides,
  footer,
  progressLabel,
  topBar,
}: {
  step: number;
  onBack: (() => void) | null;
  onSwipe: (dir: "next" | "back") => void;
  slides: ReactNode[];
  footer: ReactNode;
  progressLabel?: string;
  /** Optional strip under the app bar (the shared demo taxi bar). */
  topBar?: ReactNode;
}) {
  const t = useT();
  const startX = useRef<number | null>(null);
  // The active slide is the scroll container the hint watches.
  const [activeSlide, setActiveSlide] = useState<HTMLElement | null>(null);
  const shown = Math.min(step, STEP_COUNT - 1);
  const pct = Math.round(((shown + 1) / STEP_COUNT) * 100);

  return (
    <div className="mx-auto flex h-[calc(100dvh-57px)] w-full max-w-md flex-col bg-slate-100 sm:my-4 sm:h-[calc(100dvh-89px)] sm:overflow-hidden sm:rounded-[2rem] sm:border-[6px] sm:border-slate-900 sm:shadow-2xl">
      {/* App bar */}
      <div className="bg-blue-800 text-white">
        <div className="flex items-center gap-2 px-4 py-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={t.shell.back}
              className="-ml-1 grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          ) : (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15 text-[10px] font-bold">
              {t.shell.initials}
            </span>
          )}
          <p className="truncate text-sm font-semibold tracking-wide">{t.shell.appBar}</p>
          <span className="ml-auto shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            {t.common.mock}
          </span>
        </div>
        {topBar}
      </div>

      {/* Progress */}
      <div className="bg-white px-4 pb-3 pt-2.5">
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
          <span className="min-w-0 truncate font-semibold text-blue-900">
            {String(shown + 1).padStart(2, "0")} · {t.shell.steps[shown]}
          </span>
          <span className="shrink-0 tabular-nums text-slate-500">{progressLabel ?? `${pct}%`}</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label={t.shell.progress}
          className="h-1.5 overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className="h-full rounded-full bg-blue-700 transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Slides */}
      <div
        className="relative flex-1 overflow-hidden"
        onTouchStart={(e) => {
          startX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (startX.current === null) return;
          const dx = e.changedTouches[0].clientX - startX.current;
          startX.current = null;
          if (dx > 70) onSwipe("back");
          else if (dx < -70) onSwipe("next");
        }}
      >
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${step * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <section
              key={i}
              ref={i === step ? setActiveSlide : undefined}
              aria-roledescription="slide"
              aria-label={t.shell.stepOf(i + 1, slides.length)}
              aria-hidden={i !== step}
              inert={i !== step}
              className="h-full w-full shrink-0 overflow-y-auto px-4 py-4"
            >
              {slide}
            </section>
          ))}
        </div>
        <ScrollHint target={activeSlide} placement="container" />
      </div>

      {/* Primary action */}
      <div className="border-t border-slate-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        {footer}
      </div>
    </div>
  );
}

export function PrimaryButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full rounded-xl bg-blue-700 px-3 py-3.5 text-sm font-semibold leading-snug text-white shadow-md shadow-blue-700/20 transition hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none"
    >
      {children}
    </button>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      {children}
    </div>
  );
}
