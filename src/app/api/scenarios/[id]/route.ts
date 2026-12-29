import {
  DatabaseNotConfiguredError,
  ensureSchema,
  getScenarioById,
  getSql,
} from "@/lib/db";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteParams) {
  const { id } = await context.params;
  if (!id || id.trim().length === 0) {
    return Response.json({ error: "Invalid scenario ID." }, { status: 400 });
  }

  try {
    const scenario = await getScenarioById(id.trim());
    if (!scenario) {
      return Response.json({ error: "Scenario not found." }, { status: 404 });
    }

    return Response.json(scenario, { status: 200 });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    console.error("GET /api/scenarios/[id] failed:", error);
    return Response.json(
      { error: "Failed to load scenario." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteParams) {
  const { id } = await context.params;
  if (!id || id.trim().length === 0) {
    return Response.json({ error: "Invalid scenario ID." }, { status: 400 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const deleted = await sql`
      DELETE FROM scenarios
      WHERE id = ${id.trim()}
      RETURNING id
    `;

    if (deleted.length === 0) {
      return Response.json({ error: "Scenario not found." }, { status: 404 });
    }

    return Response.json({ deleted: true, id: deleted[0].id }, { status: 200 });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    console.error("DELETE /api/scenarios/[id] failed:", error);
    return Response.json(
      { error: "Failed to delete scenario." },
      { status: 500 }
    );
  }
}
