import type { SessionStatus } from "@/lib/model";

const L: Record<SessionStatus, string> = { lobby: "대기실", running: "진행 중", closed: "종료" };
export default function StatusChip({ status }: { status: SessionStatus }) {
  return <span className={`stchip ${status}`}>{status === "running" && <i />}{L[status]}</span>;
}
