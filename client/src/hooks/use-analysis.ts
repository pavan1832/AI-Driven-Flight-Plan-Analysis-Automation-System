import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  AnalyzeDatasetInput,
  AnalyzeDatasetResponse,
  AnalysisRunDetailResponse,
} from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useAnalyzeDataset(datasetId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input?: AnalyzeDatasetInput): Promise<AnalyzeDatasetResponse> => {
      const url = buildUrl(api.analysis.run.path, { id: datasetId });
      const validated = api.analysis.run.input.parse(input);

      const res = await fetch(url, {
        method: api.analysis.run.method,
        headers: { "Content-Type": "application/json" },
        body: validated ? JSON.stringify(validated) : undefined,
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json().catch(() => ({}));
          const parsed = parseWithLogging(api.analysis.run.responses[400], errJson, "analysis.run.400");
          throw new Error(parsed.message);
        }
        if (res.status === 404) {
          const errJson = await res.json().catch(() => ({}));
          const parsed = parseWithLogging(api.analysis.run.responses[404], errJson, "analysis.run.404");
          throw new Error(parsed.message);
        }
        throw new Error("Failed to run analysis");
      }

      const json = await res.json();
      return parseWithLogging(api.analysis.run.responses[201], json, "analysis.run.201");
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.datasets.get.path, data.run.datasetId] });
      queryClient.invalidateQueries({ queryKey: [api.datasets.list.path] });
      queryClient.setQueryData([api.analysis.getRun.path, data.run.id], data);
    },
  });
}

export function useAnalysisRun(runId: number) {
  return useQuery({
    queryKey: [api.analysis.getRun.path, runId],
    queryFn: async (): Promise<AnalysisRunDetailResponse | null> => {
      const url = buildUrl(api.analysis.getRun.path, { runId });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch analysis run");
      const json = await res.json();
      return parseWithLogging(api.analysis.getRun.responses[200], json, "analysis.getRun.200");
    },
    enabled: Number.isFinite(runId),
  });
}
