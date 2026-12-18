"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import AdminShell from "./AdminShell";
import StatusChip from "./StatusChip";
import QrSvg from "@/components/QrSvg";
import { fmtClock, useCountdown, usePoll } from "@/lib/hooks";
import { repo } from "@/lib/repo";
import type { SessionFull, SessionLive as Live } from "@/lib/model";
import * as R from "@/lib/roster";

/** 빔 프로젝터용 진행 화면: 대기실(코드·QR·입장 현황) → 라운드 진행(전체 타이머·조별 현황) */
export default function SessionLive({ id }: { id: string }) {
  const [sess, setSess] = useState<SessionFull | null | undefined>(undefined);
  const loaded = useRef(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [autoTimer, setAutoTimer] = useState(true);
  const [origin, setOrigin] = useState("");

  usePoll(async () => {
    setOrigin(window.location.origin);
    if (!loaded.current) {
      const s = await repo.getSession(id);
      setSess(s);
      if (s) loaded.current = true;
      return;
    }
    const live: Live | null = await repo.pollSession(id);
    if (live) setSess((p) => (p ? { ...p, ...live, deck: p.deck } : p));
  }, 2000);

  const left = useCountdown(sess?.roundDeadline ?? null);
  const problems = useMemo(() => (sess ? R.rosterProblems(sess.participants, sess.perPerson, sess.deck) : []), [sess]);

  if (sess === undefined) return <AdminShell bare><p className="adm-meta" style={{ padding: 24 }}>불러오는 중…</p></AdminShell>;
  if (sess === null) return <AdminShell bare><p style={{ padding: 24 }}>수업을 찾을 수 없습니다. <Link href="/admin/sessions">수업 목록</Link></p></AdminShell>;

  const joinUrl = `${origin}/join?code=${sess.joinCode}`;
  const joined = sess.participants.filter((p) => p.userId);
  const nameOf = (pid: string) => sess.participants.find((p) => p.id === pid)?.name ?? "?";
  const [rPerf, rPress, rObs] = sess.deck.roles;
  const act = async (fn: () => Promise<void>) => {
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  const deadlineIn = (sec: number) => new Date(Date.now() + sec * 1000).toISOString();
  const startTimer = () => act(async () => {
    const iso = deadlineIn(sess.roundMinutes * 60);
    await repo.setDeadline(id, iso);
    setSess((p) => (p ? { ...p, roundDeadline: iso } : p));
  });
  const addMinute = () => act(async () => {
    const base = sess.roundDeadline && Date.parse(sess.roundDeadline) > Date.now() ? Date.parse(sess.roundDeadline) : Date.now();
    const iso = new Date(base + 60000).toISOString();
    await repo.setDeadline(id, iso);
    setSess((p) => (p ? { ...p, roundDeadline: iso } : p));
  });
  const stopTimer = () => act(async () => { await repo.setDeadline(id, null); setSess((p) => (p ? { ...p, roundDeadline: null } : p)); });

  const move = (idxs: number[] | "all", delta: 1 | -1) => act(async () => {
    const targets = sess.groups.filter((g) => g.rounds.length && (idxs === "all" || idxs.includes(g.idx)));
    const updates = targets.map((g) => ({ idx: g.idx, round: Math.max(0, Math.min(g.rounds.length - 1, g.currentRound + delta)) }));
    await repo.setRounds(id, updates);
    setSess((p) => (p ? { ...p, groups: p.groups.map((g) => { const u = updates.find((x) => x.idx === g.idx); return u ? { ...g, currentRound: u.round } : g; }) } : p));
    if (idxs === "all" && autoTimer) await startTimer();
  });

  const maxRounds = Math.max(0, ...sess.groups.map((g) => g.rounds.length));
  const curMax = Math.max(0, ...sess.groups.map((g) => g.currentRound));
  const allLast = sess.groups.every((g) => g.currentRound >= g.rounds.length - 1);
  const allFirst = sess.groups.every((g) => g.currentRound <= 0);

  return (
    <AdminShell bare>
      <div className="live">
        <div className="live-top">
          <Link href={`/admin/sessions/${id}`} className="btn sm">← 관리 화면</Link>
          <b className="live-title">{sess.title}</b>
          <StatusChip status={sess.status} />
          <span style={{ flex: 1 }} />
          <span className="live-code">코드 <b>{sess.joinCode}</b></span>
        </div>
        {err && <p className="adm-msg bad">{err}</p>}

        {/* ───── 대기실 ───── */}
        {sess.status === "lobby" && (
          <div className="live-lobby">
            <div className="live-join">
              <small>학생은 휴대폰으로 접속해 코드를 입력하세요</small>
              <div className="live-url">{origin.replace(/^https?:\/\//, "")}/join</div>
              <div className="live-bigcode">{sess.joinCode}</div>
              <QrSvg text={joinUrl} size={240} />
            </div>
            <div className="live-who">
              <h2>입장 현황 <b>{joined.length}</b><small> / 명단 {sess.participants.length}명</small></h2>
              <div className="live-names">
                {sess.participants.length === 0 && <span className="adm-meta">학생이 입장하면 이름이 여기에 나타납니다.</span>}
                {[...sess.participants].sort((a, b) => Number(!!b.userId) - Number(!!a.userId) || a.name.localeCompare(b.name, "ko")).map((p) => (
                  <span key={p.id} className={`nm ${p.userId ? "on" : ""}`}><i>{p.name.slice(0, 1)}</i>{p.name}</span>
                ))}
              </div>
              <div className="adm-actions">
                <button className="btn pri big" disabled={busy || problems.length > 0} onClick={() => act(async () => { await repo.setStatus(id, "running"); setSess((p) => (p ? { ...p, status: "running" } : p)); })}>▶ 수업 시작</button>
                <Link className="btn" href={`/admin/sessions/${id}`}>명단·조 편집</Link>
              </div>
              {problems.length > 0 && <div className="adm-warn"><b>시작 전에 조 편성을 마쳐 주세요</b><ul>{problems.slice(0, 4).map((m, i) => <li key={i}>{m}</li>)}</ul></div>}
            </div>
          </div>
        )}

        {/* ───── 진행 중 ───── */}
        {sess.status === "running" && (
          <>
            <div className="live-bar">
              <div className="live-round"><small>전체 진행</small><b>라운드 {curMax + 1}</b><span>/ {maxRounds}</span></div>
              <div className={`live-clock ${left === null ? "idle" : left === 0 ? "end" : left <= 60 ? "warn" : ""}`}>
                {left === null ? <span className="idle">타이머 꺼짐</span> : left === 0 ? "시간 종료" : fmtClock(left)}
              </div>
              <div className="live-ctl">
                <button className="btn" disabled={busy || allFirst} onClick={() => move("all", -1)}>◀ 이전</button>
                <button className="btn pri big" disabled={busy || allLast} onClick={() => move("all", 1)}>{allLast ? "마지막 라운드" : "다음 라운드 ▶"}</button>
                <button className="btn" disabled={busy} onClick={startTimer}>⏱ {sess.roundMinutes}분 시작</button>
                <button className="btn" disabled={busy} onClick={addMinute}>+1분</button>
                <button className="btn" disabled={busy || left === null} onClick={stopTimer}>정지</button>
                <label className="chk"><input type="checkbox" checked={autoTimer} onChange={(e) => setAutoTimer(e.target.checked)} /> 다음 라운드 때 타이머 자동 시작</label>
              </div>
            </div>

            <div className="live-groups">
              {sess.groups.map((g) => {
                const r = g.rounds[g.currentRound];
                const card = r ? sess.deck.cards.find((c) => c.id === r.cardId) : undefined;
                const here = sess.participants.filter((p) => p.groupIdx === g.idx);
                const on = here.filter((p) => p.userId).length;
                return (
                  <div className="lg" key={g.idx}>
                    <div className="lg-h">
                      <b>{g.idx + 1}조</b>
                      <span className="adm-meta">입장 {on}/{here.length}</span>
                      <span style={{ flex: 1 }} />
                      <button className="ib" disabled={busy || g.currentRound <= 0} onClick={() => move([g.idx], -1)} aria-label="이 조 이전 라운드">◀</button>
                      <span className="lg-r">R{g.currentRound + 1}/{g.rounds.length}</span>
                      <button className="ib" disabled={busy || g.currentRound >= g.rounds.length - 1} onClick={() => move([g.idx], 1)} aria-label="이 조 다음 라운드">▶</button>
                    </div>
                    {r ? (
                      <>
                        <div className="lg-prog">{g.rounds.map((_, i) => <i key={i} className={i < g.currentRound ? "done" : i === g.currentRound ? "now" : ""} />)}</div>
                        <div className="lg-roles">
                          <div><span className="rd" style={{ background: rPerf.color }} />{rPerf.name}<b>{nameOf(r.performer)}</b></div>
                          <div><span className="rd" style={{ background: rPress.color }} />{rPress.name}<b>{nameOf(r.presser)}</b></div>
                          <div><span className="rd" style={{ background: rObs.color }} />{rObs.name}<b>{r.observers.map(nameOf).join(" · ")}</b></div>
                        </div>
                        <div className="lg-card">{card ? `${card.id} · ${card.title}` : r.cardId}</div>
                      </>
                    ) : <p className="adm-meta">라운드표가 없습니다. 관리 화면에서 편성을 확인하세요.</p>}
                  </div>
                );
              })}
            </div>
            <div className="adm-actions" style={{ justifyContent: "flex-end" }}>
              <button className="btn" disabled={busy} onClick={() => { if (confirm("수업을 종료할까요?")) act(async () => { await repo.setStatus(id, "closed"); setSess((p) => (p ? { ...p, status: "closed" } : p)); }); }}>■ 수업 종료</button>
            </div>
          </>
        )}

        {/* ───── 종료 ───── */}
        {sess.status === "closed" && (
          <div className="live-end">
            <h2>수고하셨습니다 👏</h2>
            <p>수업이 종료되었습니다. 관찰자 기록은 각자의 휴대폰에만 남아 있습니다.</p>
            <div className="adm-actions" style={{ justifyContent: "center" }}>
              <button className="btn" disabled={busy} onClick={() => act(async () => { await repo.setStatus(id, "running"); setSess((p) => (p ? { ...p, status: "running" } : p)); })}>다시 열기</button>
              <Link className="btn" href="/admin/sessions">수업 목록</Link>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
