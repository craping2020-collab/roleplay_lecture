/** 운영자가 배포 시 채우는 값. 연락처는 NEXT_PUBLIC_CONTACT_EMAIL 로 설정한다(없으면 표시하지 않음). */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
/** 수업 생성 후 이 기간이 지나면 삭제한다(supabase/002_privacy.sql 의 purge_old_sessions 예약과 같은 값). */
export const RETENTION_DAYS = 180;
