"use client";
import { useParams } from "next/navigation";
import SessionDetail from "@/components/admin/SessionDetail";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <SessionDetail id={id} />;
}
