import { Suspense } from "react";
import { Builder } from "./Builder";
import { pageMeta } from "@/lib/site";

export const metadata = { title: "Tengeneza CV · Pata Ajira", ...pageMeta("/tengeneza", "Tengeneza CV · Pata Ajira") };

export default function Page() {
  return (
    <Suspense>
      <Builder />
    </Suspense>
  );
}
