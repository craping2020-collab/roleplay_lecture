import Link from "next/link";
import { CONTACT_EMAIL, RETENTION_DAYS } from "@/lib/site";

export const metadata = { title: "개인정보 처리방침 · 압박 롤플레잉" };

export default function Privacy() {
  return (
    <div className="lp doc">
      <div className="lp-nav"><Link href="/" className="logo"><i />압박 롤플레잉</Link></div>
      <article>
        <span className="eyebrow">개인정보 처리방침</span>
        <h1>무엇을, 왜, 얼마나 보관하나요</h1>
        <p className="lead">이 서비스는 수업 진행에 꼭 필요한 정보만 받습니다. 학생은 가입하지 않고 이름만 입력합니다.</p>

        <h2>1. 수집하는 정보</h2>
        <ul>
          <li><b>학생</b> — 입장 시 입력한 이름(별명 가능), 입장 시각, 브라우저에 발급되는 익명 식별자. 연락처·학번·이메일은 받지 않습니다.</li>
          <li><b>교수·교사</b> — 로그인용 이메일 주소, 직접 만든 덱(카드)과 수업(명단·조 편성·진행 상태).</li>
          <li><b>기기에만 저장</b> — 관찰자의 ○/△/X 기록과 현재 화면 설정은 본인 휴대폰 브라우저에만 저장되며 서버로 전송하지 않습니다.</li>
        </ul>

        <h2>2. 이용 목적</h2>
        <p>수업 입장 확인, 조 편성과 역할 안내, 라운드 진행 동기화, 교수 로그인. 이 외의 목적(광고, 성적 산출, 외부 제공)에는 쓰지 않습니다.</p>

        <h2>3. 보관과 삭제</h2>
        <ul>
          <li>교수가 수업을 삭제하면 그 수업의 명단·조·진행 정보가 즉시 삭제됩니다.</li>
          <li>교수는 &lsquo;수업&rsquo; 화면 아래에서 자신의 모든 수업·덱을 한 번에 삭제할 수 있습니다.</li>
          <li>수업을 만든 지 <b>{RETENTION_DAYS}일</b>이 지나면 자동으로 삭제합니다.</li>
          <li>학생이 자신의 이름 삭제를 원하면 담당 교수 또는 아래 연락처로 요청해 주세요.</li>
        </ul>

        <h2>4. 처리 위탁과 국외 보관</h2>
        <p>데이터는 클라우드 데이터베이스(Supabase)에 저장되고, 웹 서비스는 Vercel에서 제공됩니다. 서버가 국외에 있을 수 있습니다. 위 정보는 제3자에게 판매하거나 제공하지 않습니다.</p>

        <h2>5. 어린 학생에 관하여</h2>
        <p>만 14세 미만 학생이 쓰는 경우, 교수·교사는 실명 대신 <b>별명</b>을 명단에 등록해 사용하길 권합니다. 이 서비스는 이름 외의 정보를 받지 않습니다.</p>

        <h2>6. 쿠키·브라우저 저장소</h2>
        <p>로그인 상태와 입장 정보를 유지하기 위해 브라우저 저장소를 사용합니다. 광고·추적용 쿠키는 쓰지 않습니다.</p>

        <h2>7. 문의</h2>
        <p>{CONTACT_EMAIL ? <>개인정보 관련 문의·삭제 요청: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></> : "개인정보 관련 문의·삭제 요청은 서비스 운영자 또는 담당 교수에게 해 주세요."}</p>
      </article>
      <div className="foot"><Link href="/">처음으로</Link><span>시행일 2026-12-18</span></div>
    </div>
  );
}
