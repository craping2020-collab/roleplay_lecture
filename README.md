# 압박 롤플레잉 v2

압박 상황(면접·투자 질의·협상 등) 대응 훈련을 수업에서 돌리는 도구. v1(고정 3인·6카드)을 교수용 어드민이 있는 서비스로 개편 중.

## 진행 상황
- [x] **Phase 1 – 기반** (완료)
  - Next.js 15 + TypeScript, 덱/카드/역할/라운드 타입 (`src/lib/types.ts`)
  - 조 편성·라운드 로테이션 엔진, 3~5명 조 지원 (`src/lib/rotation.ts`, 테스트 6개 통과: `npm test`)
  - v1 카드 6장을 새 스키마로 이관 (`npm run seed` → `src/data/seed-deck.json`)
  - 역할별 플레이 화면(수행자·압박자·관찰자·타이머) 포팅 → `/demo`
  - Supabase 스키마 초안 (`supabase/schema.sql`)
- [x] **Phase 2 – 교수 어드민** (완료, 저장은 localStorage)
  - `/admin` 덱 목록: 샘플 추가·빈 덱·복제·삭제·JSON 가져오기/내보내기
  - `/admin/decks/[id]` 편집기: 역할 이름·색, 타이머, 카드(상황·자료·답 틀·질문/반응 대본·관찰 항목), 공통 안전 수칙·대처 기술, 자동 점검
  - `/admin/session` 수업 만들기: 참여자 입력(이름, 트랙) → 3~5명 조 자동 편성 → 라운드표 → 학생 화면 미리보기
  - 로그인은 Supabase 연결과 함께 Phase 3에서 붙인다
- [x] **Phase 3 – 수업 운영** (완료; Supabase 실서버 연결 테스트만 남음)
  - `/admin/sessions` 수업 저장·이어가기(대기/진행/종료), 삭제
  - `/admin/sessions/[id]` 명단·조 수동 편집(이름·조 이동·맡을 카드·추가/삭제·자동 편성), 코드·QR·링크, 시작/종료/다시 열기
  - `/admin/sessions/[id]/live` 빔 프로젝터 화면: 대기실(큰 코드·QR·입장 현황) → 라운드 진행(전체/조별 이전·다음, 타이머 시작·+1분·정지)
  - `/join` 코드+이름 입장 → `/play/[id]` 대기 → 교수가 연 라운드를 따라가는 학생 화면 → 종료 안내
  - 저장소 이중화: 환경변수 없으면 localStorage(체험 모드, 탭=학생), 있으면 Supabase(`supabase/schema.sql`)
  - 검증: 단위 테스트 + PGlite로 SQL/RLS 15개 + 로컬 모드 다중 탭 e2e. 실제 Supabase 프로젝트는 아직 미검증
- [ ] **Phase 4 – 유료화 준비**: 플랜/한도, 공식 카드 팩, 결제

## 실행
```
npm install
npm run dev      # http://localhost:3000  (/demo 로 샘플 체험)
npm test         # 단위 + SQL(PGlite) 테스트
```
### Supabase 연결
1. 프로젝트 생성 → SQL Editor에서 `supabase/schema.sql` 실행
2. Authentication: Email(매직링크) 켜기, **Anonymous sign-ins** 켜기, Redirect URL에 `<배포주소>/admin` 추가
3. `.env.example` → `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
4. 교수 브라우저와 학생 브라우저는 분리할 것(같은 브라우저면 로그인 세션이 공유됨)

## 알려진 한계 (의도적 MVP 판단)
- 역할별 화면 분리는 UI 수준이다. 서버 접근 제어는 Phase 3 이후 필요 시 강화.
- 관찰자 기록은 현재 기기(localStorage)에만 저장된다.
- 덱 스냅샷(전체 역할 대본)이 참여자에게 전달된다. 타이머는 교수 기기 시각 기준이라 학생 기기 시계 차이가 날 수 있다.
- 시작 후에는 명단·조를 수정할 수 없다. 관찰자 기록을 교수에게 제출하는 옵션은 아직 없다.
