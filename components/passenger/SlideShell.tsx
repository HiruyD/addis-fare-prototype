"use client";

import { useRef, type ReactNode } from "react";

export const STEPS = [
  { title: "Board Taxi", amharic: "ታክሲ ይሳፈሩ" },
  { title: "Route & Destination", amharic: "መስመር" },
  { title: "Seat Selection", amharic: "ወንበር" },
  { title: "Payment & Tariff", amharic: "ክፍያ" },
] as const;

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
}: {
  step: number;
  onBack: (() => void) | null;
  onSwipe: (dir: "next" | "back") => void;
  slides: ReactNode[];
  footer: ReactNode;
  progressLabel?: string;
}) {
  const startX = useRef<number | null>(null);
  const pct = Math.round(((Math.min(step, STEPS.length - 1) + 1) / STEPS.length) * 100);
  const current = STEPS[Math.min(step, STEPS.length - 1)];

  return (
    <div className="mx-auto flex h-[calc(100dvh-57px)] w-full max-w-md flex-col bg-slate-100 sm:my-4 sm:h-[calc(100dvh-89px)] sm:overflow-hidden sm:rounded-[2rem] sm:border-[6px] sm:border-slate-900 sm:shadow-2xl">
      {/* App bar */}
      <div className="bg-blue-800 text-white">
        <div className="flex items-center gap-2 px-4 py-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="-ml-1 grid size-8 place-items-center rounded-full hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          ) : (
            <span className="grid size-8 place-items-center rounded-full bg-white/15 text-[10px] font-bold">
              TFA
            </span>
          )}
          <p className="text-sm font-semibold uppercase tracking-wide">Taxi Fare Addis</p>
          <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            Mock
          </span>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-white px-4 pb-3 pt-2.5">
        <div className="mb-1.5 flex items-baseline justify-between text-xs">
          <span className="font-semibold text-blue-900">
            {String(Math.min(step, 3) + 1).padStart(2, "0")} · {current.title}
            <span className="ml-1.5 font-normal text-slate-400">{current.amharic}</span>
          </span>
          <span className="tabular-nums text-slate-500">{progressLabel ?? `${pct}%`}</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Booking progress"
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
              aria-roledescription="slide"
              aria-label={`Step ${i + 1} of ${slides.length}`}
              aria-hidden={i !== step}
              inert={i !== step}
              className="h-full w-full shrink-0 overflow-y-auto px-4 py-4"
            >
              {slide}
            </section>
          ))}
        </div>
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
      className="w-full rounded-xl bg-blue-700 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-700/20 transition hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none"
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
