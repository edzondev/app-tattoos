import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Logo } from "@/components/ui/logo";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex min-h-16 items-center justify-between gap-6 px-[18px] py-2 md:px-11 md:py-5 print:hidden">
      <Link to="/" className="press [view-transition-name:logo]">
        <Logo className="text-[28px] md:text-4xl" />
      </Link>
      {children}
    </header>
  );
}
