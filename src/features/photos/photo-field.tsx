import { useState } from "react";
import type { ReactNode } from "react";

import { useField } from "@/components/form/context";
import { FieldError } from "@/components/form/fields";

import { shrinkPhoto } from "./shrink-photo";

// La dirección temporal ocupa memoria hasta que se suelta: se crea y se libera con la imagen
export function PhotoPreview({ file, className }: { file: File; className: string }) {
  return (
    <img
      ref={(image) => {
        if (!image) {
          return undefined;
        }
        const url = URL.createObjectURL(file);
        image.src = url;
        return () => URL.revokeObjectURL(url);
      }}
      alt="La foto que elegiste"
      className={`appear ${className}`}
    />
  );
}

// Un campo de foto que la reduce al elegirla. El dibujo de adentro lo pone cada formulario
export function PhotoField({ className, children }: { className: string; children: ReactNode }) {
  const { setValue, props } = useField<File | undefined>();
  const [unreadable, setUnreadable] = useState(false);

  async function choose(input: HTMLInputElement) {
    const [file] = input.files ?? [];
    if (!file) {
      return;
    }
    // Sin esto, volver a elegir la misma foto no avisa del cambio
    input.value = "";
    try {
      setValue(await shrinkPhoto(file));
      setUnreadable(false);
    } catch {
      setUnreadable(true);
    }
  }

  return (
    <div>
      <label
        className={`has-focus-visible:outline-ink relative flex cursor-pointer items-center font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${className}`}
      >
        <input
          {...props}
          type="file"
          accept="image/*"
          onChange={(event) => choose(event.currentTarget)}
          className="sr-only"
        />
        {children}
      </label>
      {unreadable ? (
        <p role="alert" className="text-error mt-1 font-bold">
          No pudimos abrir esa foto. Prueba con otra.
        </p>
      ) : (
        <FieldError />
      )}
    </div>
  );
}
