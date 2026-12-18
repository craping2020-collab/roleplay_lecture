"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** 텍스트(주소)를 QR 코드로 그린다. 생성 결과는 라이브러리가 만든 SVG라 그대로 넣어도 안전하다. */
export default function QrSvg({ text, size = 200, label }: { text: string; size?: number; label?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let off = false;
    QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#17130f", light: "#ffffff" } })
      .then((s) => { if (!off) setSvg(s); })
      .catch(() => { if (!off) setSvg(""); });
    return () => { off = true; };
  }, [text]);
  return (
    <div className="qr" role="img" aria-label={label ?? "입장 QR 코드"} style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }} />
  );
}
