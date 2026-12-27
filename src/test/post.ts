import { exports } from "cloudflare:workers";
import { toJSONAsync } from "seroval";

const ORIGIN = "http://localhost:5173";
const HEADERS = { host: "localhost:5173", origin: ORIGIN };

export const open = (path: string, headers: Record<string, string> = {}) =>
  exports.default.fetch(ORIGIN + path, { headers: { ...HEADERS, ...headers } });

// Envía como lo haría cualquiera desde fuera, sin pasar por la página
export async function post(url: string, data: object, headers: Record<string, string> = {}) {
  const isForm = data.constructor === FormData;
  return exports.default.fetch(ORIGIN + url, {
    method: "POST",
    headers: {
      ...HEADERS,
      "x-tsr-serverFn": "true",
      ...(isForm ? null : { "content-type": "application/json" }),
      ...headers,
    },
    body: isForm ? data : JSON.stringify(await toJSONAsync({ data })),
  });
}

// Start responde 200 también en los errores: lo que cuenta es si entregó un enlace
export const readToken = async (response: Response) =>
  /\d+-[\w-]{43}/.exec(await response.text())?.[0] ?? "";
