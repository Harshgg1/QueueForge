import { downloadFile } from "../lib/storage";
import { processOcr } from "../services/ocr.service";

// Limit OCR memory per process without changing BullMQ concurrency for other types.
let available = Promise.resolve();

export function ocrProcessor(job: { payload: { imagePath: string } }) {
    const task = available.then(async () => processOcr(await downloadFile(job.payload.imagePath)));
    available = task.then(() => undefined, () => undefined);
    return task;
}
