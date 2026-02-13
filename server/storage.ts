import { db } from "./db";
import {
  datasets,
  datasetColumns,
  flightPlanRows,
  analysisRuns,
  analysisMetrics,
  analysisAnomalies,
  analysisAiSummaries,
  type CreateDatasetRequest,
  type DatasetResponse,
  type UploadCsvResponse,
  type DatasetDetailResponse,
  type AnalyzeDatasetResponse,
  type AnalysisRunDetailResponse,
} from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  // Datasets
  listDatasets(): Promise<DatasetResponse[]>;
  getDatasetDetail(datasetId: number): Promise<DatasetDetailResponse | undefined>;
  createDatasetFromCsv(input: {
    name: string;
    originalFilename: string;
    columns: string[];
    rows: Record<string, unknown>[];
  }): Promise<UploadCsvResponse>;

  // Analysis
  analyzeDataset(datasetId: number, opts?: { includeAiSummary?: boolean }): Promise<AnalyzeDatasetResponse>;
  getAnalysisRun(runId: number): Promise<AnalysisRunDetailResponse | undefined>;
}

function parseCsv(csvText: string): { columns: string[]; rows: Record<string, unknown>[] } {
  const text = csvText.replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { columns: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };

  const columns = parseLine(lines[0]).map((c, idx) => (c.length ? c : `column_${idx + 1}`));
  const rows: Record<string, unknown>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    const row: Record<string, unknown> = {};
    for (let j = 0; j < columns.length; j++) {
      const raw = values[j] ?? "";
      const num = raw === "" ? NaN : Number(raw);
      row[columns[j]] = Number.isFinite(num) ? num : raw;
    }
    rows.push(row);
  }

  return { columns, rows };
}

function computeNumericStats(values: number[]) {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length === 0) {
    return {
      count: 0,
      mean: null as number | null,
      min: null as number | null,
      max: null as number | null,
      stdev: null as number | null,
    };
  }
  const count = clean.length;
  const mean = clean.reduce((a, b) => a + b, 0) / count;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const variance = clean.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / count;
  const stdev = Math.sqrt(variance);
  return { count, mean, min, max, stdev };
}

export class DatabaseStorage implements IStorage {
  async listDatasets(): Promise<DatasetResponse[]> {
    return await db.select().from(datasets).orderBy(datasets.createdAt);
  }

  async getDatasetDetail(datasetId: number): Promise<DatasetDetailResponse | undefined> {
    const [ds] = await db.select().from(datasets).where(eq(datasets.id, datasetId));
    if (!ds) return undefined;

    const cols = await db
      .select()
      .from(datasetColumns)
      .where(eq(datasetColumns.datasetId, datasetId));

    const rows = await db
      .select({ id: flightPlanRows.id })
      .from(flightPlanRows)
      .where(eq(flightPlanRows.datasetId, datasetId));

    return {
      dataset: ds,
      rowCount: rows.length,
      columns: cols.map((c) => c.name),
    };
  }

  async createDatasetFromCsv(input: {
    name: string;
    originalFilename: string;
    columns: string[];
    rows: Record<string, unknown>[];
  }): Promise<UploadCsvResponse> {
    const [ds] = await db
      .insert(datasets)
      .values({
        name: input.name,
        originalFilename: input.originalFilename,
      } satisfies CreateDatasetRequest)
      .returning();

    if (input.columns.length) {
      await db.insert(datasetColumns).values(
        input.columns.map((name) => ({
          datasetId: ds.id,
          name,
        })),
      );
    }

    if (input.rows.length) {
      await db.insert(flightPlanRows).values(
        input.rows.map((r, idx) => ({
          datasetId: ds.id,
          rowIndex: idx,
          raw: JSON.stringify(r),
        })),
      );
    }

    return {
      dataset: ds,
      rowCount: input.rows.length,
      columns: input.columns,
    };
  }

