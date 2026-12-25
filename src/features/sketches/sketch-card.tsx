import { useState } from "react";
import type { SubmitEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AreaField } from "@/components/ui/field";
import type { Errors } from "@/components/ui/field";
import { requestSketch } from "@/features/requests/request.functions";
import { ideaSchema } from "@/features/requests/request.schema";
import type { ClientRequest } from "@/features/requests/request.server";
import { useAction } from "@/lib/use-action";

import { SketchImages } from "./sketch-images";

// Opcional: la solicitud ya está enviada y nada de lo que pase aquí la afecta
export function SketchCard({
  request: { idea, status, sketches, sketchesLeft },
  token,
}: {
  request: ClientRequest;
  token: string;
}) {
  const { run, busy, failed } = useAction();
  const [errors, setErrors] = useState<Errors>({});
  const hasSketch = sketches.length > 0;

  const isOver = status === "done" || status === "closed";
  if (isOver || (!hasSketch && sketchesLeft === 0)) {
    return null;
  }

  async function draw(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = ideaSchema.safeParse(new FormData(event.currentTarget).get("idea"));
    setErrors(result.success ? {} : { idea: result.error.issues.map(({ message }) => message) });
    if (result.success) {
      await run(() => requestSketch({ data: { token, idea: result.data } }));
    }
  }

  return (
    <Card tone="blue">
      <h2 className="text-[28px] md:text-[34px]">
        {hasSketch ? "Así se podría ver" : "¿Quieres ver un boceto?"}
      </h2>
      <p>
        Lo dibuja una IA para conversar la idea. El diseño que te tatúan lo prepara el tatuador.
      </p>
      <SketchImages path={`/s/${token}`} sketches={sketches} />
      {sketchesLeft > 0 && (
        <form noValidate onSubmit={draw} className="flex flex-col gap-3">
          <AreaField
            label={hasSketch ? "Cambia lo que quieras" : "Descríbelo con detalle"}
            name="idea"
            errors={errors}
            defaultValue={idea}
          />
          <p className="text-[15px]">
            La IA solo lee este texto, no ve tu foto.
            {hasSketch
              ? " Te queda un boceto más."
              : ` Tienes ${sketchesLeft === 1 ? "un intento" : "dos intentos"}.`}
          </p>
          {failed && (
            <Alert title="No salió el boceto">
              Tu solicitud ya está enviada. Prueba otra vez o espera al tatuador.
            </Alert>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Dibujando" : hasSketch ? "Dibujar otra vez" : "Ver un boceto"}
          </Button>
          <p role="status" className="font-bold">
            {busy && "Puedes cerrar esta página. El boceto quedará aquí."}
          </p>
        </form>
      )}
    </Card>
  );
}
