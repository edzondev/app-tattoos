import { env } from "cloudflare:workers";

const encoder = new TextEncoder();

let cachedKey: CryptoKey | undefined;

// La clave no cambia: se importa una vez, no por cada enlace de una lista
const importKey = async () =>
  (cachedKey ??= await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.LINK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  ));

// El enlace es el id firmado: quien no tiene la firma no puede adivinar el de otra persona,
// y se puede volver a armar cuando haga falta sin guardarlo en la base
// `scope` separa los enlaces de cada cosa: el boceto 5 no abre la solicitud 5
export async function signToken(id: number, scope = "") {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await importKey(),
    encoder.encode(`${scope}${id}`),
  );
  return `${id}-${new Uint8Array(signature).toBase64({ alphabet: "base64url", omitPadding: true })}`;
}

export async function verifyToken(token: string, scope = "") {
  const [, id, signature] = /^(\d{1,15})-([\w-]{43})$/.exec(token) ?? [];
  if (!id || !signature) {
    return null;
  }
  const valid = await crypto.subtle.verify(
    "HMAC",
    await importKey(),
    Uint8Array.fromBase64(signature, { alphabet: "base64url" }),
    encoder.encode(`${scope}${id}`),
  );
  return valid ? Number(id) : null;
}
