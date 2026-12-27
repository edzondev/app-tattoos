import type { ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Algo que el tatuador tiene que completar en Ajustes
export const SetupCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card tone="sand" className="items-start">
    <h2 className="text-[28px]">{title}</h2>
    <p>{children}</p>
    <ButtonLink to="/admin/ajustes">Ir a Ajustes</ButtonLink>
  </Card>
);

export const NotReadyCard = () => (
  <SetupCard title="Antes de cotizar">
    Pon tus días, tus horas y tu Yape. Sin eso no hay fechas ni a dónde pagar.
  </SetupCard>
);
