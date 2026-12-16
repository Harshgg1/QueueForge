import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";

const decimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

export function cleanCsv(input: Buffer) {
    let cells = 0;
    const rows: string[][] = parse(new TextDecoder("utf-8", { fatal: true }).decode(input), {
        skip_empty_lines: true,
        on_record(row: string[]) {
            cells += row.length;
            if (row.length > 256 || cells > 250000) throw new Error("CSV_TOO_LARGE");
            return row;
        },
    });
    const header = rows.shift();
    if (!header || header.every(name => !name.trim())) throw new Error("CSV_NO_HEADER");
    const stats = header.map((name, index) => ({
        name: name.slice(0, 100) || `Column ${index + 1}`,
        missing: 0, numeric: true, count: 0, min: Infinity, max: -Infinity, mean: 0,
    }));
    const seen = new Set<string>();
    const cleaned = [header];
    for (const row of rows) {
        const key = JSON.stringify(row);
        if (seen.has(key)) continue;
        seen.add(key);
        cleaned.push(row);
        row.forEach((field, index) => {
            const stat = stats[index]!;
            const value = field.trim();
            if (!value) {
                stat.missing++;
                return;
            }
            const n = Number(value);
            if (!Number.isFinite(n) || !decimal.test(value)) {
                stat.numeric = false;
                return;
            }
            stat.count++;
            stat.min = Math.min(stat.min, n);
            stat.max = Math.max(stat.max, n);
            stat.mean = stat.mean * ((stat.count - 1) / stat.count) + n / stat.count;
        });
    }
    // Escape spreadsheet formulas while keeping signed numbers usable.
    const output = stringify(cleaned, {
        cast: { string: value => /^\s*[=+@-]/.test(value) && !decimal.test(value.trim()) ? "'" + value : value },
    });
    return {
        output: Buffer.from(output),
        totalRows: rows.length,
        cleanedRows: seen.size,
        duplicatesRemoved: rows.length - seen.size,
        missingValues: stats.reduce((total, col) => total + col.missing, 0),
        columns: stats.map(({ name, missing, numeric, count, min, max, mean }) =>
            numeric && count ? { name, missing, min, max, mean } : { name, missing }),
    };
}
