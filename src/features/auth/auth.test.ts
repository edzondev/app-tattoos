import { describe, expect, it } from "vitest";

import { db } from "@/db";
import { user } from "@/db/schema";

import { signIn } from "../../../test/session";
import { auth, getAdmin } from "./auth.server";

const createUser = async (email: string, emailVerified = true) => {
  const { internalAdapter } = await auth.$context;
  return internalAdapter.createUser({ name: "Prueba", email, emailVerified }, { method: "oauth" });
};

describe("crear cuenta", () => {
  it("deja entrar a un correo de la lista, sin importar mayúsculas", async () => {
    await expect(createUser("Papa@Example.com")).resolves.toMatchObject({ name: "Prueba" });
  });

  it("rechaza un correo fuera de la lista y no guarda nada", async () => {
    await expect(createUser("extrano@example.com")).rejects.toThrow();
    expect(await db.select().from(user)).toHaveLength(0);
  });

  it("rechaza un correo de la lista que Google no verificó", async () => {
    await expect(createUser("papa@example.com", false)).rejects.toThrow();
  });
});

describe("getAdmin", () => {
  it("reconoce la sesión de un correo autorizado", async () => {
    const { id, headers } = await signIn("papa@example.com");
    expect(await getAdmin(headers)).toMatchObject({ id });
  });

  it("rechaza una sesión válida si el correo ya no está en la lista", async () => {
    const { headers } = await signIn("antiguo@example.com");
    expect(await getAdmin(headers)).toBeNull();
  });

  it("rechaza sin sesión", async () => {
    expect(await getAdmin(new Headers({ host: "localhost:5173" }))).toBeNull();
  });
});
