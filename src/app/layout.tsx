import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], weight: ["700"] });

export const metadata: Metadata = {
  title: "EasyChurch",
  description: "Escalas, eventos e avisos da Igreja de Cristo",
  // iPhone: "Adicionar à Tela de Início" abre como app, com o ícone da cruz.
  appleWebApp: { capable: true, title: "EasyChurch", statusBarStyle: "default" },
  icons: { icon: "/icone-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#f7f5f0" };

// Aplica o tema salvo antes da primeira pintura (evita piscar).
const scriptTema = `try{if(localStorage.getItem("tema")==="escuro")document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
