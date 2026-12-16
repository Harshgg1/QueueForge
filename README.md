# QueueForge

[![QueueForge CI](https://github.com/Harshgg1/QueueForge/actions/workflows/ci.yml/badge.svg)](https://github.com/Harshgg1/QueueForge/actions/workflows/ci.yml)

**File processing, on autopilot.** Compress images, preview PDF text, clean CSV files, and extract printed text from images. QueueForge runs each job in a separate worker service so you can leave the page and come back to the result.

[Processing tools](#processing-tools) · [Quick start](#quick-start) · [Architecture](#architecture) · [API](#api) · [Tests](#tests)

<p align="center">
  <img src="frontend/public/forge.png" width="620" alt="QueueForge's illustrated orange processing machine feeding paper through a conveyor" />
</p>

## Processing tools

| Tool | Input | What you get |
| --- | --- | --- |
| [Image compression](worker/src/services/image.service.ts) | Image supported by Sharp | 800 px wide JPEG at quality 70, side-by-side comparison, file sizes and download |
| [PDF extraction](worker/src/services/pdf.service.ts) | PDF with embedded text | Page count, character count and a preview of the first 1,000 characters |
| [CSV cleanup](worker/src/services/csv.clean.ts) | UTF-8 CSV with a header, up to 2 MB | Deduplicated CSV, row counts, missing values and numeric column summaries |
| [Image OCR](worker/src/services/ocr.service.ts) | PNG, JPEG or WebP, up to 5 MB and 25 megapixels | Editable English text, word count, recognition confidence, clipboard copy and a `.txt` download |

**CSV cleanup** keeps the first occurrence of each exact row in input order. It skips empty lines and keeps rows with missing fields. The report counts missing cells after deduplication. For columns where every nonblank value is numeric, it computes the minimum, mean and maximum. The parser limits each file to 256 columns and 250,000 cells including the header.

**PDF extraction and image OCR** handle different inputs. The PDF parser reads embedded text. For a scanned page, export it as an image and choose **Image OCR**. Sharp corrects orientation, fits the image within 2,400 × 2,400 pixels and converts it to grayscale. Tesseract.js runs with a bundled English model. A blank image returns an empty result with no confidence score.

## Workspace

The interface pairs a custom machine illustration with warm paper tones, orange accents and locally bundled Space Grotesk and DM Sans fonts.

1. Choose a tool on the [landing page](frontend/app/page.tsx). The selection carries through signup or login.
2. In the [dashboard](frontend/app/dashboard/page.tsx), drag a file onto the upload area or browse for it, then select **Run job**.
3. Follow the status in paginated **Job history**. Open a job to see its output, timestamps, retry count and any final error message.
4. Download the compressed JPEG or cleaned CSV, copy recognized text, or inspect the PDF preview.

## Quick start

Use Docker Compose for PostgreSQL, Redis, the API and the worker. Run Next.js on the host so the browser and the Next.js proxy can both reach the local API. You need Docker with Compose, Node.js 22, npm and a Supabase Storage bucket.

### 1. Clone and configure storage

```sh
git clone https://github.com/Harshgg1/QueueForge.git
cd QueueForge
```

Create `.env` in the repository root. Replace all four placeholders.

```dotenv
JWT_SECRET=replace-with-a-long-random-secret
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=replace-with-your-server-side-key
SUPABASE_BUCKET=your-bucket-name
```

> [!IMPORTANT]
> Keep the service key on the API and worker only. The current image and CSV download links use public bucket URLs. Use a dedicated public bucket with non-sensitive samples for this setup. Anyone with a public object URL can read it, including uploaded originals in that bucket. For private files, use a private bucket and implement authorized, expiring download links.

### 2. Start the local services

```sh
docker compose up -d --build postgres redis backend worker
docker compose ps
```

Compose supplies `DATABASE_URL` and `REDIS_URL` to both services. The API runs `prisma db push` against the local database at startup. Check [API health](http://localhost:4000/health) and follow processing with `docker compose logs -f backend worker`.

### 3. Start the frontend

Create `frontend/.env.local` with this value:

```dotenv
NEXT_PUBLIC_BACKEND_URL=http://localhost:4000
```

From the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The [Next.js rewrite](frontend/next.config.ts) adds `/api` for HTTP requests. [Socket.IO](frontend/lib/socket.ts) connects directly to the backend origin. Leave `/api` off the environment variable and restart Next.js after changing it.

The Compose frontend currently sets `NEXT_PUBLIC_API_URL`, which the app does not read. Without `NEXT_PUBLIC_BACKEND_URL`, the frontend falls back to the hosted backend. The steps above keep the API and queue local while using Supabase for files.

### Try a CSV job

Save this as `prices.csv`, choose **CSV cleanup**, and run the job.

```csv
name,price
A,2
A,2
B,4
C,
```

The result should show **4 input rows, 3 rows kept, 1 duplicate removed and 1 empty cell**. The mean price is 3. The downloaded file should still contain the row for C.

## Architecture

```mermaid
flowchart LR
    UI["Next.js dashboard"] -->|Upload and fetch jobs| API["Express API"]
    API -->|Original file| Storage[("Supabase Storage")]
    API -->|Create and read jobs| DB[("PostgreSQL")]
    API -->|Enqueue job ID| Redis[("Redis / BullMQ")]
    Redis -->|Claim job| Worker["Node.js worker"]
    Worker -->|Read payload and save result| DB
    Worker -->|Download originals and upload outputs| Storage
    Redis -->|QueueEvents| API
    API -->|Socket.IO jobUpdated| UI
```

| Component | Responsibility |
| --- | --- |
| Next.js 16, React 19, Tailwind CSS 4 | Responsive workspace, uploads and results. TanStack Query manages server data. |
| Express 5, Multer, Prisma 7 | Authenticate requests, buffer uploads in memory, store originals and create jobs. |
| PostgreSQL 16 | Users, ownership, job type and status, JSON payload and result, errors, retry counts and timestamps. |
| Redis 7 and BullMQ | Queue state, scheduling, retries and lifecycle events for `job-queue`. |
| Supabase Storage | Originals under `originals/images/`, `originals/pdfs/`, `originals/csv/` and `originals/ocr/`. Outputs under `processed/images/` and `processed/csv/`. |
| Node.js worker | Dispatch to Sharp, pdf-parse, csv-parse/csv-stringify or Tesseract.js through the [processor factory](worker/src/processors/processor.factory.ts). |

### How a worker finds a file

1. The [upload controller](backend/src/controllers/job.controller.ts) writes the original to Supabase. The [job service](backend/src/services/job.services.ts) creates a PostgreSQL row with the user ID in `ownerId` and the storage path in `payload`.
2. The API adds `process-job` to BullMQ. It uses the database ID as the BullMQ ID and sends only `{ jobId }` as application data. The HTTP response waits for storage and enqueueing. Processing continues independently.
3. The [worker](worker/src/processors/job.processor.ts) loads the row by ID, marks it `RUNNING` and selects a processor by `JobType`. Its [storage client](worker/src/lib/storage.ts) downloads the original from the same bucket. The legacy `uploads_data` mount is unused by these processors.
4. The worker stores the result in PostgreSQL and marks the job `COMPLETED`. Image and CSV results point to output files. PDF previews and OCR text live in the result JSON. The browser builds the OCR text download from that JSON.

### Status, retries and concurrency

- **Status updates.** The [API listener](backend/src/lib/queueEvents.ts) maps BullMQ events to `QUEUED`, `RUNNING`, `COMPLETED` and `FAILED`. It looks up the owner and emits `jobUpdated` with `{ jobId, status }`. The dashboard invalidates cached jobs and refetches the active list.
- **Missed updates.** The [query hooks](frontend/hooks/useJobs.ts) refresh a list containing pending jobs every 10 seconds and a pending detail page every 2.5 seconds. Interval refreshes stop once the relevant jobs finish.
- **Retries.** BullMQ allows three attempts total, with delays of 2 and 4 seconds before retries. The worker records failed attempts and saves a user-facing error on final failure. Redis retains up to 100 completed and 100 failed jobs. PostgreSQL holds the application history.
- **Concurrency.** Each [worker process](worker/src/index.ts) can hold five active jobs. The [OCR processor](worker/src/processors/ocr.processor.ts) runs one recognition task at a time per process to limit memory use. Waiting OCR tasks still occupy worker slots. Remove the fixed worker `container_name` in Compose before scaling replicas.
- **Consistency.** The API only sets `QUEUED` while a row is still `CREATED`, preventing a fast worker's status from being overwritten. Storage, database creation and enqueueing are separate writes. A failed enqueue can leave a `CREATED` row requiring reconciliation.

## API

The Express API listens on port 4000 by default. The frontend sends requests through the same-origin `/api` proxy. Signup and login issue a seven-day JWT in an HTTP-only cookie. Passwords are hashed with bcryptjs. Job reads are scoped to the authenticated owner.

| Method | Path | Request or response |
| --- | --- | --- |
| POST | `/api/auth/signup` | JSON with `name`, `email` and `password` |
| POST | `/api/auth/login` | JSON with `email` and `password` |
| POST | `/api/auth/logout` | Clears the session cookie |
| GET | `/api/auth/me` | Current user |
| POST | `/api/jobs/image` | Multipart field `image` |
| POST | `/api/jobs/pdf` | Multipart field `pdf` |
| POST | `/api/jobs/csv` | Multipart field `csv` |
| POST | `/api/jobs/ocr` | Multipart field `image` |
| GET | `/api/jobs` | Newest first. Optional `status`, `type`, `page` and `limit`. Defaults to page 1 and 10 jobs. |
| GET | `/api/jobs/:id` | Job metadata, status, result and error under `data` |
| GET | `/health` | API liveness check |

A successful upload returns `201 Created` with a job record. Use its `id` to retrieve the final result. The dashboard sends `join` with the user ID on socket connection. The current socket handler trusts that ID. Authenticate room membership server-side before using this with sensitive workloads.

## Tests

Run the CSV and OCR tests from the repository root with Node.js 22:

```sh
cd worker
npm ci
node --import tsx --test test/csv.test.ts test/ocr.test.ts
```

The [CSV tests](worker/test/csv.test.ts) cover quoted fields, duplicates, blank values, formulas and malformed input. The [OCR tests](worker/test/ocr.test.ts) exercise recognition, blank images and invalid files. They run without Redis, PostgreSQL or Supabase.

[GitHub Actions](.github/workflows/ci.yml) generates Prisma clients, type-checks the API and worker, and builds the frontend on pushes and pull requests to `main`. Run the worker tests separately.

## Development notes

- Keep the [API schema](backend/prisma/schema.prisma) and [worker schema](worker/prisma/schema.prisma) aligned. Regenerate both Prisma clients after schema changes. The [OCR migration](backend/prisma/migrations/20261217000000_add_ocr/migration.sql) adds `OCR` to the PostgreSQL enum for migration-based deployments.
- To run the API and worker outside Docker, give each service its own `.env` with the three Supabase settings, `DATABASE_URL` and `REDIS_URL`. With the Compose databases on the host, use `postgresql://postgres:password@localhost:5432/mydatabase` and `redis://localhost:6379`. Set `JWT_SECRET` on the API. Run `npm ci` and `npx prisma generate` in each directory, `npx prisma db push` in `backend` for local setup, then `npm run dev` in each service.
- To add a tool, register its type in both schemas, implement an authenticated upload route, add a worker service and processor, then connect the [tool catalog](frontend/components/Forge.tsx), [upload area](frontend/components/Upload.tsx) and job detail view.

Built by [Harshgg1](https://github.com/Harshgg1).
