// 관찰자 기록을 교수 메일로 보냅니다 (네이버 SMTP).
// Vercel 환경 변수: NAVER_USER (네이버 아이디), NAVER_PASS (네이버 비밀번호 또는 애플리케이션 비밀번호)
// 받는 사람은 항상 NAVER_USER 본인 메일이라, 다른 주소로 보내는 데 쓸 수 없습니다.
const nodemailer = require("nodemailer");

const FIELDS = ["라운드", "카드", "수행자", "압박자", "관찰자(보낸 사람)", "보낸 시각"];
const clip = (v, n) => String(v == null ? "" : v).slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ success: false, message: "POST만 받습니다" });
  const id = (process.env.NAVER_USER || "").replace(/@naver\.com$/i, "").trim();
  const pass = process.env.NAVER_PASS || "";
  if (!id || !pass) return res.status(500).json({ success: false, message: "메일 설정이 아직 없습니다" });

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b && typeof b === "object" ? b : {};
  const record = clip(b["관찰 기록"], 12000);
  if (!record.trim()) return res.status(400).json({ success: false, message: "기록이 비어 있습니다" });

  const addr = `${id}@naver.com`;
  const subject = clip(b.subject, 200).replace(/[\r\n]+/g, " ") || "[15주차 롤플레잉] 관찰 기록";
  const text = FIELDS.map(k => `${k}: ${clip(b[k], 200)}`).join("\n") + "\n\n" + record;

  try {
    const t = nodemailer.createTransport({ host: "smtp.naver.com", port: 465, secure: true, auth: { user: id, pass } });
    await t.sendMail({ from: `"롤플레잉 웹앱" <${addr}>`, to: addr, subject, text });
    return res.status(200).json({ success: true });
  } catch (e) {
    console.error("send failed:", e && e.code, e && e.response);
    const code = (e && (e.responseCode || e.code)) || "?";
    const hint = e && e.code === "EAUTH" ? "네이버 로그인 실패: IMAP/SMTP 사용 설정 또는 비밀번호 확인" : "메일 서버 오류";
    return res.status(502).json({ success: false, message: `${hint} (${code})` });
  }
};
