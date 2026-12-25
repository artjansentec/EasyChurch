"use client";

import "./globals.css";

// Último recurso: erro no layout principal. Precisa do próprio <html>.
export default function ErroGeral({ retry }: { retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="grid min-h-dvh place-items-center bg-fundo p-6 text-center font-sans text-texto">
        <div>
          <h1 className="text-2xl font-bold">Algo deu errado</h1>
          <p className="mt-2 text-sm text-suave">O EasyChurch não conseguiu abrir agora. Tente de novo em instantes.</p>
          <button onClick={() => retry()} className="mt-6 rounded-xl bg-dourado px-5 py-3 text-sm font-bold text-no-dourado">
            Tentar de novo
          </button>
        </div>
      </body>
    </html>
  );
}
