"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ERROR_TEXT, RepoError, repo } from "@/lib/repo";
import { normalizeCode } from "@/lib/model";
import { RETENTION_DAYS } from "@/lib/site";

const LAST = "rp2:last-session";

export default function JoinForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [last, setLast] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    setCode(normalizeCode(sp.get("code") ?? ""));
    try { const v = localStorage.getItem(LAST); if (v) setLast(JSON.parse(v)); } catch {}
  }, [sp]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const r = await repo.join(code, name);
      try { localStorage.setItem(LAST, JSON.stringify({ id: r.sessionId, name: name.trim() })); } catch {}
      router.push(`/play/${r.sessionId}`);
    } catch (x) {
      setErr(x instanceof RepoError ? ERROR_TEXT[x.code] ?? x.message : ERROR_TEXT.unknown);
      setBusy(false);
    }
  };

  return (
    <div className="lp joinpage">
      <Link href="/" className="logo"><i />압박 롤플레잉</Link>
      <form className="joincard" onSubmit={submit}>
        <span className="eyebrow">수업 입장</span>
        <h1>코드와 이름을<br />입력하세요</h1>
        <label className="fld"><span className="fld-l">수업 코드</span>
          <input className="codein" type="text" inputMode="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false}
            maxLength={10} value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} placeholder="예: K7MQ2X" />
        </label>
        <label className="fld"><span className="fld-l">내 이름 <small>교수님 명단과 같게</small></span>
          <input type="text" autoComplete="name" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="홍길동" />
        </label>
        <button className="next" style={{ background: "var(--ink)", marginTop: 8 }} disabled={busy || code.length < 4 || !name.trim()}>{busy ? "입장 중…" : "입장하기 →"}</button>
        <p className="adm-meta" style={{ marginTop: 12 }}>이름은 수업 진행에만 쓰이고 {RETENTION_DAYS}일 뒤 삭제됩니다. 별명도 괜찮아요. <Link href="/privacy">개인정보 처리방침</Link></p>
        {err && <p className="adm-msg bad" role="alert">{err}</p>}
        {last && <p className="adm-meta" style={{ marginTop: 14 }}>이전에 참여한 수업이 있나요? <Link href={`/play/${last.id}`}>{last.name}(으)로 이어서 보기</Link></p>}
      </form>
    </div>
  );
}
