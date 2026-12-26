import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { MouseEvent } from "react";
import type { ZodError } from "zod";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Choice } from "@/features/requests/choice";
import { sketchSchema } from "@/features/requests/request.schema";
import { resetTurnstile } from "@/features/requests/turnstile";

import { sketchUrl } from "./sketch-image";
import { drawSketch } from "./sketch.functions";

// El primero y una corrección
const PER_PERSON = 2;

const FAILURES = {
  unverified: {
    title: "Un segundo más",
    text: "Estamos comprobando que eres una persona. Espera un momento y toca otra vez.",
  },
  refused: {
    title: "La IA no puede dibujar esa idea",
    text: "Suele pasar con personajes y marcas. Descríbela de otra forma o envíala así: el tatuador sí la verá.",
  },
  failed: {
    title: "No salió el boceto",
    text: "Prueba otra vez o envía tu idea así. El boceto es opcional.",
  },
};

type SketchFieldProps = {
  initialLeft: number;
  onInvalid: (form: HTMLFormElement, error: ZodError) => void;
};

// Opcional: si la IA falla o se acaban los bocetos, la solicitud se envía igual
export function SketchField({ initialLeft, onInvalid }: SketchFieldProps) {
  const [left, setLeft] = useState(Math.min(initialLeft, PER_PERSON));
  const [sketches, setSketches] = useState<Array<string>>([]);
  const [chosen, setChosen] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [failure, setFailure] = useState<keyof typeof FAILURES>();

  if (initialLeft === 0) {
    return null;
  }

  async function draw({ currentTarget: { form } }: MouseEvent<HTMLButtonElement>) {
    if (!form) {
      return;
    }
    // Solo los campos que la IA necesita: ni nombre, ni WhatsApp, ni foto
    const all = new FormData(form);
    const data = new FormData();
    for (const name of Object.keys(sketchSchema.shape)) {
      data.set(name, all.get(name) ?? "");
    }
    const result = sketchSchema.safeParse(Object.fromEntries(data));
    if (!result.success) {
      onInvalid(form, result.error);
      return;
    }
    if (!result.data["cf-turnstile-response"]) {
      setFailure("unverified");
      return;
    }

    setFailure(undefined);
    setDrawing(true);
    // El comprobante ya se usó: hace falta otro para enviar la solicitud
    resetTurnstile();
    try {
      const token = await drawSketch({ data });
      if (token) {
        setSketches((current) => [...current, token]);
        setChosen(token);
      } else {
        setFailure("refused");
      }
    } catch {
      setFailure("failed");
    }
    setLeft((current) => current - 1);
    setDrawing(false);
  }

  const hasSketch = sketches.length > 0;

  return (
    <Card tone="blue">
      <h2 className="text-[28px] md:text-[34px]">
        {hasSketch ? "Así se podría ver" : "Mira tu idea dibujada"}
      </h2>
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
                name="sketch"
                value={token}
                checked={chosen === token}
                onChange={() => setChosen(token)}
                className="has-checked:[&_img]:invert-0"
              >
                <img
                  src={sketchUrl(token)}
                  alt=""
                  width={1024}
                  height={1024}
                  className="h-auto w-full rounded-[10px] bg-[#fffdf7]"
                />
                Boceto {index + 1}
              </Choice>
            ))}
            <Choice
              name="sketch"
              value=""
              checked={chosen === ""}
              onChange={() => setChosen("")}
              className="min-h-14"
            >
              Ninguno
            </Choice>
          </div>
        </fieldset>
      )}
      {failure && <Alert title={FAILURES[failure].title}>{FAILURES[failure].text}</Alert>}
      {left > 0 && (
        <>
          <Button type="button" disabled={drawing} onClick={draw}>
            {drawing ? "Dibujando" : hasSketch ? "Dibujar otra vez" : "Ver mi idea"}
          </Button>
          <p className="text-[15px]">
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
        {drawing &&
          "Puede tardar un par de minutos. Mientras tanto, llena tus datos. Si envías antes, va sin este boceto."}
      </p>
    </Card>
  );
}
