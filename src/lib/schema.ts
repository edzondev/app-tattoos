import * as z from "zod/mini";

// Piezas que comparten los formularios. Los avisos los lee la persona

export const idSchema = z.int().check(z.positive());

export const whole = (min: number, max: number) =>
  z
    .int("Escribe un número.")
    .check(z.gte(min, `El mínimo es ${min}.`), z.lte(max, `El máximo es ${max}.`));

const maxText = (max: number) => z.maxLength(max, `Resúmelo un poco: máximo ${max} letras.`);

export const requiredText = (max: number, message: string) =>
  z.string().check(z.trim(), z.minLength(2, message), maxText(max));

export const optionalText = (max = 120) => z.string().check(z.trim(), maxText(max));

export const accepted = (message: string) => z.boolean().check(z.refine(Boolean, message));

export const onlyDigits = (value: string) => value.replaceAll(/\D/g, "");

// Acepta "+51 987 654 321" y guarda "987654321"
export const cellphone = z.overwrite<string>((value) =>
  onlyDigits(value).replace(/^51(?=\d{9}$)/, ""),
);

// El comprobante de Turnstile. Llega solo, un instante después de abrir la página
export const humanToken = z
  .string()
  .check(
    z.minLength(1, "Estamos comprobando que eres una persona. Espera un momento y toca otra vez."),
  );
