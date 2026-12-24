export function Facts({ facts }: { facts: Array<[string, string]> }) {
  return (
    <dl>
      {facts.map(([label, value]) => (
        <div
          key={label}
          className="border-ink/15 flex justify-between gap-5 border-t-2 py-3 first:border-t-0"
        >
          <dt>{label}</dt>
          <dd className="min-w-0 text-right font-bold wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
