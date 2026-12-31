import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { ADMIN_TABS, AdminNav } from "@/components/admin-nav";
import { Logo } from "@/components/ui/logo";
import { adminNameQuery } from "@/features/auth/auth.functions";

export const Route = createFileRoute("/admin")({
  ssr: false,
  headers: () => ({ "Cache-Control": "private, no-store" }),
  beforeLoad: async ({ context: { queryClient } }) => {
    // Si ya se sabe quién es, entra de inmediato y lo confirma por detrás.
    // Los datos no dependen de esto: `adminFn` revisa la sesión en cada llamada
    const adminName = await queryClient.ensureQueryData({
      ...adminNameQuery,
      revalidateIfStale: true,
    });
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
  const router = useRouter();

  // En el celular no hay mouse que anticipe el toque: las pestañas se cargan al abrir el panel
  useEffect(() => {
    for (const { to } of ADMIN_TABS) {
      void router.preloadRoute({ to });
    }
  }, [router]);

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
