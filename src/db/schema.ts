import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { DETAILS, ZONES } from "../features/requests/price";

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

// Solicitudes de clientes. De su id sale el código que ve el cliente (`formatCode`)

export const request = sqliteTable("request", {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  // 9 dígitos, sin el +51
  whatsapp: text().notNull(),
  idea: text().notNull(),
  zone: text({ enum: ZONES }).notNull(),
  coverUp: integer({ mode: "boolean" }).notNull(),
  // Un cover-up se cotiza viendo la foto: no lleva tamaño, detalle, color ni rango
  cm: integer(),
  detail: text({ enum: DETAILS }),
  color: integer({ mode: "boolean" }),
  // En soles enteros
  priceMin: integer(),
  priceMax: integer(),
  // La foto de referencia o, en un cover-up, la del tatuaje actual. Vive en el bucket privado
  photoKey: text(),
  createdAt,
});
