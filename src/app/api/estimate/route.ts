import { calculateWorkload } from "@/lib/calculator";
import { recommendArchitecture } from "@/lib/recommender";
import { validateWorkloadInput } from "@/lib/validation";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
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

  return Response.json(
    {
      recommendation,
      monthlyCosts,
      elasticitySimulation,
      mixedPlan,
    },
    { status: 200 }
  );
}
