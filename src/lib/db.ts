import crypto from "node:crypto";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type {
  ElasticitySimulationResult,
  MixedPlanResult,
  MonthlyCosts,
  WorkloadInput,
} from "@/lib/calculator";
import type {
  DeploymentModel,
  RecommendationResult,
  ServiceModel,
} from "@/lib/recommender";

export interface SavedScenarioResult {
  recommendation: RecommendationResult;
  monthlyCosts: MonthlyCosts;
  elasticitySimulation: ElasticitySimulationResult;
  mixedPlan?: MixedPlanResult;
}

export interface SavedScenarioSummary {
  id: string;
  name: string;
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  cheapestLabel: string;
  cheapestTotalInr: number;
  createdAt: string;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  workload: WorkloadInput;
  result: SavedScenarioResult;
  createdAt: string;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not configured.");
    this.name = "DatabaseNotConfiguredError";
  }
}

let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedUrl: string | null = null;
let schemaReadyPromise: Promise<void> | null = null;

export function getSql(): NeonQueryFunction<false, false> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new DatabaseNotConfiguredError();
  }
  if (!cachedSql || cachedUrl !== databaseUrl) {
    cachedSql = neon(databaseUrl);
    cachedUrl = databaseUrl;
    schemaReadyPromise = null;
  }
  return cachedSql;
}

/**
 * Ensures the `scenarios` table exists in Neon Postgres.
 * Safe to invoke repeatedly; memoizes successful initialization per connection.
 */
export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  if (!schemaReadyPromise) {
    schemaReadyPromise = sql`
      CREATE TABLE IF NOT EXISTS scenarios (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        workload_json JSONB NOT NULL,
        result_json JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `
      .then(() => undefined)
      .catch((error) => {
        schemaReadyPromise = null;
        throw error;
      });
  }
  await schemaReadyPromise;
}

/** Generates a short, URL-safe unique scenario ID (8 chars). */
export function generateScenarioId(): string {
  return crypto.randomBytes(6).toString("base64url");
}

function normalizeTimestamp(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, workload_json, result_json, created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) return null;

  const row = rows[0] as {
    id: string;
    name: string;
    workload_json: WorkloadInput;
    result_json: SavedScenarioResult;
    created_at: Date | string;
  };

  return {
    id: row.id,
    name: row.name,
    workload: row.workload_json,
    result: row.result_json,
    createdAt: normalizeTimestamp(row.created_at),
  };
}
