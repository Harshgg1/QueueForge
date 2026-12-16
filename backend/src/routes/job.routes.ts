import { Router } from "express";
import { createJob, getAllJobs, getJobById } from "../controllers/job.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import  upload  from "../middlewares/upload.middleware";
import { createImageJob } from "../controllers/job.controller";
import { createPdfJob, createCsvJob, createOcrJob } from "../controllers/job.controller";
import multer from "multer";

const uploadCsv = multer({ limits: { fileSize: 2 * 1024 * 1024, fields: 0 } }).single("csv");
const uploadOcr = multer({ limits: { fileSize: 5 * 1024 * 1024, fields: 0 } }).single("image");

const jobRouter = Router();

jobRouter.post("/",authMiddleware, createJob);

jobRouter.get("/", authMiddleware, getAllJobs);

jobRouter.get("/:id",authMiddleware,  getJobById);

jobRouter.post("/image", authMiddleware, upload.single("image"), createImageJob);

jobRouter.post("/ocr", authMiddleware, (req, res, next) => {
    uploadOcr(req, res, err => {
        if (!err) return next();
        if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ message: "Image exceeds 5 MB." });
        res.status(400).json({ message: "Upload one image." });
    });
}, createOcrJob);

jobRouter.post("/pdf", authMiddleware, upload.single("pdf"), createPdfJob);

jobRouter.post("/csv", authMiddleware, (req, res, next) => {
    uploadCsv(req, res, err => {
        if (!err) return next();
        if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ message: "CSV exceeds 2 MB." });
        res.status(400).json({ message: "Upload one CSV file." });
    });
}, createCsvJob);


export default jobRouter;
