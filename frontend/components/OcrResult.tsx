"use client";

import { Copy, Download } from "lucide-react";
import { useToast } from "@/providers/ToastProvider";

type Result = { text: string; confidence: number | null };

export default function OcrResult({ result }: { result: Result }) {
  const { toast } = useToast();
  const { text, confidence } = result;
  if (!text) return (
    <p className="rounded-xl border border-border bg-card p-5 text-sm">
      No text detected. Try a sharper, evenly lit image with printed English text.
    </p>
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast("Text copied", "success");
    } catch {
      toast("Select the text below and copy it manually.", "error");
    }
  }

  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = "extracted.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <section className="space-y-4">
      <h2 className="font-semibold">Extracted text</h2>
      <p className="text-sm text-muted-foreground">
        English · {text.split(/\s+/).length} words
        {confidence !== null && ` · OCR confidence: ${Math.round(confidence)}%`}
      </p>
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-card p-5 text-sm leading-relaxed">{text}</pre>
      <div className="flex flex-wrap gap-3 text-sm font-medium">
        <button onClick={copy} className="flex items-center gap-2 rounded-lg border border-border px-4 py-2">
          <Copy className="size-4" /> Copy text
        </button>
        <button onClick={download} className="flex items-center gap-2 rounded-lg bg-foreground text-background px-4 py-2">
          <Download className="size-4" /> Download .txt
        </button>
      </div>
    </section>
  );
}
