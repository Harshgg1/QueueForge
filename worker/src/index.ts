import "dotenv/config";

import  express  from "express";
import {Worker} from "bullmq";
import redisClient from "./lib/redis";
import { processJob } from "./processors/job.processor";
import prisma from "./lib/prisma";
import { JobStatus } from "@prisma/client";


// for deployment 
const app = express();

app.get("/", (req, res) => {
    res.send("QueueForge Worker Running");
});

const PORT = process.env.PORT || 3001;

app.listen(PORT,()=>{
    console.log(`Worker running on ${PORT}`);
});
// end // 



const worker = new Worker("job-queue", async (job) => {
  await processJob(job);
}, { connection: redisClient, concurrency: 5 });

worker.on("completed", (job) => {
  console.log(`Job ${job.id} has been completed`);
}
);
worker.on("failed", async (job, err) => {
    console.error("Job attempt failed", job?.id, err);
    if (!job) return;
    const finalAttempt = job.attemptsMade >= (job.opts.attempts ?? 1);
    let message = "Processing failed. Please try again.";
    if (err.message === "OCR_INVALID_IMAGE") message = "Choose a readable image up to 25 megapixels.";
    if (job.data.jobId && (err.message.startsWith("CSV_") || err.name === "CsvError")) {
        message = err.message === "CSV_TOO_LARGE"
            ? "CSV exceeds 256 columns or 250,000 cells."
            : "Check the CSV header, quotes and number of fields per row.";
    }
    if (err.name === "PasswordException") message = "Upload a PDF without password protection.";
    if (err.name === "InvalidPDFException") message = "The PDF is invalid or damaged.";
    if (err.message.startsWith("Supabase download failed")) message = "Could not download the uploaded file.";

    await prisma.job.update({
        where: { id: job.data.jobId },
        data: {
            retryCount: job.attemptsMade,
            ...(finalAttempt && {
                status: JobStatus.FAILED,
                completedAt: new Date(),
                error: message,
            }),
        },
    }).catch(error => console.error("Could not record job failure", job.id, error));
});
console.log("Worker started...");
