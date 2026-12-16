import { imageProcessor } from "./image.processor";
import { pdfProcessor } from "./pdf.processor";
import { csvProcessor } from "./csv.processor";
import { ocrProcessor } from "./ocr.processor";
import { Job} from "bullmq";
import { JobType } from "@prisma/client";

type Processor = (jobRecord: any, job: any) => Promise<any>;

const processors: Record<JobType, Processor> = {
    IMAGE: imageProcessor,
    PDF: pdfProcessor,
    CSV: csvProcessor,
    OCR: ocrProcessor,
};
export function getProcessor(type: JobType){

    return processors[type];

}
