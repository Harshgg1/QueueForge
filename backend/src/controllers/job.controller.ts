import type { Request, Response } from "express";
import { createJobService, getAllJobsService, getJobByIdService } from "../services/job.services";
import { JobType } from "@prisma/client";
import { uploadFile } from "../lib/storage";
import { randomUUID } from "node:crypto";

export const createJob = async(req: Request, res: Response) => {
  const {title, type, payload } = req.body;
  if (type === JobType.OCR) return res.status(400).json({ message: "Upload an image at /api/jobs/ocr" });
  if (type === JobType.CSV) return res.status(400).json({ message: "Upload a CSV at /api/jobs/csv" });
  const ownerId = req.user!.userId;
  const result = await createJobService({title, jobType: type, payload, ownerId});
  res.status(201).json(result);
};

export async function createOcrJob(req: Request, res: Response) {
    const file = req.file;
    const bytes = file?.buffer;
    const png = bytes?.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
    const jpeg = bytes?.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"));
    const webp = bytes?.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    if (!file || (!png && !jpeg && !webp)) {
        return res.status(400).json({ message: "Choose a PNG, JPEG or WebP image." });
    }
    const format = png ? "png" : jpeg ? "jpeg" : "webp";
    const imagePath = `originals/ocr/${randomUUID()}.${format}`;
    await uploadFile(imagePath, file.buffer, `image/${format}`);
    const job = await createJobService({
        title: file.originalname, jobType: JobType.OCR, ownerId: req.user!.userId, payload: { imagePath }
    });
    res.status(201).json(job);
}

export async function createCsvJob(req: Request, res: Response) {
    const file = req.file;
    if (!file?.size || !/\.csv$/i.test(file.originalname) || file.buffer.includes(0)) {
        return res.status(400).json({ message: "Choose a non-empty UTF-8 CSV file." });
    }
    const ownerId = req.user!.userId;
    const csvPath = `originals/csv/${randomUUID()}.csv`;
    await uploadFile(csvPath, file.buffer, "text/csv");
    const job = await createJobService({
        title: file.originalname, jobType: JobType.CSV, ownerId, payload: { csvPath }
    });
    res.status(201).json(job);
}

export const getJobById = async(req: Request, res: Response) => {
  const result = await getJobByIdService(req.params.id as string, req.user!.userId);
  res.status(200).json(result);
};

export const getAllJobs = async (req: Request, res: Response) => {

    const { status, type, page = "1", limit = "10" } = req.query;

    const jobs = await getAllJobsService(
        req.user!.userId,
        status as string | undefined,
        type as string | undefined,
        Number(page),
        Number(limit)
    );

    res.status(200).json(jobs);
};

// export const createImageJob = async(req: Request, res: Response) => {
//     const result = await createJobService({
//     title: req.file!.originalname,
//     jobType: JobType.IMAGE,
//     payload: {
//         imagePath: req.file!.path
//     },
//     ownerId: req.user!.userId
// });

// res.status(201).json(result);
// };

// export const createPdfJob = async(req: Request, res: Response) => {
//     const result = await createJobService({
//         title: req.file!.originalname,
//         jobType: JobType.PDF,
//         payload: {
//             pdfPath: req.file!.path
//         },
//         ownerId: req.user!.userId
//     });

//     res.status(201).json(result);
// };

export const createImageJob = async (req: Request, res: Response) => {

    if (!req.file) {
        return res.status(400).json({
            message: "No image uploaded"
        });
    }

    const file = req.file;

    // Path where the original file will live in Supabase
    const filePath = `originals/images/${Date.now()}-${file.originalname}`;

    // Upload image to Supabase Storage
    await uploadFile(
        filePath,
        file.buffer,
        file.mimetype
    );

    // Create BullMQ job + PostgreSQL record
    const result = await createJobService({
        title: file.originalname,
        jobType: JobType.IMAGE,
        payload: {
            imagePath: filePath
        },
        ownerId: req.user!.userId
    });

    res.status(201).json(result);
};


export const createPdfJob = async (req: Request, res: Response) => {

    if (!req.file) {
        return res.status(400).json({
            message: "No PDF uploaded"
        });
    }

    const file = req.file;

    // Path where the original PDF will live in Supabase
    const filePath = `originals/pdfs/${Date.now()}-${file.originalname}`;

    // Upload PDF to Supabase Storage
    await uploadFile(
        filePath,
        file.buffer,
        file.mimetype
    );

    // Create BullMQ job + PostgreSQL record
    const result = await createJobService({
        title: file.originalname,
        jobType: JobType.PDF,
        payload: {
            pdfPath: filePath
        },
        ownerId: req.user!.userId
    });

    res.status(201).json(result);
};
