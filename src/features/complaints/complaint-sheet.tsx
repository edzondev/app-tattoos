import type { ReactNode } from "react";

import { Facts } from "@/components/ui/facts";
import type { Provider } from "@/features/settings/settings.schema";

import type { Complaint } from "./complaint.server";
import {
  describeConsumer,
  describeItem,
  describeProvider,
  formatFullDay,
  formatNumber,
  KIND_LABELS,
} from "./labels";

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-ink break-inside-avoid border-t-2 pt-4">
      <h3 className="mb-1 text-lg font-bold">{title}</h3>
      {children}
    </section>
  );
}

// La Hoja de Reclamación con todo lo que pide el Anexo I. Sirve en pantalla y en papel
export function ComplaintSheet({ row, provider }: { row: Complaint; provider: Provider }) {
  return (
    <>
      <div>
        <p className="font-bold">Libro de Reclamaciones</p>
        <h2 className="text-[28px] md:text-[34px]">Hoja de Reclamación</h2>
        <p className="text-lg font-bold">{formatNumber(row)}</p>
        <p className="first-letter:uppercase">{formatFullDay(row.createdAt)}</p>
        <p className="mt-2">{describeProvider(provider).join(", ")}</p>
      </div>
      <Part title="1. Quién reclama">
        <Facts facts={describeConsumer(row)} />
      </Part>
      <Part title="2. Qué contrató">
        <Facts facts={describeItem(row)} />
      </Part>
      <Part title={`3. ${KIND_LABELS[row.kind]}`}>
        <p className="wrap-anywhere whitespace-pre-line">{row.detail}</p>
        <p className="mt-3 font-bold">Pedido</p>
        <p className="wrap-anywhere whitespace-pre-line">{row.demand}</p>
        <p className="mt-3">Conforme: {row.name}, por medio de la web.</p>
      </Part>
      <Part title="4. Respuesta del proveedor">
        {row.answeredAt ? (
          <>
            <p className="wrap-anywhere whitespace-pre-line">{row.response}</p>
            <p className="mt-3 first-letter:uppercase">{formatFullDay(row.answeredAt)}</p>
          </>
        ) : (
          <p>Pendiente.</p>
        )}
      </Part>
    </>
  );
}

// Textos obligatorios al pie del formato oficial: no se reescriben
export function LegalNotes() {
  return (
    <div className="flex flex-col gap-2 text-[15px]">
      <p>
        <strong>Reclamo:</strong> disconformidad relacionada a los productos o servicios.
      </p>
      <p>
        <strong>Queja:</strong> disconformidad no relacionada a los productos o servicios; o,
        malestar o descontento respecto a la atención al público.
      </p>
      <p>
        La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es
        requisito previo para interponer una denuncia ante el INDECOPI.
      </p>
      <p>
        El proveedor debe dar respuesta al reclamo o queja en un plazo no mayor a quince (15) días
        hábiles, el cual es improrrogable.
      </p>
    </div>
  );
}
