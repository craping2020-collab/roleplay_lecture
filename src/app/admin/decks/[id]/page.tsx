"use client";
import { useParams } from "next/navigation";
import DeckEditor from "@/components/admin/DeckEditor";

export default function DeckPage() {
  const { id } = useParams<{ id: string }>();
  return <DeckEditor id={id} />;
}
