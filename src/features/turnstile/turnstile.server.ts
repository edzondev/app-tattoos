import { getRequestIP } from "@tanstack/react-start/server";
import { env } from "cloudflare:workers";

// Cada comprobante de Turnstile sirve una sola vez y lo valida Cloudflare
export async function assertHuman(token: string) {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      secret: env.TURNSTILE_SECRET_KEY,
      response: token,
      remoteip: getRequestIP(),
    }),
  });
  const { success } = await response.json<{ success: boolean }>();
  if (!success) {
    throw new Error("Turnstile rechazó el envío");
  }
}
