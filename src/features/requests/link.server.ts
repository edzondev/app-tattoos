import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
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

// El navegador recuerda la última solicitud que abrió, para volver a ella desde la portada.
// La pone el servidor: Safari borra a los 7 días lo que guarda JavaScript, y una cita puede tardar más
const COOKIE = "solicitud";
const COOKIE_DAYS = 180;

export const rememberLink = (token: string) =>
  setCookie(COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_DAYS * 86_400,
  });

// Solo si es la recordada: abrir una solicitud vieja no hace olvidar la actual
export function forgetLink(token: string) {
  if (getCookie(COOKIE) === token) {
    deleteCookie(COOKIE, { path: "/" });
  }
}

export async function readMyLink() {
  const token = getCookie(COOKIE);
  return token && (await verifyToken(token)) !== null ? token : null;
}
