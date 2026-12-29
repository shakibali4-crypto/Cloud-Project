import { calculateWorkload } from "@/lib/calculator";
import {
  DatabaseNotConfiguredError,
  ensureSchema,
  generateScenarioId,
  getSql,
  type SavedScenarioResult,
  type SavedScenarioSummary,
} from "@/lib/db";
import { recommendArchitecture } from "@/lib/recommender";
import { validateWorkloadInput } from "@/lib/validation";

function normalizeTimestamp(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

export async function GET() {
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT
        id,
        name,
        result_json->'recommendation'->>'serviceModel' AS service_model,
        result_json->'recommendation'->>'deploymentModel' AS deployment_model,
        result_json->'recommendation'->'cheapestOption'->>'label' AS cheapest_label,
        (result_json->'recommendation'->'cheapestOption'->>'monthlyTotalInr')::double precision AS cheapest_total_inr,
        created_at
      FROM scenarios
      ORDER BY created_at DESC
    `;

    const scenarios: SavedScenarioSummary[] = rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      serviceModel: row.service_model as SavedScenarioSummary["serviceModel"],
      deploymentModel:
        row.deployment_model as SavedScenarioSummary["deploymentModel"],
      cheapestLabel: String(row.cheapest_label ?? ""),
      cheapestTotalInr: Number(row.cheapest_total_inr ?? 0),
      createdAt: normalizeTimestamp(row.created_at),
    }));

    return Response.json({ scenarios }, { status: 200 });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    console.error("GET /api/scenarios failed:", error);
    return Response.json(
      { error: "Failed to load saved scenarios." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validation = validateWorkloadInput(payload);
  if ("errors" in validation) {
    return Response.json(
      {
        error: "Invalid workload input.",
        details: validation.errors,
      },
      { status: 400 }
    );
  }

  const input = validation.data;
  const { monthlyCosts, elasticitySimulation, mixedPlan } =
    calculateWorkload(input);
  const recommendation = recommendArchitecture(
    input,
    monthlyCosts,
    elasticitySimulation
  );

  const result: SavedScenarioResult = {
    recommendation,
    monthlyCosts,
    elasticitySimulation,
    mixedPlan,
  };

  try {
    await ensureSchema();
    const sql = getSql();

    let id = generateScenarioId();
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await sql`
          INSERT INTO scenarios (id, name, workload_json, result_json)
          VALUES (
            ${id},
            ${input.name},
            ${JSON.stringify(input)}::jsonb,
            ${JSON.stringify(result)}::jsonb
          )
        `;
        return Response.json(
          { id, shareUrl: `/scenario/${id}` },
          { status: 201 }
        );
      } catch (insertError) {
        const pgCode = (insertError as { code?: string })?.code;
        if (pgCode === "23505" && attempt < 2) {
          id = generateScenarioId();
          continue;
        }
        throw insertError;
      }
    }

    return Response.json(
      { error: "Failed to allocate a unique scenario ID." },
      { status: 500 }
    );
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    console.error("POST /api/scenarios failed:", error);
    return Response.json(
      { error: "Failed to save scenario." },
      { status: 500 }
    );
  }
}
