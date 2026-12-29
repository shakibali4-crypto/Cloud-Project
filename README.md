# CloudWise

## 1. Project Overview

- **Project:** CloudWise
- **Author:** Shakib Ali Hashmi
- **Roll No:** `2500320101049`
- **Problem:** Problem 2 (CloudWise — Service-Model & Cost Advisor)
- **Summary:** Recommends cloud models, compares ABES Cloud costs, and simulates 24-hour elastic scaling.

## 2. System Parameters

All system parameters and pricing constants are defined in a single source of truth at [`src/config/cloudwise.ts`](src/config/cloudwise.ts) and imported everywhere without hardcoding.

### Core System Parameters

| Parameter | Constant Name | Value |
| --- | --- | --- |
| Target utilisation | `TARGET_UTILISATION` | `70%` (`0.70`) |
| Minimum instances | `MIN_INSTANCES` | `1` instance |
| Scale-up delay | `SCALE_UP_DELAY_HOURS` | `1` hour |
| Days per month | `DAYS_PER_MONTH` | `30` days |
| Hours per day (derived) | `HOURS_PER_DAY` | `24` hours |
| Hours per month | `HOURS_PER_MONTH` | `720` hours |
| On-premise amortization | `ON_PREM_AMORTIZATION_MONTHS` | `36` months |
| Hybrid peak-to-average threshold | `HYBRID_PEAK_TO_AVG_THRESHOLD` | `2.5x` |

### ABES Cloud Rate Card (INR)

| Resource | Rate | Capacity | Notes |
| --- | --- | --- | --- |
| IaaS VM Small (2 vCPU, 4 GB) | ₹4/hr | 100 req/s | Effective 70 req/s at 70% utilisation |
| IaaS VM Medium (4 vCPU, 8 GB) | ₹8/hr | 200 req/s | Effective 140 req/s at 70% utilisation |
| IaaS VM Large (8 vCPU, 16 GB) | ₹16/hr | 400 req/s | Effective 280 req/s at 70% utilisation |
| Reserved IaaS | `0.60x` hourly rate (40% off) | Same as on-demand | Billed for all 720 hours/month |
| PaaS App Instance | ₹6/hr | 150 req/s | Scales 1 instance at a time (effective 105 req/s) |
| SaaS Subscription | ₹150/user/month | Unlimited | Storage and egress billed at ₹0 |
| On-Premise Server (= VM Large) | ₹240,000 upfront + ₹3,000/mo upkeep | 400 req/s | Amortized over 36 months; storage and egress ₹0 |
| Storage | ₹2/GB-month | — | Applied to IaaS and PaaS models |
| Data Transfer Out (Egress) | ₹5/GB | — | Applied to IaaS and PaaS models |

## 3. Technical Architecture

```mermaid
flowchart LR
    U["Student / Reviewer Browser"] --> V["Vercel Edge & CDN"]
    V --> FE["Next.js App Router UI (PaaS / Serverless)"]
    FE --> API["Next.js Route Handlers (PaaS / FaaS)"]
    API --> ENG["Pure Calc & Recommender Engines"]
    ENG --> CFG["src/config/cloudwise.ts"]
    API --> DB["Neon Serverless Postgres (DBaaS / PaaS)"]
    GH["GitHub Repository (SaaS)"] -->|"CI/CD Auto-Deploy"| V
```

| Layer | Technology & Platform | Service Model | Why It Fits |
| --- | --- | --- | --- |
| Frontend | Next.js App Router, TypeScript, Tailwind CSS, Recharts on Vercel | PaaS / Serverless | Fast global edge delivery, zero server management, native SSR/PPR support, and rich interactive charts. |
| Backend API | Next.js Route Handlers (`src/app/api/*`, `/health`) on Vercel Serverless Functions | PaaS / FaaS | Stateless, auto-scaling API endpoints co-located with the UI, sharing TypeScript types and calculation logic directly. |
| Database | Neon Serverless Postgres (`@neondatabase/serverless`) | DBaaS / PaaS | HTTP/serverless-friendly Postgres with JSONB support for flexible workload and result snapshots, zero idle VM upkeep. |
| Object Storage | Not required | — | All saved scenarios and calculation outputs are compact JSON documents stored cleanly in Postgres. |
| Code Host | GitHub | SaaS | Version control, commit SHA traceability (`VERCEL_GIT_COMMIT_SHA` for `/health`), and seamless Vercel auto-deploys. |

## 4. Proof of Zero Cost

All services run entirely on free tiers:

- **Vercel Hobby** — Free tier (Next.js hosting, edge network, serverless functions)
- **Neon Free** — Free tier (Serverless Postgres database for saved scenarios)
- **GitHub Free** — Free tier (Source hosting and CI/CD trigger integration)

