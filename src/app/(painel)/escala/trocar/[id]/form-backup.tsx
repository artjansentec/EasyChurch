"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { trocarBackupAction } from "@/actions/escala";
import { Botao } from "@/components/ui";
import { CartaoOpcao, OutrasPessoas, vezes, type Opcao, type OutraOpcao } from "./form-troca";

/** Escolhe outro backup. O titular não muda; ao salvar, volta para a escala. */
export function FormBackup(props: { escalacaoId: number; opcoes: Opcao[]; outrasPessoas: OutraOpcao[]; voltar: string }) {
  const { opcoes, outrasPessoas } = props;
  const router = useRouter();
  const [escolhido, setEscolhido] = useState<number | null>(opcoes[0]?.pessoaId ?? null);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const nome = [...opcoes, ...outrasPessoas].find((o) => o.pessoaId === escolhido)?.nome;

  function confirmar() {
    if (escolhido === null) return;
    setErro(null);
    iniciar(async () => {
      const r = await trocarBackupAction({ escalacaoId: props.escalacaoId, pessoaId: escolhido });
      if (!r.ok) return setErro(r.erro);
      router.push(props.voltar);
    });
  }

  if (opcoes.length === 0 && outrasPessoas.length === 0) {
    return <p className="mt-6 text-sm text-suave">Ninguém mais disponível para ser backup desta função neste domingo.</p>;
  }

  return (
    <div className="mt-6 flex flex-col gap-3">
      {opcoes.map((o) => (
        <CartaoOpcao
          key={o.pessoaId}
          opcao={o}
          selecionado={escolhido === o.pessoaId}
          onClick={() => setEscolhido(o.pessoaId)}
          detalhe={[
            o.nivel === "gosta" ? "Gosta" : "Pode fazer",
            vezes(o.vezesNaFuncao),
            o.acumula && "já tem função no dia",
            o.jaEBackup && "já é backup no dia",
          ]
            .filter(Boolean)
            .join(" · ")}
        />
      ))}
      {opcoes.length === 0 && (
        <p className="text-sm text-suave">Ninguém com preferência pela função está livre. Escolha em Outras pessoas.</p>
      )}
      <OutrasPessoas lista={outrasPessoas} escolhido={escolhido} onEscolher={setEscolhido} abrir={opcoes.length === 0} />
      <Botao className="mt-4 w-full" disabled={pendente || escolhido === null} onClick={confirmar}>
        {pendente ? "Salvando…" : nome ? `Deixar ${nome} de backup` : "Escolha quem fica de backup"}
      </Botao>
      {erro && <p className="text-sm text-vermelho">{erro}</p>}
      <p className="text-center text-xs text-suave">Esta vaga não muda se a escala for gerada de novo.</p>
    </div>
  );
}
