<p align="center">
  <img src="public/favicon.svg" width="104" alt="Inkyra" />
</p>

<h1 align="center">Inkyra</h1>

<p align="center">
  <strong>Turn a tattoo idea into a booked appointment.</strong><br>
  One artist, one calendar and a private link for each request.
</p>

<p align="center">
  <a href="https://inkyra.app/cotizar">Get a quote</a> ·
  <a href="#local-development">Local development</a> ·
  <a href="README.es.md">Leer en español</a>
</p>

<p align="center">
  <img src="demo.png" width="1000" alt="Linework, shading, solid fill and realism" /><br>
  <sub>One rose, four styles from the quote form. Linework, shading, solid fill and realism.</sub>
</p>

“A black rose on my forearm, about 12 cm.” That is enough to start. Pick a style, attach a reference and see a price range when the artist’s settings allow one. The artist reviews the request, sets the final price and offers appointment times.

## From the first sketch to the chair

1. **Share the idea.** Choose placement, size, style and color. Pick _No sé_ if you want the artist to suggest a style. Cover-ups and pieces over 25 cm need a personal estimate.
2. **Add a sketch if it helps.** You can generate a draft with AI or send the request without one. The artist prepares the final design.
3. **Return to your link.** Check the quote, choose an available time and follow the Yape deposit instructions. The artist confirms receipt to book the appointment.

The artist manages requests, availability, prices and published work from one dashboard. A calendar keeps confirmed appointments separate from requests still waiting for a deposit.

## Local development

Use Node.js 22.19 or later, pnpm 10.28.0 and a Cloudflare development account. The app runs on one Worker with TanStack Start, D1, R2 and Images. The [Cloudflare configuration](cloudflare.config.ts) defines the bindings.

```sh
git clone https://github.com/edzondev/inkyra.git
cd inkyra
pnpm install --frozen-lockfile
cp .env.example .env.local
```

Fill in the local settings. Run `pnpm vapid:generate` if you need push notification keys. AI sketches use a prepaid Cloudflare AI Gateway balance. You can test the basic request flow without generating a sketch.

```sh
pnpm db:migrate:local
pnpm dev
```

| Command            | Purpose                                                  |
| ------------------ | -------------------------------------------------------- |
| `pnpm check`       | Lint, formatting, types and tests                        |
| `pnpm build`       | Build the Worker using the Cloudflare CLI (`cf`)         |
| `pnpm db:generate` | Generate a migration from [the schema](src/db/schema.ts) |

## Working on the studio

- Keep status changes in [transitions](src/features/requests/transitions.server.ts). [Pricing](src/features/requests/price.ts) supplies defaults. The artist’s saved settings take precedence. A published tattoo requires a specific style.
- Use `adminFn` for dashboard operations and extend the [access tests](src/features/auth/admin-access.test.ts). Tabs preload their data and reuse `adminNameQuery`. Avoid uncached server calls in `beforeLoad`.
- Read with `queryOptions`, `ensureQueryData` and `useSuspenseQuery`. Write with `useMutation`. Use `useAppForm`, `Form` and shared `zod/mini` validation without schema defaults. Use `db.batch()` for D1.
- Send artist alerts through `notify`. Email recipients need verification in Cloudflare Email Service. [Sketch settings](src/features/sketches/sketch.config.ts) control model, quality and limits. The gateway policy controls spending.
- The [daily job](src/features/daily/daily.server.ts) runs at 08:00 Lima time. It sends a summary, deletes photos 90 days after closure and removes remaining closed records after two years. Update the [privacy notice](src/routes/privacidad.tsx) if retention changes.

## Publishing

Every push to `master` triggers a production build and deployment. Other branches do not publish. If a release needs a migration, review and apply it before merging. **`pnpm db:migrate:remote` changes the live database.** `pnpm deploy` publishes a build manually.

The home page keeps `noindex` until the artist sets opening hours, Yape details and legal information. See [settings](src/features/settings/settings.functions.ts).

## Credits

Illustrations from [game-icons.net](https://game-icons.net), CC BY 3.0.
