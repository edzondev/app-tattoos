import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

// Guarda algo en el servidor y luego refresca la pantalla. Devuelve si se pudo.
// Si falla no refresca: sin internet se perdería lo que la persona escribió
export function useAction() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");

  async function run(action: () => Promise<void>) {
    setStatus("busy");
    try {
      await action();
    } catch {
      setStatus("failed");
      return false;
    }
    await router.invalidate();
    setStatus("idle");
    return true;
  }

  return { run, busy: status === "busy", failed: status === "failed" };
}
