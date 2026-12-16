import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, Check, FileText, Loader2, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { processMaterial } from "@/lib/server-fns";

export default function MaterialUploader({ subject, selectedId, onSelect }) {
  const process = useServerFn(processMaterial);
  const inputRef = useRef(null);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");

  const materialsQ = useQuery({
    queryKey: ["materials"],
    queryFn: async () => {
      const page = await base44.entities.UploadedMaterial.list({ sort: "-created_date", limit: 20 });
      return page.items || [];
    },
  });

  const materials = materialsQ.data || [];

  async function handleFile(file) {
    if (!file) return;
    setError("");
    setStage("uploading");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setStage("extracting");
      const res = await process({
        data: { file_uri, file_name: file.name, file_type: file.type || "", subject: subject || "" },
      });
      onSelect(res.material.id);
    } catch (e) {
      setError(e?.message || "That file could not be processed.");
    } finally {
      await materialsQ.refetch();
      setStage("");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={!!stage}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[12.5px] font-medium transition-colors hover:border-[#8B5CF6]/40 disabled:opacity-50"
        >
          {stage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {stage === "uploading" ? "Uploading" : stage === "extracting" ? "Reading the file" : "Upload notes or a PDF"}
        </button>
        <span className="text-[11px] text-muted-foreground">PDF, PNG, JPG, TXT or MD · stored privately</span>
      </div>

      {error && (
        <p className="mt-2.5 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}

      {materialsQ.isLoading ? (
        <div className="mt-3 h-12 skeleton rounded-xl bg-secondary" />
      ) : materials.length > 0 ? (
        <div className="mt-3 space-y-1.5">
          {materials.map((m) => {
            const ready = m.extraction_status === "ready";
            const selected = selectedId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                disabled={!ready}
                onClick={() => onSelect(selected ? "" : m.id)}
                className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  selected
                    ? "border-[#8B5CF6] bg-[#8B5CF6]/8"
                    : ready
                      ? "border-border hover:border-[#8B5CF6]/40"
                      : "border-border opacity-60"
                }`}
              >
                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium">{m.title || m.file_name}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                    {m.extraction_status === "processing"
                      ? "Still reading…"
                      : m.extraction_status === "failed"
                        ? m.error_message || "Could not be read"
                        : m.summary || "Ready to teach from"}
                  </span>
                </span>
                {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}