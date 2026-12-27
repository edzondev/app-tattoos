import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { Icon } from "@/components/ui/icon";
import { publicSettingsQuery } from "@/features/settings/settings.functions";
import { whatsappUrl } from "@/lib/whatsapp";

const LINK = "py-3 font-semibold underline underline-offset-4";

export function SiteFooter() {
  const { data: settings } = useSuspenseQuery(publicSettingsQuery);
  return (
    <footer className="border-edge mt-7 flex flex-wrap items-end justify-between gap-x-14 gap-y-4 border-t-2 px-5 pt-9 pb-7 md:px-11 print:hidden">
      <span className="font-display text-orange text-[clamp(110px,16vw,220px)] leading-[1.05] uppercase">
        Inkyra
      </span>
      <div className="flex flex-col gap-3 pb-3">
        <Link
          to="/libro-de-reclamaciones"
          className="press border-edge hover:border-ash flex min-h-[60px] items-center gap-3 rounded-2xl border-2 px-4 font-bold"
        >
          <Icon name="book" className="text-orange size-9" />
          Libro de Reclamaciones
        </Link>
        {settings.whatsapp && (
          <a
            href={whatsappUrl(settings.whatsapp, "Hola, tengo una consulta.")}
            target="_blank"
            rel="noreferrer"
            className={LINK}
          >
            Escríbenos por WhatsApp
          </a>
        )}
        <Link to="/privacidad" className={LINK}>
          Política de privacidad
        </Link>
        <p className="text-ash text-small">
          Ilustraciones de{" "}
          <a href="https://game-icons.net" className="underline underline-offset-4">
            game-icons.net
          </a>
          , CC BY 3.0
        </p>
      </div>
    </footer>
  );
}
