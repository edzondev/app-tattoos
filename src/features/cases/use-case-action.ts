import { useMutation } from "@tanstack/react-query";

import { whatsappUrl } from "@/lib/whatsapp";

import { updateCase } from "./case.functions";
import type { CaseAction } from "./case.schema";
import type { Case } from "./case.server";
import { actionMessage } from "./messages";

// Guarda y recién entonces abre WhatsApp con el texto escrito:
// si no se pudo guardar, el cliente no recibe un mensaje que no es cierto
export const useSaveThenWrite = (whatsapp: string) =>
  useMutation({
    mutationFn: ({ save }: { save: () => Promise<void>; text: string }) => save(),
    onSuccess: (_, { text }) => window.location.assign(whatsappUrl(whatsapp, text)),
  });

export function useCaseAction(row: Case, artistName: string) {
  const { mutate, isPending, isError } = useSaveThenWrite(row.whatsapp);
  const act = (action: CaseAction) =>
    mutate({
      save: () => updateCase({ data: { id: row.id, action } }),
      text: actionMessage(action, row, artistName),
    });
  return { act, isPending, isError };
}
