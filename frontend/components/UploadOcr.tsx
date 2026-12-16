"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ScanText } from "lucide-react";
import api from "@/lib/axios";
import { useToast } from "@/providers/ToastProvider";

export default function UploadOcr() {
  const [file, setFile] = useState<File | null>(null);
  const { toast } = useToast();
  const client = useQueryClient();
  const upload = useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append("image", file);
      return api.post("/jobs/ocr", body);
    },
    onSuccess() {
      setFile(null);
      client.invalidateQueries({ queryKey: ["jobs"] });
      toast("Image queued for OCR", "success");
    },
    onError() { toast("Upload failed. Choose a PNG, JPEG or WebP up to 5 MB.", "error"); },
  });

  return (
    <div className="flex gap-3">
      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer rounded-lg border border-dashed border-border px-3 py-2 text-sm focus-within:ring">
        <ScanText className="size-4 shrink-0" />
        <span className="truncate">{file?.name ?? "Choose image..."}</span>
        <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={upload.isPending}
          onChange={event => {
            const selected = event.target.files?.[0];
            event.target.value = "";
            if (!selected) return;
            if (!selected.size || selected.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
              setFile(null);
              return toast("Choose a PNG, JPEG or WebP up to 5 MB.", "error");
            }
            setFile(selected);
          }} />
      </label>
      <button disabled={!file || upload.isPending} onClick={() => file && upload.mutate(file)}
        className="rounded-lg bg-foreground text-background px-4 py-2.5 text-sm font-medium disabled:opacity-40">
        {upload.isPending ? "Uploading..." : "Extract"}
      </button>
    </div>
  );
}
