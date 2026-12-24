import { useAction } from "@/lib/use-action";
import { whatsappUrl } from "@/lib/whatsapp";

import { updateCase } from "./case.functions";
import type { CaseAction } from "./case.schema";
import type { Case } from "./case.server";
import { actionMessage } from "./messages";

// Guarda y recién entonces abre WhatsApp con el texto escrito:
// si no se pudo guardar, el cliente no recibe un mensaje que no es cierto
export function useSaveThenWrite() {
  const { run, busy, failed } = useAction();

  async function save(work: () => Promise<void>, whatsapp: { number: string; text: string }) {
    if (await run(work)) {
      window.location.assign(whatsappUrl(whatsapp.number, whatsapp.text));
    }
  }

  return { save, busy, failed };
}

export function useCaseAction(row: Case, artistName: string) {
  const { run, busy, failed } = useAction();

  async function act(action: CaseAction) {
    const saved = await run(() => updateCase({ data: { id: row.id, action } }));
    if (saved && action !== "finish") {
      window.location.assign(whatsappUrl(row.whatsapp, actionMessage(action, row, artistName)));
    }
  }

  return { act, busy, failed };
}
