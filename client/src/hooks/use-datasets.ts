import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  DatasetDetailResponse,
  DatasetListResponse,
  UploadCsvInput,
  UploadCsvResponse,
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

export function useDatasets() {
  return useQuery({
    queryKey: [api.datasets.list.path],
    queryFn: async (): Promise<DatasetListResponse> => {
      const res = await fetch(api.datasets.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch datasets");
      const json = await res.json();
      return parseWithLogging(api.datasets.list.responses[200], json, "datasets.list");
    },
  });
}

export function useDataset(id: number) {
  return useQuery({
    queryKey: [api.datasets.get.path, id],
    queryFn: async (): Promise<DatasetDetailResponse | null> => {
      const url = buildUrl(api.datasets.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch dataset");
      const json = await res.json();
      return parseWithLogging(api.datasets.get.responses[200], json, "datasets.get");
    },
    enabled: Number.isFinite(id),
  });
}

export function useUploadDatasetCsv() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UploadCsvInput): Promise<UploadCsvResponse> => {
      const validated = api.datasets.uploadCsv.input.parse(input);
      const res = await fetch(api.datasets.uploadCsv.path, {
        method: api.datasets.uploadCsv.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json().catch(() => ({}));
          const parsed = parseWithLogging(api.datasets.uploadCsv.responses[400], errJson, "datasets.uploadCsv.400");
          throw new Error(parsed.message);
        }
        throw new Error("Failed to upload CSV");
      }

      const json = await res.json();
      return parseWithLogging(api.datasets.uploadCsv.responses[201], json, "datasets.uploadCsv.201");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.datasets.list.path] });
    },
  });
}
