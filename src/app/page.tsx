import Link from "next/link";

const FLOW = [
  ["카드를 만든다", "상황·질문·반응 대본을 편집기에서 직접 쓰거나, 검증된 샘플 덱에서 시작합니다."],
  ["코드로 모인다", "참여자를 넣으면 3~5명 조로 자동 편성되고, 라운드별 역할이 정해집니다."],
  ["돌아가며 연습한다", "수행자·압박자·관찰자가 번갈아 맡고, 관찰자 화면이 타이머와 피드백 문장을 만들어 줍니다."],
];
const FEATS: [string, string, string][] = [
  ["🎭", "역할별 화면", "수행자·압박자·관찰자가 각자 필요한 정보만 봅니다."],
  ["🎯", "질문·반응 대본", "잘 답할 때와 흔들릴 때의 반응이 단계별로 준비됩니다."],
  ["🛟", "안전장치 내장", "‘정지’ 신호·금지 질문·해제 멘트가 기본으로 들어갑니다."],
  ["⏱️", "타이머와 즉석 피드백", "○/△/X만 누르면 읽어 줄 피드백 문장이 완성됩니다."],
];

export default function Landing() {
  return (
    <div className="lp">
      <div className="lp-nav">
        <Link href="/" className="logo"><i />압박 롤플레잉</Link>
        <Link href="/admin" className="t">교수 로그인 →</Link>
      </div>

      <section className="hero">
        <div>
          <span className="eyebrow">대학 수업용 · 모바일 롤플레잉</span>
          <h1>압박 상황,<br /><mark>수업에서</mark><br />먼저 겪어 보기</h1>
          <p className="lead">
            면접·투자 질의·고객 응대처럼 숨이 막히는 순간을 3인 1조로 연습합니다.
            교수는 카드를 만들고, 학생은 휴대폰으로 자기 역할 화면만 봅니다.
          </p>
          <div className="cta">
            <Link href="/join" className="yel">수업 코드로 입장</Link>
            <Link href="/demo" className="ghost">샘플 체험하기</Link>
            <Link href="/admin" className="ghost">교수용 시작하기</Link>
          </div>
        </div>
        <div className="fan" aria-hidden>
          <div className="fc a"><small>ROLE 01</small><b>수행자</b><span>스크립트 없이 답하고, 대처 틀을 써 본다</span></div>
          <div className="fc b"><small>ROLE 02</small><b>압박자</b><span>질문을 읽고, 흔들리면 한 번 더 묻는다</span></div>
          <div className="fc c"><small>ROLE 03</small><b>관찰자</b><span>○△X로 기록하고 피드백을 읽어 준다</span></div>
        </div>
      </section>

      <section className="sec">
        <h2>수업 한 번, 세 단계</h2>
        <p>준비는 짧게, 연습은 충분하게.</p>
        <div className="flow">
          {FLOW.map(([t, d]) => (<div key={t}><b>{t}</b><p>{d}</p></div>))}
        </div>
      </section>

      <section className="sec">
        <h2>수업에 필요한 것만 담았습니다</h2>
        <p>연기를 못해도, 처음 해 봐도 따라갈 수 있게.</p>
        <div className="feats">
          {FEATS.map(([i, t, d]) => (<div key={t}><span className="ic">{i}</span><div><b>{t}</b><p>{d}</p></div></div>))}
        </div>
      </section>

      <div className="band">
        <div><h2>다음 수업에 바로 써 보세요</h2><p>샘플 덱으로 시작해 내 수업에 맞게 고치면 됩니다.</p></div>
        <div className="cta"><Link href="/admin" className="yel">내 덱 만들기</Link></div>
      </div>

      <div className="foot"><span>압박 롤플레잉 · 훈련은 성적이 아니라 성장을 위한 것입니다</span><span><Link href="/privacy">개인정보 처리방침</Link> · v2 preview</span></div>
    </div>
  );
}
