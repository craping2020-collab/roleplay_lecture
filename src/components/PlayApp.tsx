"use client";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Card, Deck, Member, Question, Round } from "@/lib/types";
import { roleOf } from "@/lib/rotation";
import { fmtClock, useCountdown } from "@/lib/hooks";

type Props = {
  deck: Deck;
  members: Member[];
  rounds: Round[];
  storageKey: string; // 기록 저장 키(수업/조별로 구분)
  fixedMeId?: string; // 실제 수업: 입장한 참여자. 없으면(데모) 이름 선택 화면
  lockedRound?: number; // 실제 수업: 교수가 연 라운드. 있으면 학생은 라운드를 직접 넘길 수 없다
  deadline?: string | null; // 교수 타이머 종료 시각(ISO)
};

type Mark = "o" | "t" | "x";
type Pass = 1 | 2;
type Rec = { 1: { q: Record<number, Mark>; i: Record<number, Mark> }; 2: { q: Record<number, Mark>; i: Record<number, Mark> }; pick: Partial<Record<Pass, { g?: number; b?: number; s?: number }>> };
const emptyRec = (): Rec => ({ 1: { q: {}, i: {} }, 2: { q: {}, i: {} }, pick: {} });

function useStored<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(init);
  useEffect(() => {
    try { const s = localStorage.getItem(key); if (s != null) setV(JSON.parse(s)); } catch {}
  }, [key]);
  const set = useCallback((n: T) => {
    setV(n);
    try { localStorage.setItem(key, JSON.stringify(n)); } catch {}
  }, [key]);
  return [v, set];
}

const Fmt = ({ s }: { s: string }) => (
  <>
    {s.split("\n").map((line, li) => (
      <Fragment key={li}>
        {li > 0 && <br />}
        {line.split(/(\[돌발\])/).map((p, i) => (p === "[돌발]" ? <span key={i} className="db">돌발</span> : p))}
      </Fragment>
    ))}
  </>
);

const KV = ({ rows }: { rows: [string, string][] }) => (
  <div className="kv">{rows.map(([k, v]) => (<Fragment key={k}><b>{k}</b><div><Fmt s={v} /></div></Fragment>))}</div>
);

const DataList = ({ card }: { card: Card }) => (
  <div className="list">
    {card.data.map(([k, v]) => (
      <div key={k}><span>{k}</span><span className={v.includes("약점") ? "weak" : ""}><Fmt s={v} /></span></div>
    ))}
  </div>
);

const Gloss = ({ card }: { card: Card }) =>
  card.glossary.length ? (
    <div className="gloss"><b>용어 풀이</b>{card.glossary.map(([a, b]) => (<p key={a}><span>{a}</span>{b}</p>))}</div>
  ) : null;

type Q = { n: number; must: boolean; q: Question; short: string };
function qlist(c: Card): Q[] {
  const out: Q[] = [];
  c.flow.forEach((s) => s.qs.forEach((q) => {
    const raw = q.say.replace(/\s*\[돌발\]/g, "");
    const short = raw.startsWith("앞에서") ? raw.split("\n").join(" / ") : raw.replace(/^"|"$/g, "");
    out.push({ n: s.n, must: q.must, q, short });
  }));
  return out;
}

