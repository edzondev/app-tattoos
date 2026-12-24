import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AdminNav } from "@/components/admin-nav";
import { Logo } from "@/components/ui/logo";
import { getAdminName } from "@/features/auth/auth.functions";

export const Route = createFileRoute("/admin")({
  beforeLoad: async () => {
    const adminName = await getAdminName();
    if (!adminName) {
      throw redirect({ to: "/login" });
    }
    return { adminName };
  },
  head: () => ({
    meta: [{ title: "Panel, Inkyra" }, { name: "robots", content: "noindex" }],
    links: [{ rel: "manifest", href: "/manifest.webmanifest" }],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col lg:flex-row lg:gap-6 lg:p-6">
      <aside className="max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:order-last lg:sticky lg:top-6 lg:w-[210px] lg:shrink-0 lg:self-start">
        <Logo className="mb-7 px-3 text-[32px] max-lg:hidden" />
        <AdminNav />
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-2.5 px-2.5 pt-4 pb-5 lg:gap-4 lg:p-0">
        <Outlet />
      </main>
    </div>
  );
}
