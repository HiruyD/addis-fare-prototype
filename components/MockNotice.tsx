/** Reminder shown wherever a payment or transfer state is displayed. */
export function MockNotice({ className = "" }: { className?: string }) {
  return (
    <p
      className={`rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 ${className}`}
    >
      Prototype only: all fares, balances and transfers are simulated. No money moves.
    </p>
  );
}
