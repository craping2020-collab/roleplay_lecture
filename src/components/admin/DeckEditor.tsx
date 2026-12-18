"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import AdminShell from "./AdminShell";
import { Field, PairList, RowTools, StrList, Txt } from "./fields";
import { repo } from "@/lib/repo";
import { blankCard } from "@/lib/store";
import { validateDeck } from "@/lib/validate";
import type { Card, Deck, Question, Reaction, Stage } from "@/lib/types";

type Tab = { k: "info" } | { k: "common" } | { k: "check" } | { k: "card"; i: number };
const REP_LABEL: Record<Reaction["k"], string> = { good: "○ 잘 답하면", bad: "△ 흔들리면", etc: "▷ 그 밖에", next: "→ 이어서" };

export default function DeckEditor({ id }: { id: string }) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [missing, setMissing] = useState(false);
  const [tab, setTab] = useState<Tab>({ k: "info" });
  const [saved, setSaved] = useState<"saved" | "dirty">("saved");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    repo.getDeck(id).then((r) => { if (r) setDeck(r.deck); else setMissing(true); }).catch(() => setMissing(true));
  }, [id]);

  const mut = (fn: (d: Deck) => void) => {
    setDeck((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      setSaved("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => { repo.saveDeck(id, next).then(() => setSaved("saved")).catch(() => setSaved("dirty")); }, 500);
      return next;
    });
  };
  // 탭을 닫기 직전에도 저장되도록
  useEffect(() => {
    const h = () => { if (deck && saved === "dirty") void repo.saveDeck(id, deck); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [deck, saved, id]);

  const issues = useMemo(() => (deck ? validateDeck(deck) : []), [deck]);

  if (missing) return <AdminShell title="덱을 찾을 수 없습니다"><p>이 계정(또는 이 브라우저)에 저장된 덱이 아닙니다. <Link href="/admin">목록으로</Link></p></AdminShell>;
  if (!deck) return <AdminShell><p>불러오는 중…</p></AdminShell>;

  const errCount = issues.filter((i) => i.level === "error").length;
  const cardTab = tab.k === "card" ? deck.cards[tab.i] : undefined;
  const isOn = (t: Tab) => JSON.stringify(t) === JSON.stringify(tab);

  return (
    <AdminShell>
      <div className="ed-head">
        <Link href="/admin" className="btn sm">← 목록</Link>
        <h1 className="adm-h1" style={{ margin: 0 }}>{deck.title || "(제목 없음)"}</h1>
        <span className={`savest ${saved}`}>{saved === "saved" ? "저장됨" : "저장 중…"}</span>
        <Link className="btn sm pri" href={`/admin/session?deck=${id}`}>이 덱으로 수업 만들기</Link>
      </div>

      <div className="ed-grid">
        <div className="ed-side">
          <button className={`sd ${isOn({ k: "info" }) ? "on" : ""}`} onClick={() => setTab({ k: "info" })}>기본 · 역할 · 타이머</button>
          <div className="sd-h">카드 {deck.cards.length}장</div>
          {deck.cards.map((c, i) => (
            <button key={i} className={`sd ${isOn({ k: "card", i }) ? "on" : ""}`} onClick={() => setTab({ k: "card", i })}>
              <b>{c.id}</b> {c.title || "(제목 없음)"}
            </button>
          ))}
          <button className="sd add" onClick={() => { mut((d) => { d.cards.push(blankCard(d.cards.map((c) => c.id))); }); setTab({ k: "card", i: deck.cards.length }); }}>+ 카드 추가</button>
          <div className="sd-h">공통</div>
          <button className={`sd ${isOn({ k: "common" }) ? "on" : ""}`} onClick={() => setTab({ k: "common" })}>안전 수칙 · 대처 기술 · 문장</button>
          <button className={`sd ${isOn({ k: "check" }) ? "on" : ""}`} onClick={() => setTab({ k: "check" })}>점검 {errCount ? <em className="bad">오류 {errCount}</em> : issues.length ? <em>주의 {issues.length}</em> : <em className="ok">이상 없음</em>}</button>
        </div>

        <div className="ed-main">
          {tab.k === "info" && <InfoTab deck={deck} mut={mut} />}
          {tab.k === "common" && <CommonTab deck={deck} mut={mut} />}
          {tab.k === "check" && (
            <>
              <h2>덱 점검</h2>
              {issues.length === 0 && <p className="adm-msg">문제가 없습니다. 수업에 쓸 수 있습니다.</p>}
              <ul className="issues">{issues.map((x, i) => (<li key={i} className={x.level}><b>{x.level === "error" ? "오류" : "주의"}</b> {x.where} — {x.msg}</li>))}</ul>
            </>
          )}
          {cardTab && tab.k === "card" && (
            <CardTab
              key={tab.i}
              card={cardTab}
              deck={deck}
              mutCard={(fn) => mut((d) => fn(d.cards[tab.i]))}
              onDelete={() => { if (confirm(`'${cardTab.title}' 카드를 삭제할까요?`)) { mut((d) => { d.cards.splice(tab.i, 1); }); setTab({ k: "info" }); } }}
              onDup={() => { mut((d) => { const c = structuredClone(d.cards[tab.i]); c.id = blankCard(d.cards.map((x) => x.id)).id; c.title += " (복사)"; d.cards.push(c); }); }}
            />
          )}
        </div>
      </div>
    </AdminShell>
  );
}

type Mut = (fn: (d: Deck) => void) => void;

function InfoTab({ deck, mut }: { deck: Deck; mut: Mut }) {
  const [a, b, c] = deck.timerMarks;
  const setMark = (i: 0 | 1 | 2, v: number) => mut((d) => { d.timerMarks[i] = v; });
  return (
    <>
      <h2>기본 정보</h2>
      <Txt label="덱 이름" value={deck.title} onChange={(v) => mut((d) => { d.title = v; })} />
      <Txt label="설명" value={deck.description} rows={2} onChange={(v) => mut((d) => { d.description = v; })} />
      <h2>역할 이름 · 색</h2>
      <p className="adm-note">3명이 돌아가며 맡는 역할입니다. 분야에 맞게 이름을 바꾸세요. (예: 면접자 / 면접관 / 관찰자, 간호사 / 보호자 / 관찰자)</p>
      {deck.roles.map((r, i) => (
        <div className="rolerow" key={i}>
          <span className="fld-l">{["① 연습하는 사람", "② 압박하는 사람", "③ 관찰하는 사람"][i]}</span>
          <input type="text" value={r.name} onChange={(e) => mut((d) => { d.roles[i].name = e.target.value; })} />
          <input type="color" value={r.color} onChange={(e) => mut((d) => { d.roles[i].color = e.target.value; })} aria-label="색" />
        </div>
      ))}
      <h2>타이머</h2>
      <p className="adm-note">관찰자 화면의 타이머가 알림을 울리는 시점(초)입니다. 기본: 60초에 2단계, 180초에 3단계, 240초에 종료.</p>
      <div className="trow">
        <Field label="2단계 시작(초)"><input type="number" min={1} value={a} onChange={(e) => setMark(0, +e.target.value)} /></Field>
        <Field label="3단계 시작(초)"><input type="number" min={1} value={b} onChange={(e) => setMark(1, +e.target.value)} /></Field>
        <Field label="종료(초)"><input type="number" min={1} value={c} onChange={(e) => setMark(2, +e.target.value)} /></Field>
      </div>
    </>
  );
}

function CommonTab({ deck, mut }: { deck: Deck; mut: Mut }) {
  const cm = deck.common;
  return (
    <>
      <h2>안전 수칙</h2>
      <p className="adm-note">모든 수업의 &lsquo;진행 안내&rsquo; 탭에 표시됩니다. &lsquo;정지&rsquo; 규칙과 금지 질문은 지우지 않기를 권합니다.</p>
      <StrList label="안전 수칙" items={cm.safety} onChange={(v) => mut((d) => { d.common.safety = v; })} />
      <h2>대처 기술</h2>
      <p className="adm-note">카드의 &lsquo;Do&rsquo;에서 이름으로 불러 씁니다.</p>
      {cm.techniques.map((t, i) => (
        <div className="subcard" key={i}>
          <div className="subcard-h"><b>{t.name || "(이름 없음)"}</b><RowTools i={i} n={cm.techniques.length} items={cm.techniques} onChange={(v) => mut((d) => { d.common.techniques = v; })} /></div>
          <Txt label="이름" value={t.name} onChange={(v) => mut((d) => { d.common.techniques[i].name = v; })} />
          <Txt label="설명" value={t.what} onChange={(v) => mut((d) => { d.common.techniques[i].what = v; })} />
          <Txt label="예시 문장" value={t.example} onChange={(v) => mut((d) => { d.common.techniques[i].example = v; })} />
          <Txt label="주의" value={t.warn} onChange={(v) => mut((d) => { d.common.techniques[i].warn = v; })} />
        </div>
      ))}
      <button className="btn sm" onClick={() => mut((d) => { d.common.techniques.push({ name: "", what: "", example: "", warn: "" }); })}>+ 기술 추가</button>
      <h2>막혔을 때 쓰는 문장 (수행자)</h2>
      <PairList label="상황 → 문장" items={cm.save} kPh="상황" vPh="문장" onChange={(v) => mut((d) => { d.common.save = v; })} />
      <h2>막혔을 때 쓰는 문장 (압박자)</h2>
      <StrList label="압박자 보조 문장" items={cm.push} onChange={(v) => mut((d) => { d.common.push = v; })} />
      <h2>모든 카드 공통 관찰 항목</h2>
      <p className="adm-note">왼쪽은 관찰자 체크 문장, 오른쪽은 피드백에 들어갈 짧은 말입니다. (예: &lsquo;첫 문장에 결론을 말했다&rsquo; → &lsquo;첫 문장에 결론 말하기&rsquo;)</p>
      <ObsEditor obs={cm.obs} labels={cm.labels} onChange={(o, l) => mut((d) => { d.common.obs = o; d.common.labels = l; })} />
    </>
  );
}

function ObsEditor({ obs, labels, onChange }: { obs: string[]; labels: string[]; onChange: (o: string[], l: string[]) => void }) {
  const rows = obs.map((o, i) => ({ o, l: labels[i] ?? "" }));
  const push = (r: { o: string; l: string }[]) => onChange(r.map((x) => x.o), r.map((x) => x.l));
  return (
    <div className="fld">
      {rows.map((r, i) => (
        <div className="orow" key={i}>
          <input type="text" placeholder="체크 문장 (…했다)" value={r.o} onChange={(e) => push(rows.map((x, k) => (k === i ? { ...x, o: e.target.value } : x)))} />
          <input type="text" placeholder="피드백용 짧은 말 (…하기)" value={r.l} onChange={(e) => push(rows.map((x, k) => (k === i ? { ...x, l: e.target.value } : x)))} />
          <RowTools i={i} n={rows.length} items={rows} onChange={push} />
        </div>
      ))}
      <button type="button" className="btn sm" onClick={() => push([...rows, { o: "", l: "" }])}>+ 항목 추가</button>
    </div>
  );
}

function CardTab({ card, deck, mutCard, onDelete, onDup }: { card: Card; deck: Deck; mutCard: (fn: (c: Card) => void) => void; onDelete: () => void; onDup: () => void }) {
  const set = <K extends keyof Card>(k: K, v: Card[K]) => mutCard((c) => { c[k] = v; });
  const techNames = deck.common.techniques.map((t) => t.name).filter(Boolean);
  return (
    <>
      <div className="adm-actions"><button className="btn sm" onClick={onDup}>카드 복제</button><button className="btn sm danger" onClick={onDelete}>카드 삭제</button></div>

      <h2>① 상황</h2>
      <div className="trow">
        <Txt label="카드 번호" hint="겹치면 안 됨" value={card.id} onChange={(v) => set("id", v)} />
        <Txt label="분류(트랙)" hint="예: 취업, 간호" value={card.track} onChange={(v) => set("track", v)} />
      </div>
      <Txt label="제목" value={card.title} onChange={(v) => set("title", v)} />
      <p className="adm-note">STEP 1 &lsquo;이번 라운드 상황&rsquo;에 그대로 표시됩니다. 장소·상대·태도가 보이게 <b>한 줄(70자 이내)</b>로 쓰세요.</p>
      <Txt label="📍 상황" hint={`${card.short.length}자 · 모든 역할이 봅니다`} value={card.short} onChange={(v) => set("short", v)} />
      <Txt label={`🙋 ${deck.roles[0].name}은(는) 누구?`} hint={`${card.me.length}자`} value={card.me} onChange={(v) => set("me", v)} />
      <Txt label={`🎭 ${deck.roles[1].name}은(는) 어떤 사람?`} hint={`${card.opp.length}자 · 인물과 태도`} value={card.opp} onChange={(v) => set("opp", v)} />
      <Txt label={`🎯 ${deck.roles[0].name}의 미션`} hint={`${card.goal.length}자 · 무엇을 해내면 성공인지`} value={card.goal} onChange={(v) => set("goal", v)} />

      <h2>② 수행자 자료</h2>
      <Txt label="자료 제목" hint="예: 내 가상 이력서" value={card.data_title} onChange={(v) => set("data_title", v)} />
      <PairList label="자료 항목" hint="'약점'이라는 말이 들어간 줄은 강조 표시됩니다" items={card.data} kPh="항목" vPh="내용" onChange={(v) => set("data", v)} />
      <Txt label="자료 안내(선택)" value={card.data_note ?? ""} onChange={(v) => set("data_note", v)} />
      <PairList label="용어 풀이(선택)" items={card.glossary} kPh="용어" vPh="뜻" onChange={(v) => set("glossary", v)} />

      <h2>③ 수행자 화면 · 예상되는 압박</h2>
      <p className="adm-note">STEP 2. 수행자에게 &lsquo;이런 말이 올 수 있어요&rsquo;로 보입니다. 보통 3개(LV1 → LV3, 갈수록 세게). 실제 상황의 말투 그대로 짧게 쓰세요.</p>
      <PairList label="예상되는 압박" items={card.pressures} kPh="LV2 약점 추궁" vPh={'"이력서를 보니 공백이 길던데, 이유가 뭡니까?"'} onChange={(v) => set("pressures", v)} addLabel="+ 압박 추가" />

      <h2>④ 수행자 화면 · 대응 팁</h2>
      <p className="adm-note">STEP 3. &lsquo;이렇게 말해 보세요&rsquo;로 보입니다. 제목은 짧게, 예시 문장은 이 카드의 자료(숫자·사실)를 넣어 구체적으로 쓰세요.</p>
      <PairList label="대응 팁" items={card.tips} kPh="먼저 인정하기" vPh={'"네, 공백이 있었습니다."'} onChange={(v) => set("tips", v)} addLabel="+ 팁 추가" />
      <Field label="쓸 기술" hint="'쓸 기술' 칩으로 표시됩니다">
        <div className="chips">{techNames.map((n) => (
          <button key={n} type="button" className={`chipb ${card.techs.includes(n) ? "on" : ""}`}
            onClick={() => set("techs", card.techs.includes(n) ? card.techs.filter((x) => x !== n) : [...card.techs, n])}>{n}</button>
        ))}</div>
      </Field>
      <Txt label="🚫 피하기" hint="' · '로 구분 · 3개 이내" value={card.dont} onChange={(v) => set("dont", v)} />

      <h2>⑤ 압박자 화면</h2>
      <Txt label="압박자의 목표" value={card.p_goal} rows={2} onChange={(v) => set("p_goal", v)} />
      <Txt label="금지 사항" value={card.p_ban} onChange={(v) => set("p_ban", v)} />
      <Txt label="압박 해제 멘트" value={card.release} rows={2} onChange={(v) => set("release", v)} />

      <h2>⑥ 압박 질문 (LV 단계별)</h2>
      <p className="adm-note">단계마다 질문과 반응 대본을 넣습니다. 문장에 [돌발]을 쓰면 돌발 표시가 붙습니다.</p>
      {card.flow.map((s, si) => (
        <StageEditor key={si} stage={s} si={si} n={card.flow.length}
          mutStage={(fn) => mutCard((c) => fn(c.flow[si]))}
          move={(items) => set("flow", items)} flow={card.flow} />
      ))}
      <button className="btn sm" onClick={() => mutCard((c) => { const n = c.flow.length + 1; c.flow.push({ n, name: `${n}단계`, time: "", act: "", qs: [] }); })}>+ 단계 추가</button>

      <h2>⑦ 관찰자 화면 · 이번에 볼 것</h2>
      <p className="adm-note">STEP 2 &lsquo;이번에 볼 것&rsquo;에 3가지가 보입니다. 오른쪽 짧은 말이 그대로 표시되고 피드백 문장에도 쓰입니다.</p>
      <ObsEditor obs={card.obs} labels={card.labels} onChange={(o, l) => mutCard((c) => { c.obs = o; c.labels = l; })} />
    </>
  );
}

function StageEditor({ stage, si, n, mutStage, move, flow }: { stage: Stage; si: number; n: number; mutStage: (fn: (s: Stage) => void) => void; move: (items: Stage[]) => void; flow: Stage[] }) {
  const renumber = (items: Stage[]) => move(items.map((s, i) => ({ ...s, n: i + 1 })));
  return (
    <div className="subcard">
      <div className="subcard-h"><b>{si + 1}단계</b><RowTools i={si} n={n} items={flow} onChange={renumber} /></div>
      <div className="trow">
        <Txt label="단계 이름" value={stage.name} onChange={(v) => mutStage((s) => { s.name = v; })} />
        <Txt label="시간 표시" hint="예: 1:00~3:00" value={stage.time} onChange={(v) => mutStage((s) => { s.time = v; })} />
      </div>
      <Txt label="압박자 연기 지시" value={stage.act} onChange={(v) => mutStage((s) => { s.act = v; })} />
      {stage.qs.map((q, qi) => (
        <QuestionEditor key={qi} q={q} qi={qi} n={stage.qs.length}
          mutQ={(fn) => mutStage((s) => fn(s.qs[qi]))}
          items={stage.qs} onList={(v) => mutStage((s) => { s.qs = v; })} />
      ))}
      <button className="btn sm" onClick={() => mutStage((s) => { s.qs.push({ must: true, say: "", reps: [{ k: "good", cond: "", reply: "" }, { k: "bad", cond: "", reply: "" }] }); })}>+ 질문 추가</button>
    </div>
  );
}

function QuestionEditor({ q, qi, n, mutQ, items, onList }: { q: Question; qi: number; n: number; mutQ: (fn: (q: Question) => void) => void; items: Question[]; onList: (v: Question[]) => void }) {
  return (
    <div className="qbox">
      <div className="subcard-h">
        <label className="chk"><input type="checkbox" checked={q.must} onChange={(e) => mutQ((x) => { x.must = e.target.checked; })} /> ★ 필수 질문</label>
        <span style={{ flex: 1 }} />
        <span className="adm-meta">질문 {qi + 1}</span>
        <RowTools i={qi} n={n} items={items} onChange={onList} />
      </div>
      <Txt label="질문 (압박자가 읽는 말)" value={q.say} rows={2} onChange={(v) => mutQ((x) => { x.say = v; })} />
      {q.reps.map((r, ri) => (
        <div className="reprow" key={ri}>
          <select value={r.k} onChange={(e) => mutQ((x) => { x.reps[ri].k = e.target.value as Reaction["k"]; })}>
            {(Object.keys(REP_LABEL) as Reaction["k"][]).map((k) => <option key={k} value={k}>{REP_LABEL[k]}</option>)}
          </select>
          <input type="text" placeholder="조건 (예: 인정하고 배운 점을 말하면)" value={r.cond} onChange={(e) => mutQ((x) => { x.reps[ri].cond = e.target.value; })} />
          <textarea rows={2} placeholder="압박자의 반응" value={r.reply} onChange={(e) => mutQ((x) => { x.reps[ri].reply = e.target.value; })} />
          <RowTools i={ri} n={q.reps.length} items={q.reps} onChange={(v) => mutQ((x) => { x.reps = v; })} />
        </div>
      ))}
      <button className="btn sm" onClick={() => mutQ((x) => { x.reps.push({ k: "good", cond: "", reply: "" }); })}>+ 반응 추가</button>
    </div>
  );
}
