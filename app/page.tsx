import Link from "next/link";

const MODES = [
  {
    href: "/passenger",
    title: "Passenger",
    amharic: "ተሳፋሪ",
    body: "Board by taxi code, pick your stops and seat, and pay with Telebirr, CBE Birr, Bank QR or cash with digital change.",
    tone: "bg-emerald-600",
  },
  {
    href: "/weyala",
    title: "Weyala",
    amharic: "ወያላ",
    body: "See the 14-seat manifest, hear fares land, mark passengers off (Weraj) and send cash change to a phone.",
    tone: "bg-slate-950",
  },
] as const;

export default function Home() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-14">
      <div className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Addis Fare · Prototype
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          A simpler way to pay for a minibus ride.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-slate-600">
          Pick a mode. Open both in separate windows to watch a fare move from passenger to
          Weyala. Every payment here is simulated.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {MODES.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className={`mb-4 block h-1.5 w-10 rounded-full ${m.tone}`} />
            <h2 className="text-xl font-semibold text-slate-950">
              {m.title} <span className="text-base font-normal text-slate-400">{m.amharic}</span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.body}</p>
            <p className="mt-4 text-sm font-semibold text-emerald-700 group-hover:underline">
              Open {m.title} mode →
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
