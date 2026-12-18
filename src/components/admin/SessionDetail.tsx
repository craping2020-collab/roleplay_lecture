"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import AdminShell from "./AdminShell";
import StatusChip from "./StatusChip";
import QrSvg from "@/components/QrSvg";
import PlayApp from "@/components/PlayApp";
import { usePoll } from "@/lib/hooks";
import { repo } from "@/lib/repo";
import type { Group, Participant, SessionFull, SessionLive } from "@/lib/model";
import * as R from "@/lib/roster";

type Draft = { participants: Participant[]; groups: Group[] };

export default function SessionDetail({ id }: { id: string }) {
  const [sess, setSess] = useState<SessionFull | null | undefined>(undefined);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const deleted = useRef(new Set<string>());
  const [msg, setMsg] = useState<{ t: "ok" | "bad"; s: string } | null>(null);
  const [addText, setAddText] = useState("");
  const [shuffle, setShuffle] = useState(true);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [origin, setOrigin] = useState("");

  const markDirty = (v: boolean) => { dirtyRef.current = v; setDirty(v); };

  // 처음 한 번: 덱 포함 전체 / 이후 3초마다 가벼운 갱신
  const loaded = useRef(false);
  usePoll(async () => {
    setOrigin(window.location.origin);
    if (!loaded.current) {
      const s = await repo.getSession(id);
      setSess(s);
      if (s) { setDraft({ participants: s.participants, groups: s.groups }); loaded.current = true; }
      return;
    }
    const live = await repo.pollSession(id);
    if (live) merge(live);
  }, 3000);

  const merge = (live: SessionLive) => {
    setSess((prev) => (prev ? { ...prev, ...live, deck: prev.deck } : prev));
    setDraft((prev) => {
      if (!prev) return prev;
      if (!dirtyRef.current) return { participants: live.participants, groups: live.groups };
      // 편집 중에는 내 수정을 지키되, 입장 상태와 새로 들어온 학생만 반영
      const byId = new Map(live.participants.map((p) => [p.id, p]));
      const known = new Set(prev.participants.map((p) => p.id));
      const participants = prev.participants.map((p) => ({ ...p, userId: byId.get(p.id)?.userId ?? p.userId }));
      for (const lp of live.participants) if (!known.has(lp.id) && !deleted.current.has(lp.id)) participants.push(lp);
      return { ...prev, participants };
    });
  };

  const perPerson = sess?.perPerson ?? 2;
  const readOnly = sess?.status !== "lobby";
  const problems = useMemo(() => (sess && draft ? R.rosterProblems(draft.participants, perPerson, sess.deck) : []), [sess, draft, perPerson]);

  if (sess === undefined) return <AdminShell><p className="adm-meta">불러오는 중…</p></AdminShell>;
  if (sess === null || !draft) return <AdminShell title="수업을 찾을 수 없습니다"><p><Link href="/admin/sessions">수업 목록으로</Link></p></AdminShell>;

  const joinUrl = `${origin}/join?code=${sess.joinCode}`;
  const joined = draft.participants.filter((p) => p.userId).length;
  const total = draft.participants.length;
  const groupIdxs = R.groupIndexes(draft.participants);
  const gcount = groupIdxs.length;

  const edit = (fn: (p: Participant[]) => Participant[]) => {
    setDraft((d) => {
      if (!d) return d;
      const parts = R.compactGroups(fn(d.participants));
      return { participants: parts, groups: R.rebuildRounds(parts, perPerson, d.groups).groups };
    });
    markDirty(true);
  };

  const run = async (fn: () => Promise<void>, ok?: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); if (ok) setMsg({ t: "ok", s: ok }); }
    catch (e) { setMsg({ t: "bad", s: (e as Error).message }); }
    setBusy(false);
  };

  const save = () => run(async () => {
    const parts = R.compactGroups(draft.participants);
    const groups = R.rebuildRounds(parts, perPerson, draft.groups).groups;
    await repo.saveRoster(id, parts, groups);
    deleted.current.clear();
    markDirty(false);
    const live = await repo.pollSession(id);
    if (live) { setSess((p) => (p ? { ...p, ...live, deck: p.deck } : p)); setDraft({ participants: live.participants, groups: live.groups }); }
  }, "저장했습니다.");

  const doAuto = () => {
    if (draft.participants.some((p) => p.groupIdx != null) && !confirm("현재 조와 카드 배정을 지우고 다시 편성할까요?")) return;
    try {
      const r = R.autoAssign(draft.participants, sess.deck, perPerson, { shuffle });
      setDraft({ participants: r.participants, groups: r.groups });
      markDirty(true);
      setMsg({ t: "ok", s: `${r.groups.length}개 조로 편성했습니다. 확인하고 ‘저장’을 눌러 주세요.` });
    } catch (e) { setMsg({ t: "bad", s: (e as Error).message }); }
  };

  const changePer = (n: number) => run(async () => {
    await repo.updateSettings(id, { perPerson: n, roundMinutes: sess.roundMinutes });
    setSess({ ...sess, perPerson: n });
    const parts = R.resizeCards(draft.participants, sess.deck, n);
    setDraft({ participants: parts, groups: R.rebuildRounds(parts, n, draft.groups).groups });
    markDirty(true);
  });

  const setStatus = (st: "running" | "closed" | "lobby", confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    run(async () => { await repo.setStatus(id, st); setSess((p) => (p ? { ...p, status: st } : p)); });
  };

  const canStart = !dirty && problems.length === 0 && sess.status === "lobby";
  const copyText = (t: string, label: string) => navigator.clipboard?.writeText(t).then(() => setMsg({ t: "ok", s: `${label}을(를) 복사했습니다.` }));

  return (
    <AdminShell>
      {/* ── 상단: 수업 요약과 상태 전환 ── */}
      <div className="ed-head">
        <Link href="/admin/sessions" className="btn sm">← 수업 목록</Link>
        <h1 className="adm-h1" style={{ margin: 0 }}>{sess.title}</h1>
        <StatusChip status={sess.status} />
      </div>

      <div className="share">
        <div className="share-code">
          <small>수업 코드</small>
          <b>{sess.joinCode}</b>
          <div className="adm-row" style={{ padding: 0, marginTop: 8 }}>
            <button className="btn sm" onClick={() => copyText(sess.joinCode, "코드")}>코드 복사</button>
            <button className="btn sm" onClick={() => copyText(joinUrl, "입장 링크")}>링크 복사</button>
          </div>
          <small className="adm-meta" style={{ display: "block", marginTop: 8 }}>학생: {origin.replace(/^https?:\/\//, "")}/join 에서 코드와 이름 입력</small>
        </div>
        <QrSvg text={joinUrl} size={132} />
        <div className="share-actions">
          <Link className="btn pri" href={`/admin/sessions/${id}/live`} target="_blank">📽 프로젝터 화면 열기</Link>
          {sess.status === "lobby" && <button className="btn" disabled={!canStart || busy} onClick={() => setStatus("running", "수업을 시작할까요?\n시작하면 명단과 조를 바꿀 수 없고, 학생 화면이 첫 라운드로 바뀝니다.")}>▶ 수업 시작</button>}
          {sess.status === "running" && <button className="btn" disabled={busy} onClick={() => setStatus("closed", "수업을 종료할까요? 학생은 더 이상 입장할 수 없습니다.")}>■ 수업 종료</button>}
          {sess.status === "closed" && <button className="btn" disabled={busy} onClick={() => setStatus("running")}>다시 열기</button>}
          {sess.status === "lobby" && !canStart && <small className="adm-meta">{dirty ? "변경 내용을 먼저 저장하세요." : problems[0]}</small>}
        </div>
      </div>

      {msg && <p className={`adm-msg ${msg.t === "bad" ? "bad" : ""}`}>{msg.s}</p>}

      {/* ── 명단과 조 ── */}
      <h2>명단 · 조 편성 <small>입장 {joined} / 명단 {total}명 · {gcount}개 조{readOnly ? " · 진행 중에는 수정할 수 없습니다" : ""}</small></h2>

      {!readOnly && (
        <div className="rost-tools">
          <label className="fld" style={{ margin: 0 }}><span className="fld-l">1인당 수행 횟수</span>
            <select value={perPerson} disabled={busy} onChange={(e) => changePer(+e.target.value)}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}회</option>)}
            </select>
          </label>
          <label className="chk"><input type="checkbox" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} /> 무작위로 섞기</label>
          <button className="btn" onClick={doAuto} disabled={busy || total < 3}>🎲 자동 편성</button>
          <button className={`btn ${dirty ? "pri" : ""}`} onClick={save} disabled={busy || !dirty}>{dirty ? "변경 저장" : "저장됨"}</button>
        </div>
      )}

      {total === 0 ? (
        <p className="adm-empty">아직 참여자가 없습니다. 학생이 수업 코드로 입장하면 여기에 나타납니다. 아래에서 이름을 미리 적어도 됩니다.</p>
      ) : (
        <div className="rost">
          <div className="rost-h"><span>이름</span><span>입장</span><span>조</span><span>맡을 카드 (수행자일 때)</span><span /></div>
          {[...draft.participants].sort((a, b) => (a.groupIdx ?? 99) - (b.groupIdx ?? 99) || a.name.localeCompare(b.name, "ko")).map((p) => (
            <div className={`rost-r ${p.groupIdx == null ? "loose" : ""}`} key={p.id}>
              <input type="text" disabled={readOnly} value={p.name} maxLength={30} onChange={(e) => edit((ps) => R.renamePerson(ps, p.id, e.target.value))} aria-label="이름" />
              <span className={`dot ${p.userId ? "on" : ""}`} title={p.userId ? "입장함" : "아직 입장 전"}>{p.userId ? "● 입장" : "○ 대기"}</span>
              <select disabled={readOnly} value={p.groupIdx ?? ""} aria-label="조"
                onChange={(e) => {
                  const v = e.target.value;
                  edit((ps) => R.movePerson(ps, p.id, v === "" ? null : v === "new" ? R.nextGroupIdx(ps) : +v));
                }}>
                <option value="">조 없음</option>
                {groupIdxs.map((g) => <option key={g} value={g}>{g + 1}조</option>)}
                <option value="new">+ 새 조</option>
              </select>
              <span className="slots">
                {Array.from({ length: perPerson }, (_, k) => (
                  <select key={k} disabled={readOnly} value={p.cardIds[k] ?? ""} aria-label={`카드 ${k + 1}`}
                    onChange={(e) => edit((ps) => R.setPersonCards(ps, p.id, Array.from({ length: perPerson }, (_, j) => (j === k ? e.target.value : p.cardIds[j] ?? "")).filter(Boolean)))}>
                    <option value="">카드 선택</option>
                    {sess.deck.cards.map((c) => <option key={c.id} value={c.id}>{c.id} {c.title}</option>)}
                  </select>
                ))}
              </span>
              {!readOnly && <button className="ib danger" aria-label="삭제" onClick={() => { deleted.current.add(p.id); edit((ps) => R.removePerson(ps, p.id)); }}>×</button>}
            </div>
          ))}
        </div>
      )}

      {!readOnly && (
        <div className="addp">
          <label className="fld"><span className="fld-l">이름 추가 <small>한 줄에 한 명 · &ldquo;이름, 트랙&rdquo;</small></span>
            <textarea rows={3} value={addText} onChange={(e) => setAddText(e.target.value)} placeholder={"지각한 학생\n결원 보충, 취업"} />
          </label>
          <button className="btn" disabled={!addText.trim()} onClick={() => {
            const r = R.addPeople(draft.participants, addText);
            if (r.added) { setDraft({ ...draft, participants: r.parts }); markDirty(true); }
            setMsg({ t: r.added ? "ok" : "bad", s: r.added ? `${r.added}명을 추가했습니다.${r.skipped.length ? ` (겹치는 이름 건너뜀: ${r.skipped.join(", ")})` : ""} 조는 ‘자동 편성’이나 조 선택으로 정해 주세요.` : "추가할 새 이름이 없습니다." });
            setAddText("");
          }}>이름 추가</button>
        </div>
      )}

      {problems.length > 0 && sess.status === "lobby" && (
        <div className="adm-warn"><b>시작 전에 확인하세요</b><ul>{problems.map((m, i) => <li key={i}>{m}</li>)}</ul></div>
      )}

      {/* ── 조별 라운드표 ── */}
      {draft.groups.some((g) => g.rounds.length) && (
        <>
          <h2>조별 라운드표 <small>한 라운드 약 {sess.roundMinutes}분 기준 · 조당 약 {Math.max(...draft.groups.map((g) => g.rounds.length)) * sess.roundMinutes}분</small></h2>
          {draft.groups.filter((g) => g.rounds.length).map((g) => {
            const ms = R.membersOf(draft.participants, g.idx);
            const nm = (pid: string) => ms.find((m) => m.id === pid)?.name ?? "?";
            return (
              <details className="subcard" key={g.idx}>
                <summary className="subcard-h" style={{ cursor: "pointer" }}>
                  <span className="gh"><span className="no">{g.idx + 1}조</span><span className="adm-meta">{ms.length}명 · {g.rounds.length}라운드</span></span>
                  <span style={{ flex: 1 }} />
                  <button className="btn sm" onClick={(e) => { e.preventDefault(); setPreview(g.idx); }}>학생 화면 미리보기</button>
                </summary>
                <div>{ms.map((m) => <span className="av" key={m.id}><i>{m.name.slice(0, 1)}</i>{m.name}</span>)}</div>
                <div className="tbl rt"><table>
                  <thead><tr><th></th>{sess.deck.roles.map((r, k) => <th key={k}><span className="rd" style={{ background: r.color }} />{r.name}</th>)}<th>카드</th></tr></thead>
                  <tbody>{g.rounds.map((r) => (
                    <tr key={r.index}><td>{r.index + 1}R</td><td>{nm(r.performer)}</td><td>{nm(r.presser)}</td><td>{r.observers.map(nm).join("·")}</td><td>{r.cardId}</td></tr>
                  ))}</tbody>
                </table></div>
              </details>
            );
          })}
        </>
      )}

      {preview != null && (() => {
        const g = draft.groups.find((x) => x.idx === preview);
        const ms = R.membersOf(draft.participants, preview);
        if (!g || !g.rounds.length) return null;
        return (
          <div className="overlay">
            <div className="overlay-bar"><b>미리보기 · {preview + 1}조 (실제 기록은 저장되지 않습니다)</b><button className="btn sm" onClick={() => setPreview(null)}>닫기</button></div>
            <div className="overlay-body">
              <PlayApp deck={sess.deck} members={ms.map((m) => ({ id: m.id, name: m.name, cardIds: m.cardIds }))} rounds={g.rounds} storageKey={`preview:${id}:${preview}`} />
            </div>
          </div>
        );
      })()}
    </AdminShell>
  );
}
