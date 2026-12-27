import * as z from "zod/mini";

import { cellphone, optionalText, whole } from "@/lib/schema";

import { DEFAULT_PRICING } from "../requests/price";

const soles = whole(0, 20_000);
const range = z.object({ min: soles, max: soles }).check(
  z.refine(({ min, max }) => min <= max, {
    path: ["max"],
    error: "En cada precio, el primero va más bajo que el segundo.",
  }),
);
const ranges = z.tuple([range, range, range]);
const phone = z
  .string()
  .check(cellphone, z.regex(/^(9\d{8})?$/, "Los celulares tienen 9 números y empiezan con 9."));

export const settingsSchema = z.object({
  pricing: z.object({
    table: z.object({ line: ranges, shade: ranges, fill: ranges, realism: ranges }),
    colorPercent: whole(0, 200),
  }),
  depositPercent: whole(1, 100),
  depositMin: soles,
  validDays: whole(1, 60),
  weekdays: z.array(whole(0, 6)),
  // Las casillas vacías se descartan
  hours: z.pipe(
    z.array(z.string().check(z.regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/))),
    z.transform((hours: Array<string>) => [...new Set(hours)].filter(Boolean).toSorted()),
  ),
  payHolder: optionalText(),
  payNumber: phone,
  artistName: optionalText(),
  whatsapp: phone,
  // Qué pasa si el cliente cambia la fecha o cancela. Lo decide el tatuador: vacío, la web no promete nada
  cancelPolicy: optionalText(300),
  // El enlace "Pedir reseñas" de su ficha de Google
  reviewUrl: z.union(
    [z.literal(""), z.url({ protocol: /^https$/ })],
    "El enlace de reseñas empieza con https://",
  ),
  // Solo la ve quien ya tiene su cita confirmada
  address: optionalText(),
  // Datos legales. Son públicos: van en la privacidad y en el Libro de Reclamaciones
  legalName: optionalText(),
  ruc: z.string().check(z.trim(), z.regex(/^((10|15|17|20)\d{9})?$/, "El RUC tiene 11 números.")),
  legalAddress: optionalText(),
  email: z.union([z.literal(""), z.email()], "Escribe un correo válido."),
});

export type Settings = z.output<typeof settingsSchema>;

// Sin horario ni Yape no se puede cotizar. Los pone el tatuador, no se inventan aquí
export const DEFAULT_SETTINGS: Settings = {
  pricing: DEFAULT_PRICING,
  depositPercent: 30,
  depositMin: 50,
  validDays: 7,
  weekdays: [],
  hours: [],
  payHolder: "",
  payNumber: "",
  artistName: "",
  whatsapp: "",
  cancelPolicy: "",
  reviewUrl: "",
  address: "",
  legalName: "",
  ruc: "",
  legalAddress: "",
  email: "",
};

export type Provider = Pick<Settings, "legalName" | "ruc" | "legalAddress" | "email">;

// Sin estos datos el Libro de Reclamaciones y la privacidad están incompletos
export const hasLegalData = ({ legalName, ruc, legalAddress, email }: Provider) =>
  [legalName, ruc, legalAddress, email].every((value) => value !== "");

export const canQuote = ({ weekdays, hours, payHolder, payNumber }: Settings) =>
  weekdays.length > 0 && hours.length > 0 && payHolder !== "" && payNumber !== "";

// Lo que hay en el formulario mientras se llena
export type SettingsDraft = z.input<typeof settingsSchema>;
