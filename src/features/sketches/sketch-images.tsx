// `path` es el enlace privado de la solicitud: su firma también abre los bocetos
export function SketchImages({ path, sketches }: { path: string; sketches: Array<number> }) {
  return (
    <div className={`grid gap-2.5 ${sketches.length > 1 ? "grid-cols-2" : ""}`}>
      {sketches.map((id, index) => (
        <a key={id} href={`${path}/bocetos/${id}`} target="_blank" rel="noreferrer">
          <img
            src={`${path}/bocetos/${id}`}
            alt={
              sketches.length > 1 ? `Boceto ${index + 1}, ver en grande` : "Boceto, ver en grande"
            }
            width={1024}
            height={1024}
            className="border-ink h-auto w-full rounded-[20px] border-2"
          />
        </a>
      ))}
    </div>
  );
}
