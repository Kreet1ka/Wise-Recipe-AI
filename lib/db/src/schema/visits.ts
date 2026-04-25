import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const landingVisitsTable = pgTable("landing_visits", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: text("session_id").notNull(),
  userId: text("user_id"),
  referrer: text("referrer"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type LandingVisitRow = typeof landingVisitsTable.$inferSelect;
