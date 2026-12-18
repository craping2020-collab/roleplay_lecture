"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import PlayApp from "@/components/PlayApp";
import { usePoll } from "@/lib/hooks";
import { repo } from "@/lib/repo";
import type { SessionFull, SessionLive } from "@/lib/model";

/** 학생이 수업 중에 보는 화면: 대기 → (교수가 연 라운드를 따라가는) 플레이 → 종료 */
export default function ClassPlay({ id }: { id: string }) {
  const [sess, setSess] = useState<SessionFull | null | undefined>(undefined);
  const [uid, setUid] = useState<string | null>(null);
  const loaded = useRef(false);

  usePoll(async () => {
    if (!loaded.current) {
      setUid(await repo.myId());
      const s = await repo.getSession(id);
      setSess(s);
      if (s) loaded.current = true;
      return;
    }
    const live: SessionLive | null = await repo.pollSession(id);
    if (live) setSess((p) => (p ? { ...p, ...live, deck: p.deck } : p));
  }, 2500);

  const me = useMemo(() => sess?.participants.find((p) => p.userId && p.userId === uid), [sess, uid]);

  if (sess === undefined) return <Center><p className="adm-meta">불러오는 중…</p></Center>;
  if (sess === null || !me)
    return (
      <Center>
        <h1>이 수업에 입장하지 않았어요</h1>
        <p className="adm-meta">수업 코드와 이름을 입력해 먼저 입장해 주세요.</p>
        <Link className="btn pri" href="/join">입장 화면으로</Link>
      </Center>
    );

  const group = me.groupIdx != null ? sess.groups.find((g) => g.idx === me.groupIdx) : undefined;
  const mates = me.groupIdx != null ? sess.participants.filter((p) => p.groupIdx === me.groupIdx) : [];

  if (sess.status === "closed")
    return (
      <Center>
        <span className="eyebrow">수업 종료</span>
        <h1>수고하셨습니다 👏</h1>
        <p className="adm-meta">오늘 연습한 내용을 떠올리며, 다음 압박 상황에서 &lsquo;멈춤 → 결론 먼저&rsquo;부터 써 보세요.</p>
      </Center>
    );

  if (sess.status === "lobby" || !group || group.rounds.length === 0)
    return (
      <Center>
        <span className="eyebrow">대기 중</span>
        <h1>{me.name}님, 입장했어요</h1>
        <p className="adm-meta">{sess.title}</p>
        <div className="wait-card">
          {group
            ? <><b>{me.groupIdx! + 1}조</b><div>{mates.map((m) => <span key={m.id} className={`av ${m.id === me.id ? "me" : ""}`}><i>{m.name.slice(0, 1)}</i>{m.name}</span>)}</div></>
            : <b>아직 조가 정해지지 않았어요</b>}
        </div>
        <p className="adm-meta">교수님이 수업을 시작하면 이 화면이 자동으로 바뀝니다. 화면을 닫지 마세요.</p>
        <p className="adm-meta">현재 입장 {sess.participants.filter((p) => p.userId).length}명</p>
      </Center>
    );

  return (
    <PlayApp
      deck={sess.deck}
      members={mates.map((m) => ({ id: m.id, name: m.name, cardIds: m.cardIds }))}
      rounds={group.rounds}
      storageKey={`play:${id}:${me.id}`}
      fixedMeId={me.id}
      lockedRound={group.currentRound}
      deadline={sess.roundDeadline}
    />
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="lp joinpage"><div className="joincard center">{children}</div></div>;
}
