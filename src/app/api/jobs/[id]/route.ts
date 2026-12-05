// One job listing (used to fill in the CV builder when someone clicks "Make your CV for this job").
import { connection } from "next/server";
import { getJob } from "@/lib/jobs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!/^[a-f0-9]{16}$/.test(id)) return Response.json({ error: "not_found" }, { status: 404 });
  const job = await getJob(id);
  if (!job) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(job);
}
