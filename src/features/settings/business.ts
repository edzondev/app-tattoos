import type { Pricing } from "@/features/requests/price";
import { SITE_URL } from "@/lib/site";

// Lo que Google lee del negocio. Solo datos ciertos: sin reseñas ni horarios supuestos
export function describeBusiness({ pricing, whatsapp }: { pricing: Pricing; whatsapp: string }) {
  const ranges = Object.values(pricing.table).flat();
  const min = Math.min(...ranges.map((range) => range.min));
  const max = Math.max(...ranges.map((range) => range.max));
  return {
    "@context": "https://schema.org",
    "@type": "TattooParlor",
    name: "Inkyra",
    url: SITE_URL,
    image: `${SITE_URL}/compartir.jpg`,
    priceRange: `S/ ${min} - S/ ${max}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "San Juan de Lurigancho",
      addressRegion: "Lima",
      addressCountry: "PE",
    },
    ...(whatsapp ? { telephone: `+51${whatsapp}` } : null),
  };
}