  async analyzeDataset(datasetId: number, opts?: { includeAiSummary?: boolean }): Promise<AnalyzeDatasetResponse> {
    const detail = await this.getDatasetDetail(datasetId);
    if (!detail) {
      throw Object.assign(new Error("DATASET_NOT_FOUND"), { code: "DATASET_NOT_FOUND" });
    }

    const [run] = await db
      .insert(analysisRuns)
      .values({ datasetId, status: "complete" })
      .returning();

    const rows = await db
      .select()
      .from(flightPlanRows)
      .where(eq(flightPlanRows.datasetId, datasetId));

    const parsedRows: Record<string, unknown>[] = rows.map((r) => {
      try {
        return JSON.parse(r.raw) as Record<string, unknown>;
      } catch {
        return {};
      }
    });

    const columns = detail.columns;
    const numericColumns = columns.filter((c) => parsedRows.some((r) => typeof r[c] === "number"));

    const metricsToInsert: { key: string; label: string; value: number | null; unit?: string | null }[] = [];

    metricsToInsert.push({ key: "row_count", label: "Row count", value: parsedRows.length, unit: "rows" });
    metricsToInsert.push({ key: "column_count", label: "Column count", value: columns.length, unit: "cols" });

    for (const col of numericColumns.slice(0, 10)) {
      const values = parsedRows.map((r) => (typeof r[col] === "number" ? (r[col] as number) : NaN));
      const stats = computeNumericStats(values);
      if (stats.count > 0 && stats.mean !== null) {
        metricsToInsert.push({ key: `mean:${col}`, label: `Mean (${col})`, value: stats.mean });
        metricsToInsert.push({ key: `min:${col}`, label: `Min (${col})`, value: stats.min });
        metricsToInsert.push({ key: `max:${col}`, label: `Max (${col})`, value: stats.max });
        metricsToInsert.push({ key: `stdev:${col}`, label: `Std dev (${col})`, value: stats.stdev });
      }
    }

    const insertedMetrics = metricsToInsert.length
      ? await db
          .insert(analysisMetrics)
          .values(
            metricsToInsert.map((m) => ({
              runId: run.id,
              key: m.key,
              label: m.label,
              value: m.value === null ? null : m.value,
              unit: m.unit ?? null,
            })),
          )
          .returning()
      : [];

    const anomaliesToInsert: {
      severity: string;
      title: string;
      description: string;
      rowIndex?: number | null;
      field?: string | null;
      valueText?: string | null;
    }[] = [];

    // Basic anomaly detection: missing/blank values and numeric outliers (>3 stdev)
    for (const col of columns.slice(0, 30)) {
      let missing = 0;
      for (let i = 0; i < parsedRows.length; i++) {
        const v = parsedRows[i]?.[col];
        if (v === null || v === undefined || (typeof v === "string" && v.trim() === "")) missing++;
      }
      if (parsedRows.length > 0) {
        const ratio = missing / parsedRows.length;
        if (ratio >= 0.2) {
          anomaliesToInsert.push({
            severity: ratio >= 0.5 ? "high" : "medium",
            title: `High missingness in ${col}`,
            description: `${Math.round(ratio * 100)}% of rows have blank/missing values in '${col}'.`,
            field: col,
            valueText: `${missing}/${parsedRows.length}`,
          });
        }
      }
    }

    for (const col of numericColumns.slice(0, 10)) {
      const values = parsedRows.map((r) => (typeof r[col] === "number" ? (r[col] as number) : NaN));
      const stats = computeNumericStats(values);
      if (stats.count >= 10 && stats.mean !== null && stats.stdev !== null && stats.stdev > 0) {
        for (let i = 0; i < parsedRows.length; i++) {
          const v = parsedRows[i]?.[col];
          if (typeof v !== "number") continue;
          const z = Math.abs((v - stats.mean) / stats.stdev);
          if (z >= 3) {
            anomaliesToInsert.push({
              severity: z >= 4 ? "high" : "medium",
              title: `Numeric outlier in ${col}`,
              description: `Row ${i} has value ${v} which is ${z.toFixed(1)}σ from the mean.`,
              rowIndex: i,
              field: col,
              valueText: String(v),
            });
          }
          if (anomaliesToInsert.length >= 50) break;
        }
      }
      if (anomaliesToInsert.length >= 50) break;
    }

    const insertedAnomalies = anomaliesToInsert.length
      ? await db
          .insert(analysisAnomalies)
          .values(
            anomaliesToInsert.map((a) => ({
              runId: run.id,
              severity: a.severity,
              title: a.title,
              description: a.description,
              rowIndex: a.rowIndex ?? null,
              field: a.field ?? null,
              valueText: a.valueText ?? null,
            })),
          )
          .returning()
      : [];

    let aiSummary: AnalyzeDatasetResponse["aiSummary"] | undefined = undefined;

    if (opts?.includeAiSummary) {
      // Keep AI summary generation in routes.ts to avoid circular deps; placeholder here
      // This will be set by routes.ts after calling LLM.
    }

    return {
      run,
      metrics: insertedMetrics,
      anomalies: insertedAnomalies,
      aiSummary,
    };
  }

  async getAnalysisRun(runId: number): Promise<AnalysisRunDetailResponse | undefined> {
    const [run] = await db.select().from(analysisRuns).where(eq(analysisRuns.id, runId));
    if (!run) return undefined;

    const metrics = await db.select().from(analysisMetrics).where(eq(analysisMetrics.runId, runId));
    const anomalies = await db
      .select()
      .from(analysisAnomalies)
      .where(eq(analysisAnomalies.runId, runId));

    const [ai] = await db
      .select()
      .from(analysisAiSummaries)
      .where(eq(analysisAiSummaries.runId, runId));

    return { run, metrics, anomalies, aiSummary: ai ?? undefined };
  }
}

export const storage = new DatabaseStorage();

export function parseCsvForUpload(csvText: string) {
  return parseCsv(csvText);
}
