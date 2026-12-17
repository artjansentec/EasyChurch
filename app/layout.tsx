import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EasyChurch",
  description: "Escalas, eventos e avisos da Igreja de Cristo",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
