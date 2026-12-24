import { createFileRoute } from "@tanstack/react-router";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui/card";

// Versión corta y cierta. La revisión legal completa llega en la fase 6
export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [{ title: "Política de privacidad, Inkyra" }, { name: "robots", content: "noindex" }],
  }),
  component: Privacy,
});

const SECTIONS = [
  {
    title: "Quién guarda tus datos",
    text: "Inkyra, estudio de tatuajes en San Juan de Lurigancho, Lima, Perú.",
  },
  {
    title: "Qué guardamos",
    text: "Tu nombre, tu WhatsApp, lo que nos cuentas de tu tatuaje y la foto que subas. A cada foto le quitamos los datos ocultos, como el lugar donde se tomó.",
  },
  {
    title: "Para qué",
    text: "Solo para cotizar tu tatuaje, escribirte por WhatsApp y coordinar tu cita. No vendemos tus datos ni te mandamos publicidad.",
  },
  {
    title: "Dónde están",
    text: "En servidores de Cloudflare, fuera del Perú. Cloudflare también comprueba que quien envía el formulario es una persona. Tus fotos no son públicas: solo las ve el tatuador.",
  },
  {
    title: "Cuánto tiempo",
    text: "Borramos tus fotos a los 90 días de cerrar tu solicitud.",
  },
  {
    title: "Tus derechos",
    text: "Puedes pedir ver, corregir o borrar tus datos, o retirar tu permiso, según la Ley 29733. Escríbenos al mismo WhatsApp desde el que te contactamos.",
  },
  {
    title: "Menores de edad",
    text: "Solo atendemos a mayores de 18 años.",
  },
];

function Privacy() {
  return (
    <>
      <SiteHeader />
      <main className="px-2.5 md:px-6">
        <Card className="mx-auto max-w-3xl">
          <h1 className="text-[46px] md:text-[64px]">Política de privacidad</h1>
          {SECTIONS.map(({ title, text }) => (
            <section key={title}>
              <h2 className="text-2xl">{title}</h2>
              <p className="mt-1">{text}</p>
            </section>
          ))}
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
