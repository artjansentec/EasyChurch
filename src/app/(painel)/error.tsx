"use client";

import { useEffect } from "react";
import { TelaAviso } from "@/components/tela-aviso";
import { Botao, BotaoLink } from "@/components/ui";

// Erro inesperado numa tela do painel: mensagem simples, sem detalhes técnicos.
// O código (digest) ajuda a achar o erro nos registros da Vercel.
export default function ErroPainel({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const codigo = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <TelaAviso
      titulo="Algo deu errado"
      texto={
        <>
          Não foi possível abrir esta tela agora. Tente de novo em instantes.
          {codigo && <span className="mt-2 block text-xs">Código do erro: {codigo}</span>}
        </>
      }
    >
      <Botao onClick={() => retry()}>Tentar de novo</Botao>
      <BotaoLink href="/escala" variante="secundario">
        Voltar ao início
      </BotaoLink>
    </TelaAviso>
  );
}
