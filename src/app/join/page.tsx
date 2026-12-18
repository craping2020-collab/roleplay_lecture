import { Suspense } from "react";
import JoinForm from "@/components/JoinForm";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <JoinForm />
    </Suspense>
  );
}
