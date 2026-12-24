import { MAX_PHOTO_SIDE } from "./request.schema";

// Una foto de celular pesa varios MB. Reducida sube rápido aun con mala señal
export async function shrinkPhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Este navegador no puede preparar la foto");
  }
  // JPEG no tiene transparencia: sin fondo, un PNG recortado saldría negro
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.85);
  });
  if (!blob) {
    throw new Error("No se pudo preparar la foto");
  }
  return new File([blob], "foto.jpg", { type: blob.type });
}
