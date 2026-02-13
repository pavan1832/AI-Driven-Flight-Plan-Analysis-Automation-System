import { z } from "zod";
import {
  insertDatasetSchema,
  datasets,
  analysisRuns,
  analysisMetrics,
  analysisAnomalies,
  analysisAiSummaries,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
} as const;

export const api = {
  datasets: {
    list: {
      method: "GET" as const,
      path: "/api/datasets" as const,
      responses: {
        200: z.array(z.custom<typeof datasets.$inferSelect>()),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/datasets/:id" as const,
      responses: {
        200: z.object({
          dataset: z.custom<typeof datasets.$inferSelect>(),
          rowCount: z.number(),
          columns: z.array(z.string()),
        }),
        404: errorSchemas.notFound,
      },
    },
    uploadCsv: {
      method: "POST" as const,
      path: "/api/datasets/upload-csv" as const,
      input: z.object({
        name: z.string().min(1),
        originalFilename: z.string().min(1),
        csvText: z.string().min(1),
      }),
      responses: {
        201: z.object({
          dataset: z.custom<typeof datasets.$inferSelect>(),
          rowCount: z.number(),
          columns: z.array(z.string()),
        }),
        400: errorSchemas.validation,
      },
    },
  },
  analysis: {
    run: {
      method: "POST" as const,
      path: "/api/datasets/:id/analyze" as const,
      input: z
        .object({
          includeAiSummary: z.boolean().optional(),
        })
        .optional(),
      responses: {
        201: z.object({
          run: z.custom<typeof analysisRuns.$inferSelect>(),
          metrics: z.array(z.custom<typeof analysisMetrics.$inferSelect>()),
          anomalies: z.array(z.custom<typeof analysisAnomalies.$inferSelect>()),
          aiSummary: z.custom<typeof analysisAiSummaries.$inferSelect>().optional(),
        }),
        404: errorSchemas.notFound,
        400: errorSchemas.validation,
      },
    },
    getRun: {
      method: "GET" as const,
      path: "/api/analysis/:runId" as const,
      responses: {
        200: z.object({
          run: z.custom<typeof analysisRuns.$inferSelect>(),
          metrics: z.array(z.custom<typeof analysisMetrics.$inferSelect>()),
          anomalies: z.array(z.custom<typeof analysisAnomalies.$inferSelect>()),
          aiSummary: z.custom<typeof analysisAiSummaries.$inferSelect>().optional(),
        }),
        404: errorSchemas.notFound,
      },
    },
  },
} as const;

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
  let url = path;
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url = url.replace(`:${key}`, String(value));
    }
  }
  return url;
}

export type DatasetListResponse = z.infer<typeof api.datasets.list.responses[200]>;
export type DatasetDetailResponse = z.infer<typeof api.datasets.get.responses[200]>;
export type UploadCsvInput = z.infer<typeof api.datasets.uploadCsv.input>;
export type UploadCsvResponse = z.infer<typeof api.datasets.uploadCsv.responses[201]>;

export type AnalyzeDatasetInput = z.infer<typeof api.analysis.run.input>;
export type AnalyzeDatasetResponse = z.infer<typeof api.analysis.run.responses[201]>;
export type AnalysisRunDetailResponse = z.infer<
  typeof api.analysis.getRun.responses[200]
>;
