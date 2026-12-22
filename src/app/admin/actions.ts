"use server";
// Sign in / sign out buttons on the dashboard.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, loginAllowed, passwordMatches, startSession } from "@/lib/admin-auth";

export async function signIn(formData: FormData) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (!(await loginAllowed(ip))) redirect("/admin?e=wait");
  const password = String(formData.get("password") ?? "");
  if (!passwordMatches(password)) redirect("/admin?e=wrong");
  await startSession();
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin");
}
