import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-edge mt-7 flex flex-wrap items-end justify-between gap-x-14 gap-y-4 border-t-2 px-5 pt-9 pb-7 md:px-11">
      <span className="font-display text-orange text-[clamp(110px,16vw,220px)] leading-[1.05] uppercase">
        Inkyra
      </span>
      <div className="flex flex-col gap-3 pb-3">
        <Link to="/privacidad" className="py-3 font-semibold underline underline-offset-4">
          Política de privacidad
        </Link>
        <p className="text-ash text-[15px]">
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