export default function PlayApp({ deck, members, rounds, storageKey, fixedMeId, lockedRound, deadline }: Props) {
  const [meStored, setMe] = useStored<string | null>(`${storageKey}:me`, null);
  const me = fixedMeId ?? meStored;
  const [roundIdx, setRoundIdx] = useStored<number>(`${storageKey}:round`, 0);
  const [tab, setTab] = useState<"play" | "guide" | "tech">("play");
  const locked = lockedRound != null;
  const ri = Math.max(0, Math.min(locked ? (lockedRound as number) : roundIdx, rounds.length - 1));
  const left = useCountdown(deadline ?? null);
  useEffect(() => { if (locked) window.scrollTo(0, 0); }, [ri, locked]);
  const round = rounds[ri];
  const card = deck.cards.find((c) => c.id === round.cardId)!;
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? "?";
  const role = me ? roleOf(round, me) : 0;

  const goRound = (i: number) => { if (locked) return; setRoundIdx(i); window.scrollTo(0, 0); };

  return (
    <>
      <header><div className="wrap">
        <div className="hrow">
          <h1>{deck.title.length > 18 ? "압박 롤플레잉" : deck.title}</h1>
          {!fixedMeId && (
            <div className="seg">
              {members.map((m) => (
                <button key={m.id} className={`chip ${m.id === me ? "on" : ""}`} onClick={() => setMe(m.id)}>{m.name}</button>
              ))}
            </div>
          )}
        </div>
        {me && locked && (
          <div className="rprog">
            <div className="rprog-t"><b>라운드 {ri + 1}<small> / {rounds.length}</small></b>
              <span>{ri < rounds.length - 1 ? <>다음 · <i style={{ background: deck.roles[roleOf(rounds[ri + 1], me)].color }} />{deck.roles[roleOf(rounds[ri + 1], me)].name}</> : "마지막 라운드"}</span></div>
            <div className="rprog-b">{rounds.map((r, i) => <i key={i} className={i < ri ? "done" : i === ri ? "now" : ""} style={i === ri ? { background: deck.roles[roleOf(r, me)].color } : undefined} />)}</div>
          </div>
        )}
        {me && !locked && (
          <div className="hrow" style={{ paddingTop: 0 }}><div className="seg" id="rounds">
            {rounds.map((r, i) => (
              <button key={i} disabled={locked && i !== ri} className={`chip ${i === ri ? "on" : ""}`} style={{ ["--dot" as string]: deck.roles[roleOf(r, me)].color }} onClick={() => goRound(i)}>
                {i + 1}R {deck.roles[roleOf(r, me)].name}
              </button>
            ))}
          </div></div>
        )}
      </div></header>

      <main className="wrap" id="main">
        {left !== null && tab === "play" && (
          <div className={`dlbar ${left === 0 ? "end" : left <= 60 ? "warn" : ""}`}>
            ⏱ 교수 타이머 <b>{left === 0 ? "시간 종료" : fmtClock(left)}</b>
          </div>
        )}
        {tab === "play" && (me == null ? (
          <div className="pick">
            <h2>내 이름을 누르세요</h2>
            <p className="small">한 번만 누르면 이 휴대폰에 기억됩니다.</p>
            {members.map((m) => (
              <button key={m.id} onClick={() => setMe(m.id)}><b>{m.name}</b><span>{m.cardIds.length}장 담당</span></button>
            ))}
          </div>
        ) : (
          <div style={{ ["--rc" as string]: deck.roles[role].color }}>
            <Badge deck={deck} meId={me} me={nameOf(me)} role={role} card={card} round={round} ri={ri} total={rounds.length} nameOf={nameOf} />
            {role === 0 && <PerformerView deck={deck} card={card} />}
            {role === 1 && <PresserView deck={deck} card={card} />}
            {role === 2 && <ObserverView key={ri} deck={deck} card={card} storageKey={`${storageKey}:rec:${ri}`} />}
            {locked
              ? <div className="next done">{ri < rounds.length - 1 ? "다음 라운드는 교수님이 열어 줍니다" : "마지막 라운드입니다 · 교수님 안내를 기다려 주세요"}</div>
              : ri < rounds.length - 1
                ? <button className="next" onClick={() => goRound(ri + 1)}>다음 라운드 → {ri + 2}R {deck.roles[roleOf(rounds[ri + 1], me)].name}</button>
                : <div className="next done">마지막 라운드입니다 · 조별 마무리로 넘어가세요</div>}
          </div>
        ))}
        {tab === "guide" && <Guide deck={deck} rounds={rounds} nameOf={nameOf} />}
        {tab === "tech" && <Tech deck={deck} />}
      </main>

      <nav><div className="wrap">
        {([["play", "플레이"], ["guide", "진행 안내"], ["tech", "대처 기술"]] as const).map(([k, l]) => (
          <button key={k} className={tab === k ? "on" : ""} onClick={() => { setTab(k); window.scrollTo(0, 0); }}>{l}</button>
        ))}
      </div></nav>
    </>
  );
}

function Badge({ deck, meId, me, role, card, round, ri, total, nameOf }: { deck: Deck; meId: string; me: string; role: 0 | 1 | 2; card: Card; round: Round; ri: number; total: number; nameOf: (id: string) => string }) {
  const people = [
    { id: round.performer, role: 0 },
    { id: round.presser, role: 1 },
    ...round.observers.map((id) => ({ id, role: 2 })),
  ];
  return (
    <div className="badge" style={{ background: deck.roles[role].color }}>
      <div className="who">{me} · {ri + 1} / {total} 라운드</div>
      <div className="role">{deck.roles[role].name}</div>
      <div className="card">{card.id} · {card.track} · {card.title}</div>
      <div className="note">
        {people.map((p) => (
          <span key={p.id} className={p.id === meId ? "me" : ""}>
            <i>{nameOf(p.id).slice(0, 1)}</i>{deck.roles[p.role].name} {nameOf(p.id)}
          </span>
        ))}
      </div>
    </div>
  );
}

