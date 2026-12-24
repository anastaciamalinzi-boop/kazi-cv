import { Suspense } from "react";
import { Builder } from "./Builder";

export const metadata = { title: "Tengeneza CV · Pata Ajira" };

export default function Page() {
  return (
    <Suspense>
      <Builder />
    </Suspense>
  );
}
