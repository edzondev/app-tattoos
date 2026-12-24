import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";

import { Logo } from "@/components/ui/logo";
import { authClient } from "@/features/auth/auth-client";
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
  const router = useRouter();

  async function leave() {
    await authClient.signOut();
    await router.invalidate();
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 p-4 pb-10 md:p-8">
      <header className="flex items-center justify-between">
        <Logo className="text-[28px]" />
        <button
          type="button"
          onClick={leave}
          className="min-h-11 cursor-pointer px-2 font-bold underline underline-offset-4"
        >
          Salir
        </button>
      </header>
      <main className="flex flex-col gap-4">
        <Outlet />
      </main>
    </div>
  );
}
