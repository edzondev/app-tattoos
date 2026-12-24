import { createFileRoute } from "@tanstack/react-router";

import oni from "@/assets/oni.webp";
import { Logo } from "@/components/ui/logo";

// Portada provisional. La definitiva llega en la fase 3
export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: Home,
});

function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-between gap-6 p-6 text-center">
      <Logo className="text-3xl" />
      <div className="flex flex-col items-center gap-4">
        <img src={oni} alt="" width={900} height={900} className="w-[min(420px,80vw)]" />
        <h1 className="text-6xl md:text-8xl">Muy pronto</h1>
        <p className="text-lg">Tatuajes en San Juan de Lurigancho, Lima.</p>
      </div>
      <p className="text-ash text-[15px]">
        Ilustraciones de{" "}
        <a href="https://game-icons.net" className="underline underline-offset-4">
          game-icons.net
        </a>
        , CC BY 3.0
      </p>
    </main>
  );
}
