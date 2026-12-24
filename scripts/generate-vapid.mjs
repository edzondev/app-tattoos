// Crea el par de claves de los avisos. Cambiarlas obliga a reactivar los avisos en cada celular
import { generateKeyPairSync } from "node:crypto";
const { x, y, d } = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({
  format: "jwk",
});
const publicKey = Buffer.concat([
  Buffer.from([4]),
  Buffer.from(x, "base64url"),
  Buffer.from(y, "base64url"),
]);
console.log(`VAPID_PUBLIC_KEY=${publicKey.toString("base64url")}\nVAPID_PRIVATE_KEY=${d}`);
