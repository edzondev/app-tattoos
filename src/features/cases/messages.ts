import { firstName, formatSoles, ZONE_LABELS } from "@/features/requests/labels";
import type { Zone } from "@/features/requests/price";
import { formatDateTime } from "@/lib/lima";

import type { CaseAction } from "./case.schema";

// La hora ya termina en punto ("3:00 p. m."): después de una fecha no va otro
// Textos que se abren escritos en WhatsApp. El tatuador puede cambiarlos antes de enviar

type Client = { name: string; link: string };

const greet = (name: string, artistName: string) =>
  `Hola ${firstName(name)}, ${artistName ? `soy ${artistName} de Inkyra` : "te escribo de Inkyra"}.`;

export const quoteMessage = (
  { name, link, zone }: Client & { zone: Zone },
  artistName: string,
  price: number,
  deposit: number,
) =>
  `${greet(name, artistName)} Tu tatuaje (${ZONE_LABELS[zone].toLowerCase()}) queda en ${formatSoles(price)}. Elige tu fecha y sepárala con ${formatSoles(deposit)} aquí: ${link}`;

// Lleva el enlace: también es la forma de devolvérselo a quien lo perdió
export const helloMessage = ({ name, link }: Client, artistName: string) =>
  `${greet(name, artistName)} Te escribo por tu tatuaje. Tu solicitud está aquí: ${link}`;

export const appointmentReminder = (
  { name, link, startsAt }: Client & { startsAt: Date },
  artistName: string,
) =>
  `${greet(name, artistName)} Te recuerdo tu cita: ${formatDateTime(startsAt)} Aquí están los detalles: ${link}`;

export const movedMessage = (
  { name, link, startsAt }: Client & { startsAt: Date },
  artistName: string,
) =>
  `${greet(name, artistName)} Cambié tu cita al ${formatDateTime(startsAt)} Aquí están los detalles: ${link}`;

export function actionMessage(
  action: CaseAction,
  {
    name,
    link,
    price,
    deposit,
    startsAt,
  }: Client & {
    price: number | null;
    deposit: number | null;
    startsAt: Date | null;
  },
  artistName: string,
) {
  const hello = greet(name, artistName);
  switch (action) {
    case "remind":
      return `${hello} ¿Pudiste ver tu cotización de ${formatSoles(price ?? 0)}? Tus fechas siguen aquí: ${link}`;
    case "arrived":
      return `${hello} Llegó tu adelanto de ${formatSoles(deposit ?? 0)}. Tu cita es el ${startsAt ? formatDateTime(startsAt) : ""} Todo está aquí: ${link}`;
    case "missing":
      return `${hello} Todavía no veo tu adelanto de ${formatSoles(deposit ?? 0)}. ¿Me dices a qué hora lo mandaste? También puedes elegir otra fecha aquí: ${link}`;
    case "finish":
      return `${hello} Gracias por tatuarte conmigo. Si tienes una duda mientras sana, escríbeme por aquí. Tu página queda aquí: ${link}`;
    case "close":
      return startsAt
        ? `${hello} Tengo que cancelar tu cita del ${formatDateTime(startsAt)} `
        : `${hello} Vi tu idea y esta vez no puedo hacerla. `;
  }
}
