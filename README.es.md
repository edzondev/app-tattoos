<p align="center">
  <img src="public/favicon.svg" width="104" alt="Inkyra" />
</p>

<h1 align="center">Inkyra</h1>

<p align="center">
  <strong>De una idea para un tatuaje a una cita en el estudio.</strong><br>
  Un tatuador, una agenda y un enlace privado por solicitud.
</p>

<p align="center">
  <a href="https://inkyra.app/cotizar">Cotizar</a> ·
  <a href="#desarrollo-local">Desarrollo local</a> ·
  <a href="README.md">Read in English</a>
</p>

<p align="center">
  <img src="demo.png" width="1000" alt="Línea, sombra, relleno y realismo" /><br>
  <sub>La misma rosa en los cuatro estilos del cotizador. Línea, sombra, relleno y realismo.</sub>
</p>

«Quiero una rosa negra en el antebrazo, de unos 12 cm». Con eso puedes empezar. Elige un estilo, adjunta una referencia y mira el rango de precios cuando corresponda. El tatuador revisa la solicitud, fija el precio final y te propone horarios.

## De la idea a la cita

1. **Cuenta qué quieres tatuarte.** Elige zona, tamaño, estilo y color. Marca _No sé_ si prefieres que el tatuador te oriente. Para cubrir otro tatuaje o hacer una pieza de más de 25 cm, el artista necesita ver tu idea antes de cotizar.
2. **Añade un boceto si te ayuda.** Puedes generar uno con IA o enviar la solicitud sin él. El diseño final lo prepara el tatuador.
3. **Vuelve a tu enlace.** Revisa la cotización, elige un horario disponible y sigue las instrucciones para yapear el adelanto. El tatuador confirma la recepción y reserva la cita.

El tatuador gestiona solicitudes, horarios, precios y trabajos publicados desde su panel. La agenda separa las citas confirmadas de las solicitudes que esperan un adelanto.

## Desarrollo local

Usa Node.js 22.19 o posterior, pnpm 10.28.0 y una cuenta de desarrollo de Cloudflare. La app corre en un Worker con TanStack Start, D1, R2 e Images. La [configuración de Cloudflare](cloudflare.config.ts) define las conexiones a esos servicios.

```sh
git clone https://github.com/edzondev/inkyra.git
cd inkyra
pnpm install --frozen-lockfile
cp .env.example .env.local
```

Completa la configuración local. Ejecuta `pnpm vapid:generate` si necesitas claves para las notificaciones. Los bocetos consumen saldo prepago de Cloudflare AI Gateway. Puedes probar el flujo básico de solicitud sin generar ninguno.

```sh
pnpm db:migrate:local
pnpm dev
```

| Comando            | Para qué sirve                                             |
| ------------------ | ---------------------------------------------------------- |
| `pnpm check`       | Revisar formato, análisis estático, tipos y pruebas        |
| `pnpm build`       | Compilar el Worker con la CLI de Cloudflare (`cf`)         |
| `pnpm db:generate` | Generar una migración desde [el esquema](src/db/schema.ts) |

## Trabajar en el panel

- Mantén los cambios de estado en [transitions](src/features/requests/transitions.server.ts). [Los precios del código](src/features/requests/price.ts) son valores iniciales. Mandan los que guarda el tatuador. Un trabajo publicado requiere un estilo concreto.
- Usa `adminFn` en el panel y amplía las [pruebas de acceso](src/features/auth/admin-access.test.ts). Las pestañas precargan sus datos y reutilizan `adminNameQuery`. Evita llamadas sin caché al servidor en `beforeLoad`.
- Lee con `queryOptions`, `ensureQueryData` y `useSuspenseQuery`. Guarda con `useMutation`. Usa `useAppForm`, `Form` y validación compartida con `zod/mini` sin valores por defecto en el esquema. En D1 usa `db.batch()`.
- Envía los avisos con `notify`. Cloudflare Email Service requiere destinatarios verificados. La [configuración de bocetos](src/features/sketches/sketch.config.ts) define modelo, calidad y límites. La política del gateway controla el gasto.
- La [tarea diaria](src/features/daily/daily.server.ts) corre a las 8 de la mañana, hora de Lima. Envía el resumen, borra las fotos a los 90 días del cierre y elimina el resto de los datos cerrados a los dos años. Si cambias los plazos, actualiza el [aviso de privacidad](src/routes/privacidad.tsx).

## Publicación

Cada push a `master` compila y despliega en producción. Las demás ramas no publican. Si hay una migración, revísala y aplícala antes de integrar el cambio. **`pnpm db:migrate:remote` modifica la base real.** `pnpm deploy` permite publicar manualmente.

La portada mantiene `noindex` hasta que el tatuador complete los horarios, el Yape y los datos legales en [Ajustes](src/features/settings/settings.functions.ts).

## Créditos

Ilustraciones de [game-icons.net](https://game-icons.net), CC BY 3.0.
