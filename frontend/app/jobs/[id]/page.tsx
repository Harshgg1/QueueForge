"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { useJob } from "@/hooks/useJobs";
import { Header, tools, Kind, Status } from "@/components/Forge";
import CsvResult from "@/components/CsvResult";
import OcrResult from "@/components/OcrResult";

function Details() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useJob(id);
  const j = data?.data;
  if (!j)
    return <p>{isLoading ? "Loading job…" : "This job is unavailable."}</p>;
  const r = j.result;
  const t = tools[j.type as Kind];
  const times = [
    ["Created", j.createdAt],
    ["Started", j.startedAt],
    [j.status === "FAILED" ? "Failed" : "Completed", j.completedAt],
  ];
  return (
    <>
      <div className="eyebrow">
        <t.icon size={18} /> {t.name}
      </div>
      <h1>{j.title}</h1>
      <div className="detailGrid">
        <article className="panel">
          {!r ? (
            <div className="empty" role="status">
              {j.status === "FAILED"
                ? j.error || "Processing failed. Try uploading again."
                : j.status === "COMPLETED"
                  ? "No result available."
                  : "Processing your file… This page updates automatically."}
            </div>
          ) : j.type === "OCR" ? (
            <OcrResult result={r} />
          ) : j.type === "CSV" ? (
            <CsvResult result={r} />
          ) : j.type === "PDF" ? (
            <>
              <h2>Text preview</h2>
              <p>
                {r.pages} pages · {r.textLength.toLocaleString()} characters
              </p>
              <pre>{r.preview || "No embedded text found."}</pre>
            </>
          ) : (
            <>
              <h2>
                {r.compressedSize <= r.originalSize
                  ? Math.round(100 * (1 - r.compressedSize / r.originalSize)) +
                    "% smaller"
                  : "Image resized"}
              </h2>
              <div className="compare">
                {["original", "compressed"].map((key) => (
                  <figure key={key}>
                    <figcaption>
                      {key} · {(r[key + "Size"] / 1024).toFixed(1)} KB
                    </figcaption>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt={key} src={r[key + "Url"]} />
                  </figure>
                ))}
              </div>
              <a
                className="btn primary small"
                href={r.compressedUrl + "?download=compressed.jpg"}
              >
                <Download size={16} /> Download JPEG
              </a>
            </>
          )}
        </article>
        <aside className="panel">
          <div className="row">
            <h3>Timeline</h3>
            <Status value={j.status} />
          </div>
          {times.map(
            ([label, date]) =>
              date && (
                <div key={label} className="milestone">
                  <b>{label}</b>
                  <p>{new Date(date).toLocaleString()}</p>
                </div>
              ),
          )}
          <p>Retries · {j.retryCount}</p>
          <code>{id}</code>
        </aside>
      </div>
    </>
  );
}
export default function Job() {
  return (
    <>
      <Header workspace />
      <main className="wrap work">
        <Link className="back" href="/dashboard">
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <Details />
      </main>
    </>
  );
}
