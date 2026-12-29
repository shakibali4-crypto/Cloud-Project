import { HOURS_PER_DAY, IAAS_VMS } from "@/config/cloudwise";
import {
  calculateWorkload,
  type VmSize,
  type WorkloadInput,
} from "@/lib/calculator";
import { recommendArchitecture } from "@/lib/recommender";

const VALID_VM_SIZES = Object.keys(IAAS_VMS) as VmSize[];

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validateWorkloadInput(
  payload: unknown
): { data: WorkloadInput } | { errors: string[] } {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { errors: ["Request body must be a JSON object."] };
  }

  const body = payload as Record<string, unknown>;
  const errors: string[] = [];

  if (typeof body.name !== "string" || body.name.trim().length === 0) {
    errors.push("`name` must be a non-empty string.");
  }

  if (
    typeof body.users !== "number" ||
    !Number.isInteger(body.users) ||
    body.users < 0
  ) {
    errors.push("`users` must be a non-negative integer.");
  }

  if (!Array.isArray(body.trafficCurve)) {
    errors.push(
      `\`trafficCurve\` must be an array of exactly ${HOURS_PER_DAY} non-negative numbers.`
    );
  } else if (body.trafficCurve.length !== HOURS_PER_DAY) {
    errors.push(
      `\`trafficCurve\` must contain exactly ${HOURS_PER_DAY} values (received ${body.trafficCurve.length}).`
    );
  } else {
    const invalidIndices: number[] = [];
    body.trafficCurve.forEach((value, index) => {
      if (!isNonNegativeFiniteNumber(value)) {
        invalidIndices.push(index);
      }
    });
    if (invalidIndices.length > 0) {
      errors.push(
        `\`trafficCurve\` entries must be non-negative finite numbers (invalid hour index: ${invalidIndices.join(", ")}).`
      );
    }
  }

  if (!isNonNegativeFiniteNumber(body.storageGb)) {
    errors.push("`storageGb` must be a non-negative finite number.");
  }

  if (!isNonNegativeFiniteNumber(body.dataOutGb)) {
    errors.push("`dataOutGb` must be a non-negative finite number.");
  }

  if (typeof body.needsOsControl !== "boolean") {
    errors.push("`needsOsControl` must be a boolean.");
  }

  if (typeof body.dataOnCampus !== "boolean") {
    errors.push("`dataOnCampus` must be a boolean.");
  }

  if (
    typeof body.vmSize !== "string" ||
    !VALID_VM_SIZES.includes(body.vmSize as VmSize)
  ) {
    errors.push(
      `\`vmSize\` must be one of: ${VALID_VM_SIZES.map((s) => `"${s}"`).join(", ")}.`
    );
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    data: {
      name: (body.name as string).trim(),
      users: body.users as number,
      trafficCurve: body.trafficCurve as number[],
      storageGb: body.storageGb as number,
      dataOutGb: body.dataOutGb as number,
      needsOsControl: body.needsOsControl as boolean,
      dataOnCampus: body.dataOnCampus as boolean,
      vmSize: body.vmSize as VmSize,
    },
  };
}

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
  const { monthlyCosts, elasticitySimulation } = calculateWorkload(input);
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
    },
    { status: 200 }
  );
}
