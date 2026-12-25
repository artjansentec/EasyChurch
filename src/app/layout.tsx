import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EasyChurch",
  description: "Escalas, eventos e avisos da Igreja de Cristo",
  // iPhone: "Adicionar à Tela de Início" abre como app, com o ícone da cruz.
  appleWebApp: { capable: true, title: "EasyChurch", statusBarStyle: "default" },
  icons: { icon: "/icone-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#f4f6fb" };

// Aplica o tema e o menu recolhido salvos antes da primeira pintura (evita piscar).
const scriptTema = `try{var c=document.documentElement.classList;if(localStorage.getItem("tema")==="escuro")c.add("dark");if(localStorage.getItem("menu")==="recolhido")c.add("menu-recolhido")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${manrope.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
