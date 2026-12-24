import type { ReactNode } from "react";

export function AdminHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-2 pb-2">
      <h1 className="text-[54px] first-letter:uppercase lg:text-[76px]">{title}</h1>
      <p className="text-ash text-lg first-letter:uppercase">{children}</p>
    </div>
  );
}
