// One job listing (used to fill in the CV builder when someone clicks "Make your CV for this job").
import { connection } from "next/server";
import { findJob } from "@/lib/jobs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!/^[a-f0-9]{16}$/.test(id)) return Response.json({ error: "not_found" }, { status: 404 });
  // Old IDs (re-posted adverts) open the current job; closed jobs answer 410 with the job's name.
  const r = await findJob(id);
  if (r.status === "open") return Response.json(r.job);
  if (r.status === "closed") return Response.json({ status: "closed", title: r.title, company: r.company }, { status: 410 });
  return Response.json({ status: "unknown" }, { status: 404 });
}
