import { processCsv } from "../services/csv.service";

export function csvProcessor(jobRecord: { id: string; payload: { csvPath: string } }) {
    return processCsv(jobRecord.id, jobRecord.payload.csvPath);
}
