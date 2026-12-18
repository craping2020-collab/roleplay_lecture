"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AdminShell from "./AdminShell";
import { repo, type StoredDeck } from "@/lib/repo";
import { addPeople } from "@/lib/roster";
import { validateDeck } from "@/lib/validate";

export default function SessionCreate() {
  const sp = useSearchParams();
  const router = useRouter();
  const [decks, setDecks] = useState<StoredDeck[] | null>(null);
  const [deckId, setDeckId] = useState("");
  const d0 = new Date();
  const [title, setTitle] = useState(`${d0.getMonth() + 1}/${d0.getDate()} 압박 롤플레잉`);
  const [perPerson, setPerPerson] = useState(2);
  const [minutes, setMinutes] = useState(12);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    repo.listDecks().then((l) => {
      setDecks(l);
      const want = sp.get("deck");
      setDeckId(l.find((d) => d.id === want)?.id ?? l[0]?.id ?? "");
    });
  }, [sp]);

  const stored = decks?.find((d) => d.id === deckId);
  const blocking = useMemo(() => (stored ? validateDeck(stored.deck).filter((i) => i.level === "error") : []), [stored]);
  const people = useMemo(() => addPeople([], text), [text]);
  const tracks = stored ? [...new Set(stored.deck.cards.map((c) => c.track).filter(Boolean))] : [];

  const create = async () => {
    if (!stored) return;
    setBusy(true); setErr("");
    try {
      const s = await repo.createSession({ title: title.trim() || "수업", deck: stored.deck, perPerson, roundMinutes: minutes, participants: people.parts });
      router.push(`/admin/sessions/${s.id}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  if (decks && decks.length === 0)
    return <AdminShell title="새 수업"><p>먼저 <Link href="/admin">내 덱</Link>에서 덱을 만들거나 샘플 덱을 추가하세요.</p></AdminShell>;

  return (
    <AdminShell title="새 수업 만들기">
      <div className="stepper"><span className="on"><i>1</i>수업 설정</span><span><i>2</i>대기실 · 조 편성</span><span><i>3</i>수업 진행</span></div>
      <p className="adm-note">수업을 만들면 학생이 입력할 <b>수업 코드</b>가 생깁니다. 명단은 지금 적어도 되고, 비워 두면 학생이 코드로 들어와 직접 이름을 입력합니다.</p>

      <div className="trow">
        <label className="fld"><span className="fld-l">수업 이름</span>
          <input type="text" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="fld"><span className="fld-l">사용할 덱</span>
          <select value={deckId} onChange={(e) => setDeckId(e.target.value)}>
            {decks?.map((d) => <option key={d.id} value={d.id}>{d.deck.title} ({d.deck.cards.length}장)</option>)}
          </select>
        </label>
        <label className="fld"><span className="fld-l">1인당 수행 횟수</span>
          <select value={perPerson} onChange={(e) => setPerPerson(+e.target.value)}>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}회{n === 2 ? " (기본)" : ""}</option>)}
          </select>
        </label>
        <label className="fld"><span className="fld-l">한 라운드 시간(분) <small>교수 타이머 기본값</small></span>
          <input type="number" min={1} max={60} value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(60, +e.target.value || 12)))} />
        </label>
      </div>
      {blocking.length > 0 && <p className="adm-msg bad">이 덱에는 오류 {blocking.length}건이 있어 수업에 쓸 수 없습니다. <Link href={`/admin/decks/${deckId}`}>덱 고치기</Link></p>}

      <label className="fld"><span className="fld-l">참여자 명단 <small>선택 · 한 줄에 한 명 · &ldquo;이름, 트랙&rdquo;으로 쓰면 그 트랙 카드를 맡습니다 ({people.added}명)</small></span>
        <textarea rows={7} placeholder={"김하나, 취업\n이둘, 창업\n박셋, 프리랜서"} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {tracks.length > 0 && <p className="adm-meta">이 덱의 트랙: {tracks.join(", ")}</p>}
      {people.skipped.length > 0 && <p className="adm-meta">⚠ 겹치는 이름은 건너뜁니다: {people.skipped.join(", ")}</p>}

      <div className="adm-actions">
        <button className="btn pri" disabled={busy || !stored || blocking.length > 0} onClick={create}>{busy ? "만드는 중…" : "수업 만들기"}</button>
      </div>
      {err && <p className="adm-msg bad">{err}</p>}
    </AdminShell>
  );
}
