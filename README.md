# Inkyra

Web de citas para un tatuador de San Juan de Lurigancho, Lima. Un solo Worker de Cloudflare con TanStack Start, D1, R2, Images y Workers AI.

## Empezar

```bash
pnpm install
cp .env.example .env.local   # completa los valores
pnpm db:migrate:local
pnpm dev
```

## Comandos

| Comando                  | Qué hace                                    |
| ------------------------ | ------------------------------------------- |
| `pnpm check`             | Lint, formato, tipos y pruebas              |
| `pnpm build`             | Compila el Worker                           |
| `pnpm deploy`            | Compila y despliega                         |
| `pnpm db:generate`       | Crea una migración desde `src/db/schema.ts` |
| `pnpm db:migrate:local`  | Aplica las migraciones en tu máquina        |
| `pnpm db:migrate:remote` | Aplica las migraciones en la base **real**  |
| `pnpm vapid:generate`    | Crea las claves de los avisos               |

El proyecto usa `cf` y `cloudflare.config.ts`. No usa Wrangler.

## Ramas

`master` es lo que está en inkyra.app: cada push a `master` compila y despliega. Las demás ramas no publican.

Si un cambio trae una migración, aplícala en la base real antes de pasarlo a `master`.

## Reglas

- El estado de una solicitud solo cambia en `src/features/requests/transitions.server.ts`.
- Los precios, el horario y el Yape se guardan en Ajustes. En el código solo hay valores de partida.
- Cada mañana a las 8 (Lima) corre `src/features/daily/daily.server.ts`: resumen del día, fotos borradas a los 90 días del cierre y el resto a los 2 años. Si cambias un plazo, cambia también `src/routes/privacidad.tsx`.
- La portada lleva `noindex` hasta que Ajustes tenga horario, Yape y datos legales (`listed` en `settings.functions.ts`).
- Toda función del panel nace de `adminFn`, que exige sesión y correo autorizado. Agrégala también a `src/features/auth/admin-access.test.ts`.
- Los bocetos usan GPT Image 2.6 Sunburst con saldo prepago de Cloudflare AI Gateway. El tope en dólares vive en la política del gateway `inkyra`, y todo lo demás (modelo, calidad, cantidad) en `src/features/sketches/sketch.config.ts`. El prompt está en `sketch.ai.server.ts`.
- Los estilos (línea, sombra, relleno, realismo) nacen en `price.ts` y se nombran en `labels.ts`. El cliente también puede elegir "No sé" (`unsure`); un trabajo publicado, no.
- Leer datos: `queryOptions` junto a su función de servidor, `ensureQueryData` en la ruta y `useSuspenseQuery` en la pantalla. Guardar: `useMutation`. Al guardar se refresca todo solo (`src/router.tsx`).
- El panel precarga sus pestañas al abrir y no pregunta por la sesión en cada pantalla (`adminNameQuery`). No pongas llamadas al servidor en un `beforeLoad` sin caché: frenan cada toque.
- Formularios: `useAppForm` y `Form` de `src/components/form`, con un esquema de `zod/mini` que también valida el servidor. Sin valores por defecto dentro del esquema.
- Todo aviso al tatuador sale por `notify`, que manda notificación y correo. El correo solo llega a direcciones verificadas en Cloudflare (Email Service, Destination addresses).
- D1 no admite `db.transaction()`. Usa `db.batch()`.

## Créditos

Ilustraciones de [game-icons.net](https://game-icons.net), CC BY 3.0.
