"use client";
import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UploadCloud, FileCheck, ArrowRight } from "lucide-react";
import { useToast } from "@/providers/ToastProvider";
import api from "@/lib/axios";
import { Kind, tools } from "./Forge";

const config = {
  IMAGE: ["image/*", "Images · 800 px JPEG output"],
  PDF: ["application/pdf,.pdf", "PDF · First 1,000 characters"],
  CSV: ["text/csv,.csv", "UTF-8 CSV with headers · 2 MB max"],
  OCR: [
    "image/png,image/webp,image/jpeg",
    "English · PNG, JPEG or WebP · 5 MB / 25 MP max",
  ],
};
export default function Upload({
  kind,
  reset,
}: {
  kind: Kind;
  reset: () => void;
}) {
  const [file, set] = useState<File>();
  const [drag, hover] = useState(false);
  const [error, warn] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const client = useQueryClient();
  const [accept, hint] = config[kind];
  const upload = useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append(kind === "OCR" ? "image" : kind.toLowerCase(), file);
      return api.post("/jobs/" + kind.toLowerCase(), body);
    },
    onSuccess() {
      set(undefined);
      reset();
      client.invalidateQueries({ queryKey: ["jobs"] });
      toast("Job queued", "success");
    },
    onError() {
      warn("Upload failed. Check the file and try again.");
    },
  });
  function select(f?: File) {
    hover(false);
    if (!f || upload.isPending) return;
    const limit = kind === "CSV" ? 2 : kind === "OCR" ? 5 : Infinity;
    const valid = accept
      .split(",")
      .some((a) =>
        a === "image/*"
          ? f.type.startsWith("image/")
          : a.startsWith(".")
            ? f.name.toLowerCase().endsWith(a)
            : a === f.type,
      );
    if (!valid || !f.size || f.size > limit * 1048576) {
      set(undefined);
      warn("Choose a non-empty file matching the requirements above.");
      return;
    }
    set(f);
    warn("");
  }
  return (
    <div className="upload">
      <input
        hidden
        type="file"
        accept={accept}
        ref={input}
        onChange={(e) => {
          select(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        className={"drop " + (drag ? "drag" : "")}
        disabled={upload.isPending}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          hover(true);
        }}
        onDragLeave={() => hover(false)}
        onDrop={(e) => {
          e.preventDefault();
          select(e.dataTransfer.files[0]);
        }}
      >
        {file ? <FileCheck /> : <UploadCloud />}
        <strong>
          {file?.name ?? (
            <>
              Drop a file or <u>browse</u>
            </>
          )}
        </strong>
        <span>
          {file ? Math.ceil(file.size / 1024) + " KB · Click to replace" : hint}
        </span>
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <p>{tools[kind].detail}</p>
        <button
          className="btn primary small"
          onClick={() => file && upload.mutate(file)}
          disabled={!file || upload.isPending}
        >
          {upload.isPending ? "Uploading…" : "Run job"} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
