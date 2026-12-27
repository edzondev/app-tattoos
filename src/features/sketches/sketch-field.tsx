import { Link } from "@tanstack/react-router";

import { useField } from "@/components/form/context";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Choice } from "@/features/requests/choice";

import { SketchImage, sketchUrl } from "./sketch-image";
import { PER_PERSON } from "./sketch.config";
import type { Sketches } from "./use-sketches";

const REFUSED = {
  title: "La IA no puede dibujar esa idea",
  text: "Suele pasar con personajes y marcas. Descríbela de otra forma o envíala así: el tatuador sí la verá.",
};
const FAILED = {
  title: "No salió el boceto",
  text: "Prueba otra vez o envía tu idea así. El boceto es opcional.",
};

// En el celular la barra fija taparía el aviso y parecería que el botón no hizo nada
const reveal = (node: HTMLElement | null) => node?.scrollIntoView({ block: "nearest" });

type SketchFieldProps = {
  // El dibujo que se ve antes del primer boceto
  example: string;
  state: Sketches;
};

// Opcional: si la IA falla o se acaban los bocetos, la solicitud se envía igual
export function SketchField({ example, state }: SketchFieldProps) {
  const { value: chosen, setValue: choose, props } = useField<string>();
  const { sketches, tries, missing, drawing, failed, refused, canDraw, start } = state;

  // Aunque elija no mandar ninguno, sigue viendo el último
  const shown = chosen || sketches.at(-1);
  const failure = failed ? FAILED : refused ? REFUSED : undefined;
  const notice = missing ? { title: "Todavía no", text: missing } : failure;

  return (
    // Antes del primer boceto, en el celular, el ejemplo va al lado del botón: así se ve sin deslizar
    <Card
      tone="blue"
      dense
      data-empty={shown ? undefined : true}
      className="[grid-area:sketch] max-md:data-empty:grid max-md:data-empty:grid-cols-[88px_minmax(0,1fr)] max-md:data-empty:gap-x-3.5"
    >
      <h2 className="heading max-md:in-data-empty:col-start-2 max-md:in-data-empty:text-[23px] xl:text-[38px]">
        {shown ? "Así se podría ver" : "Mira tu idea dibujada"}
      </h2>
      <p className="max-md:in-data-empty:text-small max-md:in-data-empty:col-span-2 max-md:in-data-empty:row-start-4">
        Una IA dibuja un boceto y se lo mandas al tatuador. Es opcional. El diseño final lo prepara
        él.
      </p>
      <div className="flex grow flex-col gap-3 max-md:in-data-empty:col-start-1 max-md:in-data-empty:row-span-2 max-md:in-data-empty:row-start-1 md:max-xl:order-last xl:flex-row">
        <div className="bg-cream border-ink rounded-inner relative aspect-square overflow-hidden border-2 md:aspect-auto md:min-h-72 md:grow">
          <img
            src={shown ? sketchUrl(shown) : example}
            alt={shown ? "Boceto de tu idea" : ""}
            className={`absolute inset-0 size-full object-contain p-1.5 md:p-3 ${drawing ? "motion-safe:animate-working" : ""}`}
          />
          <span className="bg-ink text-bone absolute top-3 left-3 rounded-full px-3 py-0.5 text-sm font-bold max-md:in-data-empty:hidden">
            {drawing ? "Dibujando" : shown ? `Boceto ${sketches.indexOf(shown) + 1}` : "Ejemplo"}
          </span>
        </div>
        {shown && (
          <fieldset className="grid grid-cols-3 gap-2.5 xl:w-[120px] xl:shrink-0 xl:grid-cols-1">
            <legend className="sr-only">¿Cuál le mandas al tatuador?</legend>
            {sketches.map((token, index) => (
              <Choice
                key={token}
                name={props.name}
                checked={chosen === token}
                onChange={() => choose(token)}
                className="has-checked:[&_img]:invert-0"
              >
                <SketchImage token={token} alt="" />
                Mandar {index + 1}
              </Choice>
            ))}
            {canDraw && sketches.length < PER_PERSON && (
              <p className="border-mute text-mute text-small rounded-inner flex items-center justify-center border-2 border-dashed p-2 text-center leading-tight font-bold">
                Aquí sale el segundo
              </p>
            )}
            <Choice name={props.name} checked={chosen === ""} onChange={() => choose("")}>
              No mandar
            </Choice>
          </fieldset>
        )}
      </div>
      {canDraw && (
        <Button
          disabled={drawing}
          onClick={start}
          className="max-md:in-data-empty:col-start-2 max-md:in-data-empty:row-start-2"
        >
          {drawing ? "Dibujando" : shown ? "Dibujar otra vez" : "Dibujar mi idea"}
        </Button>
      )}
      <div className="text-small flex flex-col gap-2.5 max-md:in-data-empty:col-span-2 max-md:in-data-empty:row-start-3">
        {notice && (
          <div ref={reveal}>
            <Alert title={notice.title}>{notice.text}</Alert>
          </div>
        )}
        <p role="status" className="font-bold empty:hidden">
          {drawing && (
            <span ref={reveal}>
              Suele tardar menos de un minuto. Mientras tanto, llena tus datos: podrás enviar cuando
              esté listo.
            </span>
          )}
          {!canDraw &&
            tries === 0 &&
            "Por ahora no quedan bocetos. Envía tu idea así: el tatuador la ve igual."}
        </p>
        {canDraw && !drawing && (
          <p>
            {shown && "Cambia tu descripción, el estilo o el color. Te queda uno más. "}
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
        )}
      </div>
    </Card>
  );
}