const StepHead = ({ n, title, sub }: { n: number; title: string; sub?: string }) => (
  <div className="sh"><span className="sh-n">STEP {n}</span><h2>{title}</h2>{sub && <p className="sh-s">{sub}</p>}</div>
);

const Sit = ({ rows }: { rows: [string, string, string, boolean?][] }) => (
  <div className="sit">
    {rows.map(([ic, label, text, hot]) => (
      <div key={label} className={hot ? "mission" : ""}><i>{ic}</i><b>{label}</b><span>{text}</span></div>
    ))}
  </div>
);

function PerformerView({ deck, card }: { deck: Deck; card: Card }) {
  return (
    <>
      <StepHead n={1} title="이번 라운드 상황" />
      <Sit rows={[["📍", "상황", card.short], ["🙋", "나", card.me], ["🎭", "상대", card.opp], ["🎯", "미션", card.goal, true]]} />

      <StepHead n={2} title="예상되는 압박" sub="이런 말이 올 수 있어요. 갈수록 세집니다." />
      <div className="lv-list">
        {card.pressures.map(([tag, text], i) => (
          <div className={`lv lv${Math.min(i + 1, 3)}`} key={i}>
            <div className="lv-h"><span className="lv-t">{tag}</span><span className="lv-f" aria-hidden>{"🔥".repeat(Math.min(i + 1, 3))}</span></div>
            <div className="lv-q"><Fmt s={text} /></div>
          </div>
        ))}
      </div>

      <StepHead n={3} title="대응 팁" sub="이렇게 말해 보세요. 예시이니 내 말로 바꿔도 됩니다." />
      <div className="tips2">
        {card.tips.map(([t, say], i) => (
          <div className="tip2" key={i}><span className="tip-n">TIP {i + 1}</span><b>{t}</b><p><Fmt s={say} /></p></div>
        ))}
      </div>
      {card.techs.length > 0 && (
        <div className="chiprow"><b>쓸 기술</b>{card.techs.map((n) => <span className="tech" key={n}>{n}</span>)}</div>
      )}
      {card.dont && (
        <div className="chiprow bad"><b>🚫 피하기</b>{card.dont.split(" · ").map((d) => <span className="avoid" key={d}>{d}</span>)}</div>
      )}
      <details className="prepbox"><summary>📎 {card.data_title} 보기</summary><DataList card={card} /><Gloss card={card} /></details>
      <p className="stop">힘들면 언제든 '정지'라고 말하세요. 압박자는 즉시 멈춥니다.</p>
    </>
  );
}

