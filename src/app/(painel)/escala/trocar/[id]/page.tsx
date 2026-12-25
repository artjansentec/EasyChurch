import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dadosDaTroca } from "@/casos-de-uso/escala";
import { IconeBackup, IconeEscalado } from "@/components/icones";
import { Carregando, cx } from "@/components/ui";
import { formatarBR } from "@/domain/datas";
import { exigirLogin, temPermissao } from "@/lib/auth";
import { FormBackup } from "./form-backup";
import { FormTroca } from "./form-troca";

// Figma: "03 Trocar pessoa". Com ?quem=backup, troca só o backup.
export default function PaginaTroca(props: PageProps<"/escala/trocar/[id]">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/escala/trocar/[id]">) {
  const usuario = await exigirLogin();
  const id = Number((await params).id);
  const dados = Number.isInteger(id) && id > 0 ? await dadosDaTroca(id) : null;
  if (!dados) notFound();
  const { escalacao, titular, backup } = dados;
  const trocaBackup = titular !== null && (await searchParams).quem === "backup";
  const nomeFuncao = dados.nomeFuncao ?? dados.funcao.nome;
  const voltar = `/escala?mes=${escalacao.data.slice(0, 7)}&data=${escalacao.data}`;

  return (
    <div className="mx-auto max-w-lg">
      {/* Celular: gaveta que sobe de baixo sobre um fundo escurecido (como no Figma). */}
      <Link href={voltar} aria-label="Fechar" className="fixed inset-0 z-30 bg-noite/50 lg:hidden" />
      <Link href={voltar} className="hidden text-sm text-suave hover:text-texto lg:inline">
        ‹ Voltar para a escala
      </Link>
      <div className="fixed inset-x-0 bottom-0 z-40 max-h-[88dvh] overflow-y-auto rounded-t-3xl border-t border-borda bg-superficie p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl lg:static lg:mt-4 lg:max-h-none lg:rounded-3xl lg:border lg:p-7 lg:shadow-sm">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-borda lg:hidden" />
        <h1 className="text-xl font-bold">
          {titular ? "Trocar" : "Escalar"} {nomeFuncao} · {formatarBR(escalacao.data).slice(0, 5)}
        </h1>
        {titular && (
          <nav aria-label="Quem trocar" className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-fundo p-1">
            <Aba href={`/escala/trocar/${id}`} atual={!trocaBackup} rotulo="Escalado" nome={titular} />
            <Aba href={`/escala/trocar/${id}?quem=backup`} atual={trocaBackup} rotulo="Backup" nome={backup ?? "sem backup"} />
          </nav>
        )}
        <p className="mt-4 text-sm text-suave">
          {!titular
            ? "Esta vaga ainda está sem ninguém."
            : trocaBackup
              ? `${titular} continua escalado. Escolha quem fica de backup.`
              : `Use quando ${titular} não puder: o dia fica marcado como indisponível para essa pessoa.`}
        </p>
        {dados.passou || !temPermissao(usuario, "escala") ? (
          <p className="mt-6 text-sm text-suave">
            {dados.passou ? "Este domingo já passou." : "Você não tem permissão para mudar a escala."}
          </p>
        ) : trocaBackup ? (
          <FormBackup
            key={`${escalacao.pessoaId}-${escalacao.backupPessoaId}`}
            escalacaoId={escalacao.id!}
            opcoes={dados.paraBackup}
            outrasPessoas={dados.outrasParaBackup}
            voltar={voltar}
          />
        ) : (
          <FormTroca
            escalacaoId={escalacao.id!}
            temTitular={titular !== null}
            funcao={nomeFuncao}
            semanas={dados.janelaSemanas}
            previsto={dados.previsto}
            outras={dados.outras}
            outrasPessoas={dados.outrasPessoas}
            previstoFora={dados.previstoFora}
            voltar={voltar}
          />
        )}
      </div>
    </div>
  );
}

function Aba({ href, atual, rotulo, nome }: { href: string; atual: boolean; rotulo: "Escalado" | "Backup"; nome: string }) {
  const Icone = rotulo === "Escalado" ? IconeEscalado : IconeBackup;
  return (
    <Link
      href={href}
      replace
      aria-current={atual ? "page" : undefined}
      className={cx("min-w-0 rounded-xl px-3 py-2", atual ? "bg-superficie shadow-sm" : "text-suave hover:text-texto")}
    >
      <span className={cx("flex items-center gap-1.5 text-[11px] font-bold", atual && "text-dourado-texto")}>
        <Icone className="size-3.5" /> {rotulo}
      </span>
      <span className="block truncate text-sm font-bold">{nome}</span>
    </Link>
  );
}
