"use client";
import { useParams } from "next/navigation";
import SessionLive from "@/components/admin/SessionLive";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <SessionLive id={id} />;
}
