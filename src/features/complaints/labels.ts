import type { Fact } from "@/components/ui/facts";
import type { Provider } from "@/features/settings/settings.schema";
import { formatDay, toDay } from "@/lib/lima";

import type { ITEMS, KINDS } from "./complaint.schema";
import type { Complaint } from "./complaint.server";

export const KIND_LABELS: Record<(typeof KINDS)[number], string> = {
  claim: "Reclamo",
  grievance: "Queja",
};
export const ITEM_LABELS: Record<(typeof ITEMS)[number], string> = {
  service: "Servicio",
  product: "Producto",
};

// "N.º 000000001-2027", como pide el formato oficial
export const formatNumber = ({ id, createdAt }: Complaint) =>
  `N.º ${String(id).padStart(9, "0")}-${toDay(createdAt).slice(0, 4)}`;

export const formatFullDay = (date: Date) =>
  `${formatDay(toDay(date))} de ${toDay(date).slice(0, 4)}`;

export const describeProvider = ({ legalName, ruc, legalAddress }: Provider): Array<string> =>
  [legalName || "Inkyra", ruc && `RUC ${ruc}`, legalAddress].filter(Boolean);

export const describeConsumer = (row: Complaint): Array<Fact> => [
  ["Nombre", row.name],
  ["DNI o CE", row.document],
  ["Dirección", row.address],
  ["Teléfono", row.phone],
  ["Correo", row.email],
  ["Padre o madre", row.guardian],
];

export const describeItem = ({ item, amount, description }: Complaint): Array<Fact> => [
  ["Bien contratado", ITEM_LABELS[item]],
  ["Monto reclamado", amount !== null && `S/ ${amount.toFixed(2)}`],
  ["Descripción", description],
];

// La ley pide responder por escrito al correo: se abre ya escrito
export const answerMailUrl = (row: Complaint, response: string, provider: Provider) =>
  `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(
    `Respuesta a tu ${KIND_LABELS[row.kind].toLowerCase()} ${formatNumber(row)}`,
  )}&body=${encodeURIComponent(
    `Hola ${row.name}:\n\n${response}\n\n${describeProvider(provider).join("\n")}`,
  )}`;
