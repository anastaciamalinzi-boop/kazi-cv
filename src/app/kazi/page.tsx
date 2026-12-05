"use client";
// All job listings, with search and filters.
import { Header } from "@/components/Header";
import { JobBoard } from "@/components/JobBoard";
import { JobAlerts } from "@/components/JobAlerts";
import { useLang } from "@/components/LangProvider";

export default function JobsPage() {
  const { d } = useLang();
  return (
    <>
      <Header />
      <main className="flex-1 bg-[#f3f5f4]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{d.jobs.title}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{d.jobs.sub}</p>
          <div className="mt-8">
            <JobBoard showSearch />
          </div>
          <div className="mt-12">
            <JobAlerts />
          </div>
        </div>
      </main>
    </>
  );
}
