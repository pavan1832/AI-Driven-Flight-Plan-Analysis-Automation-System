import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import { Upload, FileSpreadsheet, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUploadDatasetCsv } from "@/hooks/use-datasets";
import { api } from "@shared/routes";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const localSchema = z.object({
  name: z.string().min(1, "Dataset name is required"),
  file: z.instanceof(File).optional(),
  csvText: z.string().min(1, "CSV content is required"),
});

export default function UploadCsvDialog({
  trigger,
  onUploaded,
  defaultName,
}: {
  trigger: React.ReactNode;
  onUploaded?: (datasetId: number) => void;
  defaultName?: string;
}) {
  const { toast } = useToast();
  const upload = useUploadDatasetCsv();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName ?? "");
  const [csvText, setCsvText] = useState("");
  const [originalFilename, setOriginalFilename] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const canSubmit = useMemo(() => {
    return name.trim().length > 0 && csvText.trim().length > 0 && originalFilename.trim().length > 0;
  }, [name, csvText, originalFilename]);

  async function readFileAsText(file: File) {
    const text = await file.text();
    return text;
  }

  async function onPickFile(file?: File | null) {
    if (!file) return;
    setOriginalFilename(file.name);
    if (!name.trim()) {
      const base = file.name.replace(/\.[^.]+$/, "");
      setName(base);
    }
    try {
      const text = await readFileAsText(file);
      setCsvText(text);
    } catch (e) {
      toast({
        title: "Failed to read file",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    }
  }

  async function onSubmit() {
    const parsed = localSchema.safeParse({
      name,
      csvText,
      file: fileRef.current?.files?.[0],
    });

    if (!parsed.success) {
      toast({
        title: "Check your inputs",
        description: parsed.error.issues[0]?.message ?? "Invalid form",
        variant: "destructive",
      });
      return;
    }

    try {
      const validated = api.datasets.uploadCsv.input.parse({
        name: name.trim(),
        originalFilename: originalFilename.trim(),
        csvText: csvText,
      });

      const res = await upload.mutateAsync(validated);

      toast({
        title: "Dataset uploaded",
        description: `${res.rowCount} rows • ${res.columns.length} columns`,
      });

      setOpen(false);
      setName("");
      setCsvText("");
      setOriginalFilename("");
      if (fileRef.current) fileRef.current.value = "";

      onUploaded?.(res.dataset.id);
    } catch (e) {
      toast({
        title: "Upload failed",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild data-testid="uploadcsv-open">
        {trigger}
      </DialogTrigger>

      <DialogContent
        className="max-w-2xl border-card-border bg-card/80 text-card-foreground shadow-lift backdrop-blur-xl"
        data-testid="uploadcsv-dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Upload flight plan CSV</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Paste CSV or choose a file. We store the dataset and prepare it for analysis.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="dataset-name">Dataset name</Label>
            <Input
              id="dataset-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="uploadcsv-name"
              placeholder="e.g., JFK → LHR May Ops"
              className="h-11 rounded-xl border-2 border-input bg-background/40 focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="csv-file">CSV file</Label>
            <div className="flex gap-2">
              <Input
                id="csv-file"
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                data-testid="uploadcsv-file"
                onChange={(e) => onPickFile(e.target.files?.[0])}
                className="h-11 rounded-xl border-2 border-input bg-background/40 file:mr-4 file:rounded-lg file:border-0 file:bg-primary/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary hover:file:bg-primary/20"
              />
              <Button
                type="button"
                variant="secondary"
                className="h-11 rounded-xl"
                data-testid="uploadcsv-file-clear"
                onClick={() => {
                  if (fileRef.current) fileRef.current.value = "";
                  setOriginalFilename("");
                }}
              >
                Clear
              </Button>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <FileSpreadsheet className="h-4 w-4" />
              <span data-testid="uploadcsv-filename">
                {originalFilename ? originalFilename : "No file selected"}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="csv-text">CSV content</Label>
          <Textarea
            id="csv-text"
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            data-testid="uploadcsv-text"
            placeholder="Paste CSV here (headers required)…"
            className="min-h-[220px] rounded-xl border-2 border-input bg-background/40 font-mono text-xs leading-relaxed focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            className="rounded-xl"
            data-testid="uploadcsv-cancel"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="secondary"
              className="rounded-xl"
              data-testid="uploadcsv-sample"
              onClick={() => {
                const sample =
                  "flight_id,origin,destination,departure_time,arrival_time,altitude,airspeed\n" +
                  "FP-1021,JFK,LHR,2026-02-13T10:00:00Z,2026-02-13T16:40:00Z,35000,470\n" +
                  "FP-1022,JFK,LHR,2026-02-14T10:00:00Z,2026-02-14T16:55:00Z,34000,455\n" +
                  "FP-1023,JFK,LHR,2026-02-15T10:00:00Z,2026-02-15T16:25:00Z,36000,480\n";
                setCsvText(sample);
                if (!name.trim()) setName("Sample Flight Plans");
                if (!originalFilename.trim()) setOriginalFilename("sample.csv");
              }}
            >
              <Upload className="mr-2 h-4 w-4" />
              Insert sample
            </Button>

            <Button
              type="button"
              disabled={!canSubmit || upload.isPending}
              onClick={onSubmit}
              data-testid="uploadcsv-submit"
              className="btn-sheen h-11 rounded-xl bg-gradient-to-r from-primary to-primary/75 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:transform-none"
            >
              {upload.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading…
                </>
              ) : (
                "Create dataset"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
