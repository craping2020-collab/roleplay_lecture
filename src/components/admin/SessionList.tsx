"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import AdminShell from "./AdminShell";
import StatusChip from "./StatusChip";
import { repo } from "@/lib/repo";
import { newId, type SessionSummary } from "@/lib/model";

export default function SessionList() {
  const [list, setList] = useState<SessionSummary[] | null>(null);
  const [msg, setMsg] = useState("");
  const refresh = () => { repo.listSessions().then(setList).catch((e) => setMsg((e as Error).message)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(refresh, []);

  const copy = async (id: string) => {
    const s = await repo.getSession(id);
    if (!s) return;
    const n = await repo.createSession({
      title: `${s.title} (복사)`, deck: s.deck, perPerson: s.perPerson, roundMinutes: s.roundMinutes,
      participants: s.participants.map((p) => ({ ...p, id: newId(), userId: null, groupIdx: null, cardIds: [] })),
    });
    setMsg(`'${n.title}'을 만들었습니다. 새 입장 코드: ${n.joinCode}`);
    refresh();
  };

  return (
    <AdminShell title="수업">
      <div className="adm-actions">
        <Link className="btn pri" href="/admin/session">+ 새 수업 만들기</Link>
      </div>
      {msg && <p className="adm-msg">{msg}</p>}
      {list && list.length === 0 && <p className="adm-empty">아직 만든 수업이 없습니다. 덱을 고른 뒤 새 수업을 만들어 보세요.</p>}
      <div className="adm-cards">
        {list?.map((s) => (
          <div className="adm-card" key={s.id}>
            <div className="dk-body">
              <div className="gh" style={{ justifyContent: "space-between" }}><StatusChip status={s.status} /><span className="codepill">{s.joinCode}</span></div>
              <Link href={`/admin/sessions/${s.id}`} className="adm-card-t">{s.title}</Link>
              <div className="adm-meta">참여자 {s.participantCount}명 · {s.groupCount}개 조 · {new Date(s.createdAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
            </div>
            <div className="adm-row">
              <Link className="btn sm pri" href={`/admin/sessions/${s.id}`}>열기</Link>
              {s.status !== "closed" && <Link className="btn sm" href={`/admin/sessions/${s.id}/live`} target="_blank">프로젝터 화면</Link>}
              <button className="btn sm" onClick={() => copy(s.id)}>복제</button>
              <button className="btn sm danger" onClick={async () => { if (confirm(`'${s.title}' 수업을 삭제할까요? 명단과 진행 기록이 모두 사라집니다.`)) { await repo.deleteSession(s.id); refresh(); } }}>삭제</button>
            </div>
          </div>
        ))}
      </div>
      <section className="danger-zone">
        <h2>내 데이터 관리</h2>
        <p className="adm-meta">내 모든 수업(명단·조·진행 정보)과 덱을 한 번에 삭제합니다. 되돌릴 수 없습니다. 수업은 만든 지 180일 후 자동 삭제되며, 처리방침은 <Link href="/privacy">여기</Link>에서 볼 수 있습니다.</p>
        <button className="btn danger" onClick={async () => {
          if (!confirm("모든 수업과 덱을 삭제할까요? 되돌릴 수 없습니다.")) return;
          if (!confirm("정말 삭제합니다. 계속할까요?")) return;
          try { await repo.deleteAllMyData(); setMsg("모든 수업과 덱을 삭제했습니다."); refresh(); } catch (e) { setMsg((e as Error).message); }
        }}>내 모든 수업·덱 삭제</button>
      </section>
    </AdminShell>
  );
}
