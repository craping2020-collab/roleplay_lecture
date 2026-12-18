"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { repo, type AuthUser } from "@/lib/repo";

function Login() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    try { await repo.signInWithEmail(email.trim()); setState("sent"); }
    catch (x) { setErr((x as Error).message); setState("error"); }
  };
  return (
    <div className="login">
      <h1 className="adm-h1">교수 로그인</h1>
      {state === "sent" ? (
        <p className="adm-msg">📬 <b>{email}</b> 로 로그인 링크를 보냈습니다. 메일의 링크를 누르면 이 화면으로 돌아옵니다.</p>
      ) : (
        <form onSubmit={send}>
          <p className="adm-note">이메일 주소를 입력하면 로그인 링크를 보내 드립니다. 비밀번호는 필요 없습니다.</p>
          <label className="fld"><span className="fld-l">이메일</span>
            <input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="professor@university.ac.kr" style={{ font: "inherit", padding: "10px 12px", border: "2px solid var(--edge)", borderRadius: 12, background: "var(--card)", color: "var(--ink)" }} />
          </label>
          <button className="btn pri" disabled={state === "sending"}>{state === "sending" ? "보내는 중…" : "로그인 링크 받기"}</button>
          {state === "error" && <p className="adm-msg bad">{err}</p>}
        </form>
      )}
    </div>
  );
}

export default function AdminShell({ children, title, bare }: { children: React.ReactNode; title?: string; bare?: boolean }) {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);
  useEffect(() => { repo.currentUser().then(setUser).catch(() => setUser(null)); }, []);

  return (
    <div className="adm">
      {!bare && (
        <div className="adm-top">
          <div className="adm-in">
            <Link href="/admin" className="adm-brand"><i />압박 롤플레잉 <small>교수</small></Link>
            <div className="adm-links">
              <Link href="/admin">내 덱</Link>
              <Link href="/admin/sessions">수업</Link>
              <Link href="/admin/session" className="adm-new">+ 새 수업</Link>
              {user && (repo.mode === "local"
                ? <span className="modechip" title="서버에 연결되지 않은 체험 모드입니다. 이 브라우저 안에만 저장됩니다.">체험 모드</span>
                : <button className="adm-out" onClick={async () => { await repo.signOut(); setUser(null); }}>{user.email} · 로그아웃</button>)}
            </div>
          </div>
        </div>
      )}
      <div className={bare ? "" : "adm-in adm-body"}>
        {user === undefined ? <p className="adm-meta">불러오는 중…</p>
          : user === null ? <Login />
          : (<>{title && <h1 className="adm-h1">{title}</h1>}{children}</>)}
      </div>
    </div>
  );
}
