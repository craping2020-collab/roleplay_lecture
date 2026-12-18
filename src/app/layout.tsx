import type { Metadata, Viewport } from "next";
import "./original.css";
import "./extra.css";
import "./theme.css";

export const metadata: Metadata = {
  title: "압박 롤플레잉",
  description: "압박 상황 대응 훈련을 위한 수업용 롤플레잉 도구",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700;800&family=Black+Han+Sans&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
