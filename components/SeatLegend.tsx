/** Miniature seats (cushion + backrest) naming each state under a cabin. */
export function SeatLegend({
  items,
  className = "",
}: {
  items: { key: string; label: string; cushion: string; back: string }[];
  className?: string;
}) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600 ${className}`}>
      {items.map((i) => (
        <li key={i.key} className="flex items-center gap-1.5">
          <span
            className={`flex h-[17px] w-4 flex-col overflow-hidden rounded-t rounded-b-[5px] border-[1.5px] ${i.cushion}`}
            aria-hidden
          >
            <span className={`mt-auto h-1.5 ${i.back}`} />
          </span>
          {i.label}
        </li>
      ))}
    </ul>
  );
}
