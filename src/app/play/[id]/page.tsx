"use client";
import { useParams } from "next/navigation";
import ClassPlay from "@/components/ClassPlay";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ClassPlay id={id} />;
}
