import { createInsertSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";
import { date, index, integer, pgTable, serial, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const campaignVisits = pgTable(
  "campaign_visits",
  {
    id: serial("id").primaryKey(),
    source: varchar("source", { length: 100 }).notNull(),
    medium: varchar("medium", { length: 100 }).notNull(),
    campaign: varchar("campaign", { length: 150 }).notNull(),
    content: varchar("content", { length: 150 }).notNull().default(""),
    landingPath: varchar("landing_path", { length: 300 }).notNull(),
    visitDate: date("visit_date", { mode: "string" }).notNull().default(sql`CURRENT_DATE`),
    visitCount: integer("visit_count").notNull().default(1),
  },
  (table) => [
    uniqueIndex("campaign_visits_daily_unique").on(
      table.source,
      table.medium,
      table.campaign,
      table.content,
      table.landingPath,
      table.visitDate,
    ),
    index("campaign_visits_date_idx").on(table.visitDate),
  ],
);

export const insertCampaignVisitSchema = createInsertSchema(campaignVisits).omit({
  id: true,
  visitDate: true,
  visitCount: true,
});

export type InsertCampaignVisit = z.infer<typeof insertCampaignVisitSchema>;
export type CampaignVisit = typeof campaignVisits.$inferSelect;
