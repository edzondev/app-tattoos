import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { ITEMS, KINDS } from "../features/complaints/complaint.schema";
import { DETAILS, STYLES, ZONES } from "../features/requests/price";
import { STATUSES } from "../features/requests/status";
import type { Settings } from "../features/settings/settings.schema";

const createdAt = integer({ mode: "timestamp" })
  .notNull()
  .$defaultFn(() => new Date());
const updatedAt = integer({ mode: "timestamp" })
  .notNull()
  .$defaultFn(() => new Date())
  .$onUpdateFn(() => new Date());

// Tablas de Better Auth

export const user = sqliteTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: integer({ mode: "boolean" }).notNull().default(false),
  image: text(),
  createdAt,
  updatedAt,
});

const userId = text()
  .notNull()
  .references(() => user.id, { onDelete: "cascade" });

export const session = sqliteTable(
  "session",
  {
    id: text().primaryKey(),
    token: text().notNull().unique(),
    expiresAt: integer({ mode: "timestamp" }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    userId,
    createdAt,
    updatedAt,
  },
  (table) => [index("session_user_idx").on(table.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId,
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: integer({ mode: "timestamp" }),
    refreshTokenExpiresAt: integer({ mode: "timestamp" }),
    scope: text(),
    password: text(),
    createdAt,
    updatedAt,
  },
  (table) => [index("account_user_idx").on(table.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: integer({ mode: "timestamp" }).notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// Un registro por celular o navegador que acepta avisos

export const pushSubscription = sqliteTable("push_subscription", {
  endpoint: text().primaryKey(),
  p256dh: text().notNull(),
  auth: text().notNull(),
  userId,
  createdAt,
});

// Trabajos terminados que se ven en la portada

export const work = sqliteTable("work", {
  id: integer().primaryKey({ autoIncrement: true }),
  photoKey: text().notNull(),
  zone: text({ enum: ZONES }).notNull(),
  cm: integer().notNull(),
  detail: text({ enum: DETAILS }).notNull(),
  // Lo que se cobró, en soles. Vacío si el tatuador prefiere no mostrarlo
  price: integer(),
  createdAt,
});

// Solicitudes de clientes. De su id sale el código que ve el cliente (`formatCode`)

export const request = sqliteTable("request", {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  // 9 dígitos, sin el +51
  whatsapp: text().notNull(),
  idea: text().notNull(),
  zone: text({ enum: ZONES }).notNull(),
  coverUp: integer({ mode: "boolean" }).notNull(),
  // Un cover-up se cotiza viendo la foto: no lleva tamaño, estilo, color ni rango
  cm: integer(),
  detail: text({ enum: STYLES }),
  color: integer({ mode: "boolean" }),
  // En soles enteros
  priceMin: integer(),
  priceMax: integer(),
  // La foto de referencia o, en un cover-up, la del tatuaje actual. Vive en el bucket privado
  photoKey: text(),
  // El trabajo de la portada en el que se inspira
  workId: integer().references(() => work.id, { onDelete: "set null" }),
  status: text({ enum: STATUSES }).notNull().default("new"),
  // El 0 solo existe por las filas anteriores a la columna: quien inserta pone la fecha
  statusAt: integer({ mode: "timestamp" })
    .notNull()
    .default(sql`0`),
  // La cotización del tatuador
  price: integer(),
  deposit: integer(),
  offeredDates: text({ mode: "json" }).$type<Array<number>>(),
  expiresAt: integer({ mode: "timestamp" }),
  // El cliente dijo que yapeó y no llegó
  depositMissing: integer({ mode: "boolean" }).notNull().default(false),
  createdAt,
});

// Bocetos hechos con IA. La fila se crea antes de dibujar: así cada intento cuenta para los topes
export const sketch = sqliteTable(
  "sketch",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    // Vacío hasta que la persona envía su solicitud con este boceto
    requestId: integer().references(() => request.id, { onDelete: "cascade" }),
    // Vacío mientras se dibuja o si falló
    photoKey: text(),
    createdAt,
  },
  (table) => [index("sketch_request_idx").on(table.requestId)],
);

// Horas ocupadas. La hora es la clave: dos personas no pueden tener la misma.
// Con `requestId` es una cita de la web, con `label` una cita anotada a mano y sin nada, una hora bloqueada

export const booking = sqliteTable("booking", {
  startsAt: integer({ mode: "timestamp" }).primaryKey(),
  requestId: integer()
    .unique()
    .references(() => request.id, { onDelete: "cascade" }),
  label: text(),
});

// Libro de Reclamaciones. De su id sale el número correlativo (`formatNumber`)

export const complaint = sqliteTable("complaint", {
  id: integer().primaryKey({ autoIncrement: true }),
  kind: text({ enum: KINDS }).notNull(),
  name: text().notNull(),
  document: text().notNull(),
  address: text().notNull(),
  phone: text().notNull(),
  email: text().notNull(),
  guardian: text().notNull(),
  item: text({ enum: ITEMS }).notNull(),
  amount: real(),
  description: text().notNull(),
  detail: text().notNull(),
  demand: text().notNull(),
  response: text(),
  answeredAt: integer({ mode: "timestamp" }),
  createdAt,
});

// Ajustes del tatuador: una sola fila, validada con Zod al leer y al guardar

export const settings = sqliteTable("settings", {
  id: integer().primaryKey(),
  data: text({ mode: "json" }).$type<Settings>().notNull(),
});
