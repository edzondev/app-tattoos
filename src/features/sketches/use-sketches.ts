import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { sketchSchema } from "@/features/requests/request.schema";
import type { RequestDraft, SketchInput } from "@/features/requests/request.schema";

import { PER_PERSON } from "./sketch.config";
import { drawSketch } from "./sketch.functions";

type SketchesOptions = {
  // Cuántos quedan hoy entre todos
  available: number;
  readValues: () => RequestDraft;
  // El comprobante de Turnstile sirve una vez: hace falta otro para enviar la solicitud
  onVerified: () => void;
  onDrawn: (token: string) => void;
};

// Vive en el formulario y no en su tarjeta: el botón de enviar espera al dibujo,
// y marcar "tapar un tatuaje" por error no borra lo ya dibujado
export function useSketches({ available, readValues, onVerified, onDrawn }: SketchesOptions) {
  const [tries, setTries] = useState(0);
  const [sketches, setSketches] = useState<Array<string>>([]);
  const [missing, setMissing] = useState<string>();

  const { mutate, data, isPending, isError } = useMutation({
    mutationFn: (input: SketchInput) => drawSketch({ data: input }),
    onMutate: () => {
      setTries((count) => count + 1);
      onVerified();
    },
    onSuccess: (token) => {
      if (token) {
        setSketches((current) => [...current, token]);
        onDrawn(token);
      }
    },
  });

  return {
    sketches,
    tries,
    missing,
    drawing: isPending,
    failed: isError,
    // La IA se negó a dibujar esa idea
    refused: data === null,
    canDraw: isPending || (available > 0 && tries < PER_PERSON),
    start: () => {
      // El esquema descarta lo demás: ni nombre, ni WhatsApp, ni foto llegan a la IA
      const parsed = sketchSchema.safeParse(readValues());
      setMissing(parsed.error?.issues[0]?.message);
      if (parsed.data) {
        mutate(parsed.data);
      }
    },
  };
}

export type Sketches = ReturnType<typeof useSketches>;
