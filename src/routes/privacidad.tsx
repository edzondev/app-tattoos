import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui/card";
import { describeProvider } from "@/features/complaints/labels";
import { providerQuery, publicSettingsQuery } from "@/features/settings/settings.functions";
import type { Provider } from "@/features/settings/settings.schema";

export const Route = createFileRoute("/privacidad")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(providerQuery),
      queryClient.ensureQueryData(publicSettingsQuery),
    ]),
  head: () => ({
    meta: [{ title: "Política de privacidad, Inkyra" }, { name: "robots", content: "noindex" }],
  }),
  component: Privacy,
});

// Lo que exige el art. 6 del reglamento de la Ley 29733 (D.S. 016-2024-JUS).
// Los plazos de borrado los cumple `src/features/daily/daily.server.ts`
const sections = (provider: Provider) => [
  {
    title: "Quién guarda tus datos",
    text: `${describeProvider(provider).join(", ")}. Estudio de tatuajes en San Juan de Lurigancho, Lima, Perú.`,
  },
  {
    title: "Qué guardamos",
    text: "Si pides una cotización: tu nombre, tu WhatsApp, lo que nos cuentas de tu tatuaje y la foto que subas. A cada foto le quitamos los datos ocultos, como el lugar donde se tomó. Si pides un boceto: usamos lo que escribiste de tu idea, el tamaño y el estilo para dibujarlo, y guardamos la imagen. Si usas el Libro de Reclamaciones: los datos que pide la ley, como tu documento, dirección y correo.",
  },
  {
    title: "Para qué",
    text: "Solo para cotizar tu tatuaje, escribirte por WhatsApp, coordinar tu cita y responder tus reclamos. No vendemos tus datos ni te mandamos publicidad.",
  },
  {
    title: "Qué es obligatorio",
    text: "Tu nombre, tu WhatsApp y tu idea: sin ellos no podemos cotizar. La foto es opcional, salvo para tapar un tatuaje. El rango de precio sale solo del tamaño, el estilo y el color. El precio final lo pone una persona.",
  },
  {
    title: "Dónde están",
    text: "En el banco de datos «Clientes de Inkyra», en servidores de Cloudflare, Inc. (Estados Unidos), fuera del Perú. Cloudflare también comprueba que quien envía un formulario es una persona. Cuando te escribimos, el mensaje pasa por WhatsApp. El boceto lo dibuja una inteligencia artificial de OpenAI (Estados Unidos), que recibe solo tu idea, el tamaño y el estilo: no tu nombre, tu WhatsApp ni tu foto. OpenAI puede conservar ese texto y la imagen según sus propias reglas, así que no escribas datos personales en tu idea. Los avisos al tatuador pasan por su celular y su correo de Google. Tus fotos y bocetos no son públicos: solo los ven tú y el tatuador.",
  },
  {
    title: "Cuánto tiempo",
    text: "Borramos tu foto y tus bocetos a los 90 días de cerrar tu solicitud, los bocetos que no envías a los 32 días, y el resto de tus datos a los 2 años sin movimiento. Las hojas del Libro de Reclamaciones se guardan 2 años.",
  },
  {
    title: "Tus derechos",
    text: `Puedes pedir información, ver, corregir o borrar tus datos, oponerte a su uso o retirar tu permiso. ${provider.email ? `Escríbenos a ${provider.email}` : "Escríbenos al WhatsApp desde el que te contactamos"} con tu nombre y lo que pides. Respondemos en 8 días hábiles si pides información, 20 si quieres ver tus datos y 10 en los demás casos. Si no estás conforme, puedes acudir a la Autoridad Nacional de Protección de Datos Personales.`,
  },
  {
    title: "Cookies",
    text: "Mientras tu solicitud está abierta, una cookie la recuerda en tu navegador para que vuelvas a ella desde la portada. No usamos cookies de publicidad ni de seguimiento.",
  },
  {
    title: "Menores de edad",
    text: "Solo tatuamos a mayores de 18 años.",
  },
];

function Privacy() {
  const { data: provider } = useSuspenseQuery(providerQuery);
  return (
    <>
      <SiteHeader />
      <main className="px-2.5 md:px-6">
        <Card className="mx-auto max-w-3xl">
          <h1 className="text-[46px] md:text-[64px]">Política de privacidad</h1>
          {sections(provider).map(({ title, text }) => (
            <section key={title}>
              <h2 className="text-2xl">{title}</h2>
              <p className="mt-1 wrap-anywhere">{text}</p>
            </section>
          ))}
          <p className="text-mute text-small">Vigente desde el 27 de diciembre de 2026.</p>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
