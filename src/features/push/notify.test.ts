import { env } from "cloudflare:workers";
import { afterEach, expect, it, vi } from "vitest";

import { notify } from "./notify.server";

const send = vi.spyOn(env.EMAIL, "send");

afterEach(() => {
  vi.restoreAllMocks();
});

it("manda el aviso a cada correo del panel, y si uno falla el otro sale igual", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  send.mockRejectedValueOnce(new Error("E_RECIPIENT_NOT_ALLOWED"));
  send.mockResolvedValueOnce({ messageId: "1" });

  await notify({ title: "Rosa mandó una idea", body: "Brazo: una rosa", url: "/admin" });

  expect(send.mock.calls.map(([message]) => message)).toMatchObject([
    { to: "papa@example.com", subject: "Rosa mandó una idea" },
    { to: "otro@example.com", text: "Brazo: una rosa\n\nhttps://inkyra.app/admin" },
  ]);
  expect(logged).toHaveBeenCalledOnce();
});
