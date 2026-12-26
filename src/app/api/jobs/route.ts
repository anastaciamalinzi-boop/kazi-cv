// Returns the current job listings. If they are older than 6 hours, a refresh runs in the
// background after the response is sent, so visitors never wait for it.
import { after, connection } from "next/server";
import { getPublicJobs, isStale, refreshJobs } from "@/lib/jobs";

export const maxDuration = 300;

export async function GET() {
  await connection();
  const { jobs, updatedAt } = await getPublicJobs(); // hidden employers left out
  if (isStale(updatedAt)) {
    after(async () => {
      try {
        const r = await refreshJobs();
        if (r) console.log(`[jobs] refreshed: +${r.added}, total ${r.total}`);
      } catch (e) {
        console.error("[jobs] refresh failed", e);
      }
    });
  }
  return Response.json({ jobs, updatedAt }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
