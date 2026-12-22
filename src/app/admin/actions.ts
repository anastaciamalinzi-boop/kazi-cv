"use server";
// Sign in / sign out buttons on the dashboard.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, isAdmin, loginAllowed, passwordMatches, startSession } from "@/lib/admin-auth";
import { setSaleRemoved } from "@/lib/affiliates";
import { revalidatePath } from "next/cache";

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

/** Removes a sale from a partner's total (or restores it). */
export async function toggleSale(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const code = String(formData.get("code") ?? "");
  const orderId = String(formData.get("orderId") ?? "");
  await setSaleRemoved(code, orderId, formData.get("removed") === "1");
  revalidatePath("/admin");
  redirect("/admin");
}
