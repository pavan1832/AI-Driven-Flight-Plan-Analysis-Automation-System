import { sql } from "drizzle-orm";
import {
  pgTable,
  varchar,
  text,
  serial,
  integer,
  timestamp,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// =====================================================
// USERS (kept minimal; not implementing auth in MVP)
// =====================================================
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// =====================================================
// CHAT MODELS (from integrations)
// =====================================================
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

// =====================================================
// FLIGHT PLAN ANALYSIS (per report requirements)
// =====================================================
export const datasets = pgTable("datasets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  originalFilename: text("original_filename").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const datasetColumns = pgTable("dataset_columns", {
  id: serial("id").primaryKey(),
  datasetId: integer("dataset_id")
    .notNull()
    .references(() => datasets.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
});

export const flightPlanRows = pgTable("flight_plan_rows", {
  id: serial("id").primaryKey(),
  datasetId: integer("dataset_id")
    .notNull()
    .references(() => datasets.id, { onDelete: "cascade" }),
  rowIndex: integer("row_index").notNull(),
  raw: text("raw_json").notNull(),
});

export const analysisRuns = pgTable("analysis_runs", {
  id: serial("id").primaryKey(),
  datasetId: integer("dataset_id")
    .notNull()
    .references(() => datasets.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  status: text("status").notNull().default("complete"),
});

export const analysisMetrics = pgTable("analysis_metrics", {
  id: serial("id").primaryKey(),
  runId: integer("run_id")
    .notNull()
    .references(() => analysisRuns.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  label: text("label").notNull(),
  value: real("value"),
  unit: text("unit"),
});

export const analysisAnomalies = pgTable("analysis_anomalies", {
  id: serial("id").primaryKey(),
  runId: integer("run_id")
    .notNull()
    .references(() => analysisRuns.id, { onDelete: "cascade" }),
  severity: text("severity").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  rowIndex: integer("row_index"),
  field: text("field"),
  valueText: text("value_text"),
});

export const analysisAiSummaries = pgTable("analysis_ai_summaries", {
  id: serial("id").primaryKey(),
  runId: integer("run_id")
    .notNull()
    .references(() => analysisRuns.id, { onDelete: "cascade" }),
  executiveSummary: text("executive_summary").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDatasetSchema = createInsertSchema(datasets).omit({
  id: true,
  createdAt: true,
});
export const insertAnalysisRunSchema = createInsertSchema(analysisRuns).omit({
  id: true,
  createdAt: true,
});

export type Dataset = typeof datasets.$inferSelect;
export type DatasetResponse = Dataset;
export type CreateDatasetRequest = z.infer<typeof insertDatasetSchema>;

export type FlightPlanRow = typeof flightPlanRows.$inferSelect;
export type FlightPlanRowResponse = FlightPlanRow;

export type AnalysisRun = typeof analysisRuns.$inferSelect;
export type AnalysisRunResponse = AnalysisRun;
export type CreateAnalysisRunRequest = z.infer<typeof insertAnalysisRunSchema>;

export type AnalysisMetric = typeof analysisMetrics.$inferSelect;
export type AnalysisMetricResponse = AnalysisMetric;

export type AnalysisAnomaly = typeof analysisAnomalies.$inferSelect;
export type AnalysisAnomalyResponse = AnalysisAnomaly;

export type AnalysisAiSummary = typeof analysisAiSummaries.$inferSelect;
export type AnalysisAiSummaryResponse = AnalysisAiSummary;

export type UpdateAnalysisRunRequest = Partial<
  z.infer<typeof insertAnalysisRunSchema>
>;

export type UploadCsvResponse = {
  dataset: DatasetResponse;
  rowCount: number;
  columns: string[];
};

export type DatasetDetailResponse = {
  dataset: DatasetResponse;
  rowCount: number;
  columns: string[];
};

export type AnalyzeDatasetResponse = {
  run: AnalysisRunResponse;
  metrics: AnalysisMetricResponse[];
  anomalies: AnalysisAnomalyResponse[];
  aiSummary?: AnalysisAiSummaryResponse;
};
