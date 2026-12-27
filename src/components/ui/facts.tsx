export type Fact = [label: string, value: string | false | null];

// Pares de etiqueta y valor. Los que no tienen valor no salen.
// `inline`: en la computadora van lado a lado, cada valor bajo su etiqueta
export function Facts({ facts, inline = false }: { facts: Array<Fact>; inline?: boolean }) {
  return (
    <dl className={inline ? "lg:flex lg:flex-wrap lg:gap-x-14 lg:gap-y-5 lg:text-xl" : ""}>
      {facts.map(
        ([label, value]) =>
          value && (
            <div
              key={label}
              className={`border-ink/15 flex justify-between gap-5 border-t-2 py-3 first:border-t-0 ${inline ? "lg:min-w-0 lg:flex-col lg:gap-0 lg:border-t-0 lg:py-0" : ""}`}
            >
              <dt>{label}</dt>
              <dd
                className={`min-w-0 text-right font-bold wrap-anywhere ${inline ? "lg:text-left" : ""}`}
              >
                {value}
              </dd>
            </div>
          ),
      )}
    </dl>
  );
}
