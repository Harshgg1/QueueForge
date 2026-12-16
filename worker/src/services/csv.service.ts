import { downloadFile, getPublicUrl, uploadFile } from "../lib/storage";
import { cleanCsv } from "./csv.clean";

export async function processCsv(id: string, csvPath: string) {
    const input = await downloadFile(csvPath);
    const { output, ...report } = cleanCsv(input);
    const cleanedPath = `processed/csv/${id}.csv`;
    await uploadFile(cleanedPath, output, "text/csv");
    return { ...report, cleanedPath, cleanedUrl: getPublicUrl(cleanedPath) };
}
