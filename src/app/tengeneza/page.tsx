import { Suspense } from "react";
import { Builder } from "./Builder";

export const metadata = { title: "Tengeneza CV · Pata Kazi" };

export default function Page() {
  return (
    <Suspense>
      <Builder />
    </Suspense>
  );
}
