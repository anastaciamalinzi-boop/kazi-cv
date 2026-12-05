"use client";
// Counts page views (anonymously) for the owner's dashboard.
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { startSession, track } from "@/lib/track-client";

export function Tracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/washirika")) return;
    startSession();
    track("page_view");
  }, [pathname]);
  return null;
}
