import { Download } from "lucide-react";

type Report = {
  totalRows: number;
  cleanedRows: number;
  duplicatesRemoved: number;
  missingValues: number;
  columns: { name: string; missing: number; min?: number; max?: number; mean?: number }[];
  cleanedUrl: string;
};

export default function CsvResult({ result }: { result: Report }) {
  const metrics = {
    "Input rows": result.totalRows,
    "Rows kept": result.cleanedRows,
    "Duplicates removed": result.duplicatesRemoved,
    "Empty cells": result.missingValues,
  };
  return (
    <section className="space-y-5">
      <dl className="grid grid-cols-2 gap-3">
        {Object.entries(metrics).map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-xl font-semibold">{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      <h2 className="font-semibold">Column summary ({result.columns.length})</h2>
      <p className="text-xs text-muted-foreground">Based on kept rows. Numeric summaries exclude empty cells.</p>
      <div className="overflow-auto max-h-96 rounded-xl border border-border">
        <table className="w-full text-sm text-right tabular-nums">
          <thead className="sticky top-0 bg-card">
            <tr>{["Column", "Empty", "Min", "Mean", "Max"].map(label =>
              <th key={label} className="p-3 first:text-left">{label}</th>)}</tr>
          </thead>
          <tbody>{result.columns.map((col, i) => (
            <tr key={i} className="border-t border-border">
              <td className="p-3 text-left break-all">{col.name}</td>
              <td className="p-3">{col.missing}</td>
              {[col.min, col.mean, col.max].map((v, j) =>
                <td key={j} className="p-3">{v?.toLocaleString(undefined, { maximumSignificantDigits: 8 }) ?? "—"}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <a href={result.cleanedUrl + "?download=cleaned.csv"}
        className="inline-flex items-center gap-2 rounded-lg bg-foreground text-background px-4 py-2 text-sm font-medium">
        <Download className="size-4" /> Download cleaned CSV
      </a>
    </section>
  );
}
