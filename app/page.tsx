export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
        Addis Fare · Prototype
      </p>
      <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
        A simpler way to pay for a minibus ride.
      </h1>
      <p className="max-w-2xl text-lg leading-relaxed text-slate-600">
        A shared starting point for a clickable Passenger and Weyala experience:
        mock digital fares, seat status, and cash with digital change.
      </p>
      <p className="text-sm text-slate-500">
        Prototype setup complete. Payment flows and live screens are coming on
        feature branches; no real payments are processed.
      </p>
    </main>
  );
}
