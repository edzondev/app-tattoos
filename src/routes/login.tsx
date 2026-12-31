import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import * as z from "zod/mini";

import oni from "@/assets/oni.webp";
import { Alert } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Logo } from "@/components/ui/logo";
import { authClient } from "@/features/auth/auth-client";
import { adminNameQuery } from "@/features/auth/auth.functions";

export const Route = createFileRoute("/login")({
  ssr: false,
  headers: () => ({ "Cache-Control": "private, no-store" }),
  validateSearch: z.object({ error: z.optional(z.string()) }),
  beforeLoad: async ({ context: { queryClient } }) => {
    // Aquí siempre se pregunta de nuevo: la sesión pudo empezar en otra pestaña
    if (await queryClient.fetchQuery({ ...adminNameQuery, staleTime: 0 })) {
      throw redirect({ to: "/admin" });
    }
  },
  head: () => ({
    meta: [{ title: "Entrar al panel, Inkyra" }, { name: "robots", content: "noindex" }],
    links: [{ rel: "manifest", href: "/manifest.webmanifest" }],
  }),
  component: Login,
});

function Login() {
  const { error } = Route.useSearch();
  const enter = useMutation({
    mutationFn: () =>
      authClient.signIn.social({
        provider: "google",
        callbackURL: "/admin",
        errorCallbackURL: "/login",
        fetchOptions: { throw: true },
      }),
  });

  return (
    <main className="flex min-h-dvh flex-col gap-2.5 p-2.5 md:flex-row md:gap-4 md:p-6">
      <div className="md:border-edge flex h-[38dvh] items-center justify-center overflow-hidden rounded-[28px] md:h-auto md:flex-1 md:border-2 md:p-6">
        <img
          src={oni}
          alt="Máscara de demonio japonés en tinta negra sobre un sol naranja"
          width={900}
          height={900}
          className="w-[400px] max-w-none md:w-full md:max-w-[760px]"
        />
      </div>
      <section className="paper rounded-card text-ink flex flex-1 flex-col gap-4 p-6 md:rounded-[28px] md:p-12">
        <Logo className="text-[28px] md:text-[40px]" />
        <div className="flex flex-1 flex-col gap-4 md:my-auto md:flex-none md:items-start md:gap-6">
          <h1 className="text-[clamp(56px,8vw,116px)]">
            {error ? "Ese correo no entra" : "Tu panel de citas"}
          </h1>
          {error ? (
            <Alert title="No pudimos darte acceso">
              Prueba con tu correo de siempre. Solo entran los correos autorizados.
            </Alert>
          ) : (
            <p className="max-w-[380px] text-lg md:text-xl">
              Entra con tu cuenta de Google. No hay contraseña que recordar.
            </p>
          )}
          {enter.isError && (
            <Alert title="No pudimos abrir Google">
              Revisa tu internet y vuelve a tocar el botón.
            </Alert>
          )}
          <BrushButton
            onClick={() => enter.mutate()}
            // Tras responder, el navegador todavía está yendo a Google
            disabled={enter.isPending || enter.isSuccess}
            className="mt-auto min-h-[78px] w-full md:mt-0 md:min-h-[84px] md:w-auto md:px-16"
          >
            {error ? "Usar otra cuenta" : "Entrar con Google"}
          </BrushButton>
        </div>
      </section>
    </main>
  );
}
