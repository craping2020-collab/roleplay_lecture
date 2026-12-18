import { Suspense } from "react";
import SessionCreate from "@/components/admin/SessionCreate";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SessionCreate />
    </Suspense>
  );
}
