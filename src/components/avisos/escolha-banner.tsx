"use client";

import { useRouter } from "next/navigation";
import { Selecao } from "../campos";

/** Troca o aviso mostrado em Avisos (escala de domingo ou um evento), guardando a escolha no endereço. */
export function irParaBanner(router: ReturnType<typeof useRouter>, banner: string) {
  const q = new URLSearchParams(window.location.search);
  q.set("banner", banner);
  q.delete("lembrete"); // escolher pelo seletor mostra o aviso do evento, sem "faltam N dias"
  router.replace(`/avisos?${q}`, { scroll: false });
}

export function EscolhaBanner({
  atual,
  opcoes,
}: {
  atual: string;
  opcoes: { value: string; label: string; detalhe?: string }[];
}) {
  const router = useRouter();
  return (
    <Selecao
      rotulo="Qual aviso?"
      value={atual}
      opcoes={opcoes}
      onChange={(v) => irParaBanner(router, v)}
    />
  );
}
