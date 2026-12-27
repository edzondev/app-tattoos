export type Fact = [label: string, value: string | false | null];

// Pares de etiqueta y valor. Los que no tienen valor no salen
export function Facts({ facts }: { facts: Array<Fact> }) {
  return (
    <dl>
      {facts.map(
        ([label, value]) =>
          value && (
            <div
              key={label}
              className="border-ink/15 flex justify-between gap-5 border-t-2 py-3 first:border-t-0"
            >
              <dt>{label}</dt>
              <dd className="min-w-0 text-right font-bold wrap-anywhere">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
