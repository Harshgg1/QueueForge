import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { processOcr } from "../src/services/ocr.service";

test("recognizes printed English using the bundled model", async () => {
    const input = await sharp(Buffer.from('<svg width="720" height="140"><rect width="100%" height="100%" fill="white"/><text x="35" y="95" font-family="sans-serif" font-size="70">HELLO WORLD</text></svg>')).png().toBuffer();
    const result = await processOcr(input);
    assert.match(result.text, /HELLO WORLD/);
    assert.ok(result.confidence !== null && result.confidence > 0);
});

test("blank images have no confidence score", async () => {
    const input = await sharp({ create: { width: 400, height: 200, channels: 3, background: "white" } }).jpeg().toBuffer();
    assert.deepEqual(await processOcr(input), { text: "", confidence: null, language: "eng" });
});

test("rejects broken images", async () => {
    await assert.rejects(processOcr(Buffer.from("broken")), /OCR_INVALID_IMAGE/);
});
