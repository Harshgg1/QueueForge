import { createRequire } from "node:module";
import sharp from "sharp";
import { createWorker } from "tesseract.js";

const { langPath } = createRequire(import.meta.url)("@tesseract.js-data/eng");

export async function processOcr(input: Buffer) {
    const image = await sharp(input, { limitInputPixels: 25_000_000 })
        .rotate()
        .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
        .flatten({ background: "white" })
        .grayscale()
        .png()
        .toBuffer()
        .catch(() => { throw new Error("OCR_INVALID_IMAGE"); });

    const worker = await createWorker("eng", undefined, {
        langPath,
        cacheMethod: "none",
        errorHandler: error => console.error("OCR engine error", error),
    });
    try {
        const { data } = await worker.recognize(image);
        const text = data.text.trim();
        return { text, confidence: text ? data.confidence : null, language: "eng" };
    } finally {
        await worker.terminate();
    }
}
