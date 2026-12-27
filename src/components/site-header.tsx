import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Logo } from "@/components/ui/logo";

type SiteHeaderProps = {
  // El título de la página, si va en la misma línea que el logo
  title?: string;
  children?: ReactNode;
};

export function SiteHeader({ title, children }: SiteHeaderProps) {
  return (
    <header
      className={`min-h-16 items-center px-[18px] py-2 md:px-11 md:py-4 print:hidden ${title ? "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 md:grid-cols-[1fr_auto_1fr]" : "flex justify-between gap-6"}`}
    >
      <Link to="/" className="press justify-self-start [view-transition-name:logo]">
        <Logo
          className="text-[28px] md:text-4xl"
          nameClassName={title ? "max-md:sr-only" : undefined}
        />
      </Link>
      {title && <h1 className="text-[27px] md:text-[40px]">{title}</h1>}
      {children}
    </header>
  );
}
