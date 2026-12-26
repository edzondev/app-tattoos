export const sketchUrl = (token: string) => `/bocetos/${token}`;

export function SketchImage({ token }: { token: string }) {
  return (
    <a href={sketchUrl(token)} target="_blank" rel="noreferrer">
      <img
        src={sketchUrl(token)}
        alt="Boceto del tatuaje, ver en grande"
        width={1024}
        height={1024}
        className="border-ink h-auto w-full rounded-[20px] border-2"
      />
    </a>
  );
}