function PresserView({ deck, card }: { deck: Deck; card: Card }) {
  const repLab = { good: "○ 잘 답하면", bad: "△ 흔들리면", etc: "▷ 그 밖에", next: "→" } as const;
  const Rep = ({ r }: { r: Question["reps"][number] }) => (
    <div className={`rep ${r.k}`}><small>{repLab[r.k]} · {r.cond}</small><Fmt s={r.reply} /></div>
  );
  const Qc = ({ q }: { q: Question }) => {
    const etc = q.reps.filter((r) => r.k === "etc");
    return (
      <div className="qc">
        <span className={`tag ${q.must ? "must" : ""}`}>{q.must ? "★ 필수" : "선택"}</span>
        <div className="say"><Fmt s={q.say} /></div>
        {q.reps.filter((r) => r.k !== "etc").map((r, i) => <Rep key={i} r={r} />)}
        {etc.length > 0 && <details className="opt"><summary>그 밖의 반응</summary>{etc.map((r, i) => <Rep key={i} r={r} />)}</details>}
      </div>
    );
  };
  return (
    <>
      <div className="big">★ 질문만 읽어도 충분합니다</div>

      <StepHead n={1} title="이번 라운드 상황" />
      <Sit rows={[["📍", "상황", card.short], ["🙋", "수행자", card.me], ["🎭", "나", card.opp], ["🎯", "미션", card.p_goal, true]]} />
      <details className="prepbox"><summary>📎 수행자 자료 미리 보기</summary><DataList card={card} /><Gloss card={card} /></details>

      <StepHead n={2} title="압박 질문" sub="단계가 올라갈수록 세게. ★ 필수만 읽어도 충분해요." />
      <div className="jump">{card.flow.map((s) => (
        <button key={s.n} onClick={() => document.getElementById(`st${s.n}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          LV{s.n}<small>{s.time}</small>
        </button>
      ))}</div>
      {card.flow.map((s) => {
        const must = s.qs.filter((q) => q.must), opt = s.qs.filter((q) => !q.must);
        return (
          <section className="stg2" id={`st${s.n}`} key={s.n}>
            <h3 className="stg-h">{s.name} <small>{s.time}</small></h3>
            {s.act && <p className="act">🎬 연기: <Fmt s={s.act} /></p>}
            {must.map((q, i) => <Qc key={i} q={q} />)}
            {opt.length > 0 && <details className="opt"><summary>선택 질문 {opt.length}개 (시간이 남으면)</summary>{opt.map((q, i) => <Qc key={i} q={q} />)}</details>}
          </section>
        );
      })}

      <StepHead n={3} title="지킬 선 · 끝내기" />
      <p className="ban">🚫 금지: {card.p_ban}</p>
      <div className="ans"><b>정지</b><p>'정지'가 들리면 즉시 멈추고 이유를 묻지 않습니다.</p></div>
      <div className="ans"><b>압박 해제</b><p><Fmt s={card.release} /></p></div>
      <div className="ans"><b>2차에서는</b><p>관찰자가 알려 준 '가장 흔들린 질문'을 한 번 더 합니다.</p></div>
      <p className="push">막히면: {deck.common.push.join("  ")}</p>
    </>
  );
}

// ───────── 관찰자 ─────────
const MK: Record<Mark, string> = { o: "○", t: "△", x: "X" };
const cnt = (m: Record<number, Mark | undefined>) => Object.values(m).filter(Boolean).length;

function ObserverView({ deck, card, storageKey }: { deck: Deck; card: Card; storageKey: string }) {
  const [R, setR] = useStored<Rec>(storageKey, emptyRec());
  const [P, setP] = useState<Pass>(1);
  const qs = useMemo(() => qlist(card), [card]);
  const labels = [...deck.common.labels, ...card.labels];
  const items = [...deck.common.obs, ...card.obs];
  const cur = R[P];

  const toggle = (kind: "q" | "i", idx: number, v: Mark) => {
    const next: Rec = JSON.parse(JSON.stringify(R));
    next[P][kind][idx] = next[P][kind][idx] === v ? (undefined as unknown as Mark) : v;
    setR(next);
  };
  const pick = (k: "g" | "b" | "s", i: number) => {
    const next: Rec = JSON.parse(JSON.stringify(R));
    next.pick[P] = { ...(next.pick[P] ?? {}), [k]: i };
    setR(next);
  };

  const goods = labels.map((l, i) => [l, i] as const).filter(([, i]) => cur.i[i] === "o");
  const bads = labels.map((l, i) => [l, i] as const).filter(([, i]) => cur.i[i] === "t" || cur.i[i] === "x");
  const shakes = [...qs.map((q, i) => [q, i] as const).filter(([, i]) => cur.q[i] === "x"), ...qs.map((q, i) => [q, i] as const).filter(([, i]) => cur.q[i] === "t")];
  const pk = R.pick[P] ?? {};
  const g = goods.find(([, i]) => i === pk.g) ?? goods[0];
  const b = bads.find(([, i]) => i === pk.b) ?? bads[0];
  const s = shakes.find(([, i]) => i === pk.s) ?? shakes[0];

  let cmp: React.ReactNode = null;
  if (P === 2 && Object.keys(R[2].i).length) {
    const n1 = Object.values(R[1].i).filter((v) => v === "o").length;
    const n2 = Object.values(R[2].i).filter((v) => v === "o").length;
    const up = labels.filter((_, i) => (R[1].i[i] === "t" || R[1].i[i] === "x") && R[2].i[i] === "o");
    cmp = <div className="fbline"><small>1차와 달라진 점</small>○ {n1}개 → {n2}개{up.length ? ` · 좋아진 점: '${up[0]}'` : ""}</div>;
  }

  const Btns = ({ kind, idx, val }: { kind: "q" | "i"; idx: number; val?: Mark }) => (
    <div className="bs">{(["o", "t", "x"] as Mark[]).map((v) => (
      <button key={v} className={`rb ${v} ${val === v ? "on" : ""}`} onClick={() => toggle(kind, idx, v)}>{MK[v]}</button>
    ))}</div>
  );
  const Chips = <T,>({ arr, kind, sel, txt }: { arr: readonly (readonly [T, number])[]; kind: "g" | "b" | "s"; sel?: readonly [T, number]; txt: (x: T) => string }) =>
    arr.length > 1 ? (
      <div className="pchips">{arr.map(([x, i]) => (
        <button key={i} className={sel && sel[1] === i ? "on" : ""} onClick={() => pick(kind, i)}>{txt(x)}</button>
      ))}</div>
    ) : null;

  const saved = cnt(R[1].q) + cnt(R[1].i) + cnt(R[2].q) + cnt(R[2].i);

  return (
    <>
      <StepHead n={1} title="이번 라운드 상황" />
      <Sit rows={[["📍", "상황", card.short], ["🙋", "수행자", card.me], ["🎭", "압박자", card.opp]]} />

      <StepHead n={2} title="이번에 볼 것" sub="이 3가지에 집중해서 보세요." />
      <div className="watch2">
        {card.labels.map((l, i) => (<div key={i}><i>{i + 1}</i><span>{l}</span></div>))}
      </div>
      <div className="chiprow"><b>늘 볼 것</b>{deck.common.labels.map((l) => <span className="tech" key={l}>{l}</span>)}</div>

      <StepHead n={3} title="기록하고 피드백하기" sub="타이머를 켜고, 답을 들을 때마다 ○△X를 누르세요." />
      <Timer deck={deck} pass={P} onPass={setP} />
      <div className="passbar">지금 <b>{P}차</b> 기록 중{P === 1 ? " · 피드백이 끝나면 아래 '2차 시작'을 누르세요" : ""}</div>

      <h2>① 질문마다 누르기</h2>
      <p className="small">답을 듣고 하나: <b className="okc">○ 잘 답함</b> · <b className="mid">△ 흔들림</b> · <b className="ngc">X 막힘</b><br />누르면 이 휴대폰에 바로 저장됩니다 · 다른 학생은 볼 수 없습니다</p>
      <div className="rec">{qs.map((q, i) => (
        <div className="row" key={i}>
          <div><span className="sn">LV{q.n}{q.must ? "" : " · 선택"}</span>{q.short}</div>
          <Btns kind="q" idx={i} val={cur.q[i]} />
        </div>
      ))}</div>

      <h2>② 태도 체크</h2>
      <p className="small">라운드 동안 본 모습으로 하나씩. 4번 이후가 이 카드의 핵심입니다.</p>
      <div className="rec">{items.map((t, i) => (
        <div className="row" key={i}>
          <div><span className="sn">{i + 1}</span>{t}</div>
          <Btns kind="i" idx={i} val={cur.i[i]} />
        </div>
      ))}</div>

      <h2>③ 피드백 — 그대로 읽어 주세요</h2>
      <div className="fbbox">
        <div className="fbline"><small>좋았던 점</small>{g ? `'${g[0]}'가 잘 됐어요.` : <span className="hint">②에서 ○를 누르면 채워집니다</span>}</div>
        <Chips arr={goods} kind="g" sel={g} txt={(x: string) => x} />
        <div className="fbline"><small>바꿀 점</small>{b ? `${P === 1 ? "2차에서는" : "다음에는"} '${b[0]}'에 신경 써 보세요.` : <span className="hint">②에서 △나 X를 누르면 채워집니다</span>}</div>
        <Chips arr={bads} kind="b" sel={b} txt={(x: string) => x} />
        <div className="fbline"><small>가장 흔들린 질문</small>{s ? <>LV{s[0].n} 질문이에요.<span className="fq">{s[0].short}</span></> : <span className="hint">①에서 △나 X를 누르면 채워집니다</span>}</div>
        <Chips arr={shakes} kind="s" sel={s} txt={(x: Q) => x.short} />
        {cmp}
      </div>
      {P === 1 && <button className="next" onClick={() => { setP(2); window.scrollTo(0, 0); }}>피드백 끝 → 2차 시작</button>}
      <p className="small">사람이 아니라 행동을 말합니다. 압박자는 '가장 흔들린 질문'을 2차에 다시 합니다.</p>
      <details className="prepbox"><summary>수행자 자료 보기</summary><DataList card={card} /><Gloss card={card} /></details>
      <button className="reset" onClick={() => setR(emptyRec())}>이 라운드 기록 지우기</button>
      <div className="savebox"><h2>내 기록 저장</h2>
        {saved ? <p className="saveok">✓ 저장됨 · 1차 {cnt(R[1].q) + cnt(R[1].i)}개 · 2차 {cnt(R[2].q) + cnt(R[2].i)}개</p> : <p className="small">①·②에서 누르는 순간 자동으로 저장됩니다. 따로 저장 버튼은 없습니다.</p>}
        <p className="small">기록은 <b>이 휴대폰에만</b> 저장됩니다. 다른 학생의 휴대폰에서는 보이지 않고, 인터넷으로 전송되지도 않습니다.</p>
      </div>
    </>
  );
}

// ───────── 타이머 (마크 기준: 덱 설정) ─────────
function Timer({ deck, pass, onPass }: { deck: Deck; pass: Pass; onPass: (p: Pass) => void }) {
  const [m1, m2, total] = deck.timerMarks;
  const st = useRef({ run: false, t0: 0, acc: 0, fired: new Set<number>() });
  const [, force] = useState(0);
  const [cue, setCue] = useState("");
  const actx = useRef<AudioContext | null>(null);
  const wl = useRef<{ release: () => Promise<void> } | null>(null);

  const sec = () => Math.min(total, (st.current.acc + (st.current.run ? Date.now() - st.current.t0 : 0)) / 1000);
  const beep = (n: number) => {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      actx.current = actx.current ?? new AC();
      for (let i = 0; i < n; i++) {
        const o = actx.current.createOscillator(), gn = actx.current.createGain();
        o.frequency.value = 880; gn.gain.value = 0.15; o.connect(gn); gn.connect(actx.current.destination);
        const s0 = actx.current.currentTime + i * 0.25; o.start(s0); o.stop(s0 + 0.15);
      }
    } catch {}
    try { navigator.vibrate?.(n > 2 ? [300, 100, 300] : 300); } catch {}
  };

  useEffect(() => {
    const id = setInterval(() => {
      const t = st.current; if (!t.run) return;
      const s = sec();
      ([[m1, "LV2 시작!", 2], [m2, "LV3 시작!", 2], [total, "끝! 압박 해제", 3]] as const).forEach(([at, msg, n]) => {
        if (s >= at && !t.fired.has(at)) { t.fired.add(at); setCue(msg); beep(n); }
      });
      if (s >= total) { t.acc = total * 1000; t.run = false; wl.current?.release().catch(() => {}); }
      force((x) => x + 1);
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m1, m2, total]);

  const reset = () => { st.current = { run: false, t0: 0, acc: 0, fired: new Set() }; setCue(""); force((x) => x + 1); };
  const go = () => {
    const t = st.current;
    if (t.run) { t.acc += Date.now() - t.t0; t.run = false; }
    else {
      if (sec() >= total) { t.acc = 0; t.fired = new Set(); setCue(""); }
      t.t0 = Date.now(); t.run = true; beep(1);
      try { (navigator as unknown as { wakeLock?: { request: (k: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((x) => (wl.current = x)).catch(() => {}); } catch {}
    }
    force((x) => x + 1);
  };

  const s = sec(), stg = s < m1 ? 1 : s < m2 ? 2 : 3, left = total - s;
  const fill = [Math.min(s, m1) / m1, Math.max(0, Math.min(s - m1, m2 - m1)) / (m2 - m1), Math.max(0, s - m2) / (total - m2)];
  const t = st.current;
  return (
    <div className="timer">
      <div className="tt"><div className="clock">{Math.floor(left / 60)}:{String(Math.floor(left % 60)).padStart(2, "0")}</div><div className="stg">{pass}차 · {s >= total ? "끝" : `LV${stg}`}</div></div>
      <div className="bar">{fill.map((f, i) => (<i key={i}><b style={{ width: `${f * 100}%` }} /></i>))}</div>
      <div className="bl"><span>LV1</span><span>LV2 압박</span><span>LV3</span></div>
      {cue && <div className="cue">{cue}{s >= total && pass === 1 ? " · 아래 ③ 피드백을 읽어 주세요" : ""}{s >= total && pass === 2 ? " · 아래 '다음 라운드'로" : ""}</div>}
      <div className="tbtn">
        <button className="go" onClick={go}>{t.run ? "일시정지" : s > 0 && s < total ? "계속" : "시작"}</button>
        <button onClick={reset}>처음으로</button>
        <button onClick={() => { reset(); onPass(pass === 1 ? 2 : 1); }}>{pass === 1 ? "2차로" : "1차로"}</button>
      </div>
    </div>
  );
}

// ───────── 안내 / 기술 ─────────
function Guide({ deck, rounds, nameOf }: { deck: Deck; rounds: Round[]; nameOf: (id: string) => string }) {
  const [a, b, c] = deck.roles;
  return (
    <>
      <h2>오늘의 목표</h2>
      <p>잘하는 것이 아니라, '내가 어디서 흔들리는지 확인하고, 대처 틀을 한 번 써 보는 것'입니다.</p>
      <h2>라운드 순서</h2>
      <p className="small">{rounds.length}라운드 · 마지막 라운드까지 모두가 수행자·압박자·관찰자를 번갈아 맡습니다.</p>
      <div className="tbl"><table><thead><tr><th></th><th>{a.name}</th><th>{b.name}</th><th>{c.name}</th><th>카드</th></tr></thead>
        <tbody>{rounds.map((r, i) => (
          <tr key={i}><td>{i + 1}R</td><td>{nameOf(r.performer)}</td><td>{nameOf(r.presser)}</td><td>{r.observers.map(nameOf).join("·")}</td><td>{r.cardId}</td></tr>
        ))}</tbody></table></div>
      <h2>한 라운드 (약 12분)</h2>
      <div className="list">{[
        ["준비 1분", "각자 내 화면 읽기. 압박자는 '준비 1분' 상자, 수행자는 '지금 상황'과 '답 틀'."],
        ["1차 4분", `관찰자 타이머: 시작 → ${Math.floor(deck.timerMarks[0] / 60)}:${String(deck.timerMarks[0] % 60).padStart(2, "0")} 'LV2' → ${Math.floor(deck.timerMarks[1] / 60)}:${String(deck.timerMarks[1] % 60).padStart(2, "0")} 'LV3' → 끝.`],
        ["피드백 2분", "관찰자가 ③ 피드백 문장을 그대로 읽기."],
        ["2차 4분", "같은 카드로 다시. 압박자는 가장 흔들린 질문을 한 번 더. 수행자는 바꿀 점 1가지만."],
        ["교대 1분", "압박자 해제 멘트 → 박수 → 다음 라운드"],
      ].map(([x, y]) => (<div key={x}><span>{x}</span><span>{y}</span></div>))}</div>
      <h2>역할 3가지</h2>
      <div className="kv">
        <b style={{ color: a.color }}>{a.name}</b><div>스크립트 없이 답합니다. '답 틀'과 내 자료는 보면서 답해도 됩니다.</div>
        <b style={{ color: b.color }}>{b.name}</b><div>질문 카드를 읽고, 답을 끝까지 들은 뒤 ○/△ 줄로 이어 갑니다.</div>
        <b style={{ color: c.color }}>{c.name}</b><div>타이머를 맡고, 질문마다 ○/△/X를 누르고, 완성된 피드백을 읽어 줍니다.</div>
      </div>
      <p className="small">수행자 화면과 압박자 화면은 서로 보여 주지 않습니다.</p>
      <h2>안전 수칙</h2>
      <div className="guide">{deck.common.safety.map((t) => (<p key={t}>{t}</p>))}</div>
    </>
  );
}

function Tech({ deck }: { deck: Deck }) {
  return (
    <>
      <h2>대처 기술 {deck.common.techniques.length}가지</h2>
      {deck.common.techniques.map((t) => (
        <Fragment key={t.name}>
          <h3>{t.name}</h3>
          <p style={{ margin: "0 0 4px" }}>{t.what}</p>
          <div className="lines"><p>{t.example}</p></div>
          <p className="small">주의: {t.warn}</p>
        </Fragment>
      ))}
      <h2>막혔을 때 쓰는 문장</h2>
      <div className="list">{deck.common.save.map(([k, v]) => (<div key={k}><span>{k}</span><b>{v}</b></div>))}</div>
    </>
  );
}
