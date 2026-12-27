export const sketchUrl = (token: string) => `/bocetos/${token}`;

export const SketchImage = ({
  token,
  alt = "Boceto del tatuaje, ver en grande",
}: {
  token: string;
  alt?: string;
}) => (
  <img
    src={sketchUrl(token)}
    alt={alt}
    width={1024}
    height={1024}
    className="bg-cream rounded-inner h-auto w-full"
  />
);

export const SketchLink = ({ token }: { token: string }) => (
  <a href={sketchUrl(token)} target="_blank" rel="noreferrer">
    <SketchImage token={token} />
  </a>
);