**Confirmation:** No credit or debit card was entered, and no paid or trial plan was started on any service.

## 5. Scaling to 800 Users

If **800 concurrent students** hit CloudWise at once:

- **What happens to read/calculation traffic (`GET /`, `POST /api/estimate`):** The calculation and recommendation engines (`src/lib/calculator.ts`, `src/lib/recommender.ts`) are pure, stateless in-memory functions with no database dependency. Vercel automatically scales serverless function instances horizontally to absorb concurrent requests, while static and partially prerendered pages are served directly from Vercel's CDN.
- **What fails first:** Under heavy simultaneous **writes and reads to `/api/scenarios`**, the first bottleneck is **Neon Free tier compute/connection limits and cold-start latency**. A burst of 800 concurrent database writes or schema checks can cause connection queueing, elevated tail latency (500–2,000 ms during scale-from-zero wakeup), or throttling/timeout errors once free-tier compute/connection ceilings are saturated.
- **How elasticity handles it:**
  - **Vercel Serverless Functions** spin up and scale down automatically with incoming request spikes without fixed peak VM capacity.
  - **Neon Serverless Driver (`@neondatabase/serverless`)** communicates over stateless HTTP rather than holding long-lived TCP connections, dramatically reducing connection-pool exhaustion across ephemeral serverless workers; upgrading to Neon pooled connections (`-pooler` endpoint) and autoscaling compute absorbs higher concurrency seamlessly.
  - **Stateless architecture & memoized schema initialization** (`ensureSchema()` runs once per warm worker) ensure any instance can serve any request independently, eliminating sticky-session bottlenecks.

## 6. Setup and API

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local and set DATABASE_URL to your Neon Postgres connection string

# 3. Start the development server
npm run dev

# 4. Production build & lint
npm run build
npm run lint
```

### Environment Variables (`.env.example`)

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | For saving/loading scenarios | Neon Serverless Postgres connection string (`process.env.DATABASE_URL`). |

### API Endpoints

#### `GET /health`
Returns service metadata and deployed commit SHA (HTTP `200`).

```json
{
  "roll_no": "2500320101049",
  "problem": 2,
  "commit": "dev"
}
```

#### `POST /api/estimate`
Validates a `WorkloadInput` payload (HTTP `400` on invalid input or malformed JSON) and returns recommendation, 30-day monthly costs for all 5 options, elasticity simulations (IaaS & PaaS), and mixed-plan optimization (HTTP `200`).

Request body:

```json
{
  "name": "College ERP",
  "users": 1200,
  "trafficCurve": [15, 10, 10, 10, 15, 30, 80, 180, 320, 420, 380, 260, 200, 290, 450, 410, 240, 130, 90, 70, 60, 40, 25, 20],
  "storageGb": 500,
  "dataOutGb": 400,
  "needsOsControl": false,
  "dataOnCampus": true,
  "vmSize": "medium"
}
```

Response (`200 OK`): `{ recommendation, monthlyCosts, elasticitySimulation, mixedPlan }`.

#### `GET /api/scenarios`
Lists saved scenarios ordered newest first (HTTP `200`), returning `{ scenarios: [{ id, name, serviceModel, deploymentModel, cheapestLabel, cheapestTotalInr, createdAt }] }`. Returns HTTP `503` if `DATABASE_URL` is not configured.

#### `POST /api/scenarios`
Validates the `WorkloadInput` payload, runs `calculateWorkload` + `recommendArchitecture`, persists the snapshot to Neon Postgres with a short unique ID, and returns HTTP `201`:

```json
{
  "id": "xK9m2pQz",
  "shareUrl": "/scenario/xK9m2pQz"
}
```

#### `GET /api/scenarios/[id]`
Fetches a single saved scenario by ID (`{ id, name, workload, result, createdAt }`). Returns HTTP `404` if not found, or HTTP `503` if `DATABASE_URL` is not configured.

#### `DELETE /api/scenarios/[id]`
Deletes a saved scenario by ID (`{ deleted: true, id }`). Returns HTTP `404` if not found, or HTTP `503` if `DATABASE_URL` is not configured.

## 7. Important Links

- **Live Demo URL:** https://cloud-project-lemon.vercel.app/
- **Health Endpoint:** https://cloud-project-lemon.vercel.app/health
- **GitHub Repository:** https://github.com/shakibali4-crypto/Cloud-Project.git
- **Demo Video:** https://drive.google.com/file/d/1yvgsUl9irPNwxAJkH5QKpnDrEpUbwT-5/view?usp=sharing

## 8. Declaration

I declare that this submission is my **individual work** completed within the **48-hour window**.

AI tools used during development:
- **Google Gemini** — Architecture planning, formula specification, prompt design, and documentation review.
- **Antigravity** — AI coding assistant used for scaffolding, UI/API implementation, and debugging.
