"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { repo, type StoredDeck } from "@/lib/repo";
import { blankDeck, parseDeckJson, sampleDeck } from "@/lib/store";
import { validateDeck } from "@/lib/validate";

export default function AdminHome() {
  const [decks, setDecks] = useState<StoredDeck[] | null>(null);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const refresh = () => { repo.listDecks().then(setDecks).catch((e) => setMsg(`불러오기 실패: ${(e as Error).message}`)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(refresh, []);

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try { await repo.createDeck(parseDeckJson(await f.text())); setMsg(`'${f.name}'을 가져왔습니다.`); refresh(); }
    catch (e) { setMsg(`가져오기 실패: ${(e as Error).message}`); }
    if (file.current) file.current.value = "";
  };
  const exportDeck = (d: StoredDeck) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d.deck, null, 1)], { type: "application/json" }));
    a.download = `${d.deck.title || "deck"}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <AdminShell title="내 덱">
      <p className="adm-note">덱은 카드(상황·질문·반응 대본)의 묶음입니다. {repo.mode === "local" ? "지금은 체험 모드라 이 브라우저에만 저장됩니다. " : "계정에 저장됩니다. "}다른 곳으로 옮기려면 내보내기(JSON)를 쓰세요.</p>
      <div className="adm-actions">
        <button className="btn pri" onClick={async () => { await repo.createDeck(sampleDeck()); refresh(); }}>샘플 덱 추가 (취업·창업·프리랜서 6장)</button>
        <button className="btn" onClick={async () => { await repo.createDeck(blankDeck()); refresh(); }}>빈 덱 만들기</button>
        <button className="btn" onClick={() => file.current?.click()}>JSON 가져오기</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      </div>
      {msg && <p className="adm-msg">{msg}</p>}
      {decks && decks.length === 0 && <p className="adm-empty">아직 덱이 없습니다. 샘플 덱으로 시작해 보세요.</p>}
      <div className="adm-cards">
        {decks?.map((d) => {
          const errs = validateDeck(d.deck).filter((i) => i.level === "error").length;
          return (
            <div className="adm-card" key={d.id}>
              <div className="dk-top">{d.deck.roles.map((r, i) => <i key={i} style={{ background: r.color }} />)}</div>
              <div className="dk-body">
                <div className="dk-count"><b>{d.deck.cards.length}</b><span>장의 카드</span></div>
                <Link href={`/admin/decks/${d.id}`} className="adm-card-t">{d.deck.title || "(제목 없음)"}</Link>
                <div className="dk-tracks">{[...new Set(d.deck.cards.map((c) => c.track).filter(Boolean))].map((t) => <span key={t}>{t}</span>)}</div>
                <div className="adm-meta">수정 {new Date(d.updatedAt).toLocaleDateString("ko-KR")}{errs ? ` · ⚠ 오류 ${errs}건` : " · 점검 통과"}</div>
              </div>
              <div className="adm-row">
                <Link className="btn sm pri" href={`/admin/session?deck=${d.id}`}>수업 만들기</Link>
                <Link className="btn sm" href={`/admin/decks/${d.id}`}>편집</Link>
                <button className="btn sm" onClick={() => exportDeck(d)}>내보내기</button>
                <button className="btn sm" onClick={async () => { await repo.createDeck({ ...structuredClone(d.deck), title: `${d.deck.title} (복사)` }); refresh(); }}>복제</button>
                <button className="btn sm danger" onClick={async () => { if (confirm(`'${d.deck.title}' 덱을 삭제할까요?`)) { await repo.deleteDeck(d.id); refresh(); } }}>삭제</button>
              </div>
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
