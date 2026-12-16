"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileSpreadsheet } from "lucide-react";
import api from "@/lib/axios";
import { useToast } from "@/providers/ToastProvider";

export default function UploadCsv() {
  const [file, setFile] = useState<File | null>(null);
  const { toast } = useToast();
  const client = useQueryClient();
  const upload = useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append("csv", file);
      return api.post("/jobs/csv", body);
    },
    onSuccess() {
      setFile(null);
      client.invalidateQueries({ queryKey: ["jobs"] });
      toast("CSV queued for processing", "success");
    },
    onError() { toast("Upload failed. Choose a UTF-8 CSV up to 2 MB.", "error"); },
  });

  return (
    <div className="flex gap-3">
      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer rounded-lg border border-dashed border-border px-3 py-2 text-sm focus-within:ring">
        <FileSpreadsheet className="size-4 shrink-0" />
        <span className="truncate">{file?.name ?? "Choose CSV..."}</span>
        <input className="sr-only" type="file" accept=".csv,text/csv" disabled={upload.isPending}
          onChange={event => {
            const selected = event.target.files?.[0];
            event.target.value = "";
            if (!selected) return;
            if (!selected.size || selected.size > 2 * 1024 * 1024 || !/\.csv$/i.test(selected.name)) {
              setFile(null);
              return toast("Choose a non-empty CSV up to 2 MB.", "error");
            }
            setFile(selected);
          }} />
      </label>
      <button disabled={!file || upload.isPending} onClick={() => file && upload.mutate(file)}
        className="rounded-lg bg-foreground text-background px-4 py-2.5 text-sm font-medium disabled:opacity-40">
        {upload.isPending ? "Uploading..." : "Upload"}
      </button>
    </div>
  );
}
