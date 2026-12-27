import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { useField } from "@/components/form/context";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Choice } from "@/features/requests/choice";
import { sketchSchema } from "@/features/requests/request.schema";
import type { RequestDraft, SketchInput } from "@/features/requests/request.schema";

import { SketchImage } from "./sketch-image";
import { PER_PERSON } from "./sketch.config";
import { drawSketch } from "./sketch.functions";

const REFUSED = {
  title: "La IA no puede dibujar esa idea",
  text: "Suele pasar con personajes y marcas. Descríbela de otra forma o envíala así: el tatuador sí la verá.",
};
const FAILED = {
  title: "No salió el boceto",
  text: "Prueba otra vez o envía tu idea así. El boceto es opcional.",
};

type SketchFieldProps = {
  // Cuántos quedan hoy entre todos
  available: number;
  readValues: () => RequestDraft;
  // El comprobante de Turnstile sirve una vez: hace falta otro para enviar la solicitud
  onVerified: () => void;
};

// Opcional: si la IA falla o se acaban los bocetos, la solicitud se envía igual
export function SketchField({ available, readValues, onVerified }: SketchFieldProps) {
  const { value: chosen, setValue: choose, props } = useField<string>();
  const [tries, setTries] = useState(0);
  const [sketches, setSketches] = useState<Array<string>>([]);
  const [missing, setMissing] = useState<string>();

  const draw = useMutation({
    mutationFn: (input: SketchInput) => drawSketch({ data: input }),
    onMutate: () => {
      setTries((count) => count + 1);
      onVerified();
    },
    onSuccess: (token) => {
      if (token) {
        setSketches((current) => [...current, token]);
        choose(token);
      }
    },
  });

  if (available === 0 && tries === 0) {
    return null;
  }

  function start() {
    // El esquema descarta lo demás: ni nombre, ni WhatsApp, ni foto llegan a la IA
    const { data, error } = sketchSchema.safeParse(readValues());
    setMissing(error?.issues[0]?.message);
    if (data) {
      draw.mutate(data);
    }
  }

  const hasSketch = sketches.length > 0;
  const canDraw = available > 0 && tries < PER_PERSON;
  const failure = draw.isError ? FAILED : draw.data === null ? REFUSED : undefined;

  return (
    <Card tone="blue">
      <h2 className="heading">{hasSketch ? "Así se podría ver" : "Mira tu idea dibujada"}</h2>
      <p>
        Una IA dibuja un boceto y se lo mandas al tatuador con tu cotización. Es opcional. El diseño
        final lo prepara él.
      </p>
      {hasSketch && (
        <fieldset>
          <legend className="mb-3 font-bold">¿Cuál le mandas?</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {sketches.map((token, index) => (
              <Choice
                key={token}
                name={props.name}
                checked={chosen === token}
                onChange={() => choose(token)}
                className="has-checked:[&_img]:invert-0"
              >
                <SketchImage token={token} alt="" />
                Boceto {index + 1}
              </Choice>
            ))}
            <Choice
              name={props.name}
              checked={chosen === ""}
              onChange={() => choose("")}
              className="min-h-14"
            >
              Ninguno
            </Choice>
          </div>
        </fieldset>
      )}
      {missing && <Alert title="Todavía no">{missing}</Alert>}
      {!missing && failure && <Alert title={failure.title}>{failure.text}</Alert>}
      {(canDraw || draw.isPending) && (
        <>
          <Button disabled={draw.isPending} onClick={start}>
            {draw.isPending ? "Dibujando" : hasSketch ? "Dibujar otra vez" : "Ver mi idea"}
          </Button>
          <p className="text-small">
            {hasSketch && "Cambia tu descripción, el detalle o el color. Te queda uno más. "}
            La IA es de OpenAI y solo recibe tu idea, el tamaño y el estilo. No escribas datos
            personales.{" "}
            <Link
              to="/privacidad"
              target="_blank"
              className="font-bold underline underline-offset-4"
            >
              Más sobre tus datos
            </Link>
          </p>
        </>
      )}
      <p role="status" className="font-bold empty:hidden">
        {draw.isPending &&
          "Puede tardar un par de minutos. Mientras tanto, llena tus datos. Si envías antes, va sin este boceto."}
      </p>
    </Card>
  );
}
