import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import OpenAI from "openai";
import { api, errorSchemas } from "@shared/routes";
import { storage, parseCsvForUpload } from "./storage";
import { db } from "./db";
import { analysisAiSummaries } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

function validationErrorFromZod(err: z.ZodError) {
  return {
    message: err.errors[0]?.message ?? "Invalid input",
    field: err.errors[0]?.path?.join(".") || undefined,
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get(api.datasets.list.path, async (_req, res) => {
    const items = await storage.listDatasets();
    res.json(items);
  });

  app.get(api.datasets.get.path, async (req, res) => {
    const id = Number(req.params.id);
    const detail = await storage.getDatasetDetail(id);
    if (!detail) {
      return res.status(404).json({ message: "Dataset not found" });
    }
    res.json(detail);
  });

  app.post(api.datasets.uploadCsv.path, async (req, res) => {
    try {
      const input = api.datasets.uploadCsv.input.parse(req.body);
      const parsed = parseCsvForUpload(input.csvText);

      if (parsed.columns.length === 0) {
        return res.status(400).json({ message: "CSV appears empty", field: "csvText" });
      }

      const created = await storage.createDatasetFromCsv({
        name: input.name,
        originalFilename: input.originalFilename,
        columns: parsed.columns,
        rows: parsed.rows,
      });

      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(validationErrorFromZod(err));
      }
      throw err;
    }
  });

  app.post(api.analysis.run.path, async (req, res) => {
    const datasetId = Number(req.params.id);
    try {
      const input = api.analysis.run.input?.parse(req.body ?? undefined);
      const includeAiSummary = Boolean(input?.includeAiSummary);

      const result = await storage.analyzeDataset(datasetId, { includeAiSummary });

      if (includeAiSummary) {
        // Build a compact prompt from computed metrics/anomalies
        const metricsText = result.metrics
          .slice(0, 30)
          .map((m) => `- ${m.label}: ${m.value ?? "n/a"}${m.unit ? ` ${m.unit}` : ""}`)
          .join("\n");

        const anomaliesText = result.anomalies
          .slice(0, 30)
          .map((a) => `- [${a.severity}] ${a.title}: ${a.description}`)
          .join("\n");

        const prompt = `You are an aviation operations analyst. Convert the following computed outputs into an executive summary for flight operations teams.\n\nRequirements:\n- Be concise, operational, and actionable.\n- Mention key metrics and the most important anomalies.\n- Use short sections: Overview, Key Findings, Operational Risks, Recommendations.\n- Do not invent data that is not present.\n\nMETRICS:\n${metricsText || "(none)"}\n\nANOMALIES:\n${anomaliesText || "(none)"}`;

        const completion = await openai.chat.completions.create({
          model: "gpt-5.2",
          messages: [
            { role: "system", content: "You write operational executive summaries." },
            { role: "user", content: prompt },
          ],
          max_completion_tokens: 900,
        });

        const summaryText = completion.choices[0]?.message?.content?.trim() || "";

        if (summaryText) {
          const [saved] = await db
            .insert(analysisAiSummaries)
            .values({ runId: result.run.id, executiveSummary: summaryText })
            .returning();

          result.aiSummary = saved;
        }
      }

      res.status(201).json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(validationErrorFromZod(err));
      }
      if (err instanceof Error && (err as any).code === "DATASET_NOT_FOUND") {
        return res.status(404).json({ message: "Dataset not found" });
      }
      throw err;
    }
  });

  app.get(api.analysis.getRun.path, async (req, res) => {
    const runId = Number(req.params.runId);
    const detail = await storage.getAnalysisRun(runId);
    if (!detail) {
      return res.status(404).json({ message: "Analysis run not found" });
    }
    res.json(detail);
  });

  await seedIfEmpty();

  return httpServer;
}

async function seedIfEmpty() {
  const existing = await storage.listDatasets();
  if (existing.length > 0) return;

  const csvText = [
    "flight_no,route,planned_fuel_kg,planned_altitude_ft,etd,eta",
    "REX101,SYD-MEL,4200,33000,2026-02-13T08:15:00Z,2026-02-13T09:45:00Z",
    "REX205,MEL-ADL,3900,35000,2026-02-13T10:05:00Z,2026-02-13T11:25:00Z",
    "REX317,ADL-BNE,5100,34000,2026-02-13T12:10:00Z,2026-02-13T14:35:00Z",
    "REX404,BNE-SYD,4600,32000,2026-02-13T15:20:00Z,2026-02-13T16:50:00Z",
    "REX512,SYD-CBR,,33000,2026-02-13T17:40:00Z,2026-02-13T18:25:00Z",
  ].join("\n");

  const parsed = parseCsvForUpload(csvText);
  await storage.createDatasetFromCsv({
    name: "Sample Flight Plan Dataset",
    originalFilename: "sample_flight_plans.csv",
    columns: parsed.columns,
    rows: parsed.rows,
  });
}
