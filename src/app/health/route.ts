export async function GET() {
  return Response.json(
    {
      roll_no: "2500320101049",
      problem: 2,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "dev",
    },
    { status: 200 }
  );
}
