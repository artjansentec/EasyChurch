import Link from "next/link";
import { Suspense } from "react";
import { escalaDoDomingo, resumoDoMes } from "@/casos-de-uso/escala";
import { BotaoCopiar, BotaoGerar, BotaoRefazerDomingo } from "@/components/escala/botoes";
import { AvisoEscala, type Pendencia } from "@/components/escala/aviso-escala";
import { type Cartao, CartaoFuncao, montarCartoes } from "@/components/escala/cartao-funcao";
import { AcoesCelular, Carregando, classeBotao, cx } from "@/components/ui";
import {
  diaPorExtenso,
  hojeBrasilia,
  mesPorExtenso,
  proximoDomingo,
  somarMeses,
  ultimoDiaDoMes,
} from "@/domain/datas";
import { mapaSeguidoras } from "@/domain/escala/juntas";
import { exigirLogin, temPermissao } from "@/lib/auth";

// Um domingo por vez: aviso com o que falta resolver e um cartão por vaga.
export default function PaginaEscala(props: PageProps<"/escala">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/escala">["searchParams"] }) {
  const usuario = await exigirLogin();
  const sp = await searchParams;
  const hoje = hojeBrasilia();
  const proximo = proximoDomingo(hoje);
  const mes = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : proximo.slice(0, 7);
  const domingos = await resumoDoMes(mes);
  const pedido = typeof sp.data === "string" ? sp.data : null;
  const data =
    domingos.find((d) => d.data === pedido)?.data ??
    domingos.find((d) => d.data === proximo)?.data ??
    domingos.find((d) => d.data >= hoje)?.data ??
    domingos[0].data;
  const escala = await escalaDoDomingo(data);
  const podeEditar = temPermissao(usuario, "escala");
  const podeTrocar = podeEditar && data >= hoje;
  const fimGeracao = ultimoDiaDoMes(`${somarMeses(hoje.slice(0, 7), 2)}-01`);
  const cartoes = montarCartoes(escala.linhas, mapaSeguidoras(escala.linhas.map((l) => l.funcao)));

  return (
    <>
      <div aria-hidden className="cena-culto pointer-events-none absolute inset-x-0 top-0 h-[300px] lg:h-[460px]" />
      <div className="relative flex flex-col gap-5">
        <header className="flex flex-col items-start gap-4 lg:gap-5 lg:pt-5 lg:pb-12">
          <h1 className="text-[30px] leading-[1.08] font-extrabold tracking-tight lg:text-[46px] lg:tracking-[-1.4px]">
            Domingo, {diaPorExtenso(data)}
          </h1>
          <nav aria-label="Escolher o domingo" className="flex flex-wrap items-center gap-1.5">
            <Seta href={`/escala?mes=${somarMeses(mes, -1)}`} rotulo="Mês anterior" lado="esquerda" />
            {domingos.map((d) => {
              const sel = d.data === data;
              const resolver = d.data >= hoje && (d.indisponiveis > 0 || d.status === "incompleta");
              const vazio = d.status === "sem_culto" || d.status === "nao_gerada";
              const situacao = resolver
                ? ", falta resolver"
                : d.status === "sem_culto"
                  ? ", sem culto"
                  : d.status === "nao_gerada"
                    ? ", não gerada"
                    : "";
              return (
                <Link
                  key={d.data}
                  href={`/escala?mes=${mes}&data=${d.data}`}
                  aria-current={sel ? "date" : undefined}
                  aria-label={`Domingo, ${diaPorExtenso(d.data)}${situacao}`}
                  title={situacao ? situacao.slice(2).replace(/^./, (c) => c.toUpperCase()) : undefined}
                  className={cx(
                    "grid h-12 min-w-[42px] place-items-center rounded-[10px] px-2 text-lg font-bold transition lg:min-w-[60px]",
                    sel ? "bg-dourado text-no-dourado" : "bg-superficie hover:bg-dourado-claro",
                    !sel && resolver && "text-vermelho",
                    !sel && !resolver && vazio && "font-medium text-suave",
                    resolver && "shadow-[inset_0_-4px_0_#cf3f55]",
                  )}
                >
                  {Number(d.data.slice(8, 10))}
                </Link>
              );
            })}
            <Seta href={`/escala?mes=${somarMeses(mes, 1)}`} rotulo="Próximo mês" lado="direita" />
            <span className="ml-2 text-[15px] font-semibold max-lg:w-full">{mesPorExtenso(`${mes}-01`)}</span>
          </nav>
        </header>

        {!escala.temCulto ? (
          <Recado>Sem culto neste domingo.</Recado>
        ) : !escala.gerada ? (
          <Recado>
            A escala deste domingo ainda não foi gerada.
            {podeTrocar && <BotaoRefazerDomingo key={data} data={data} gerada={false} />}
          </Recado>
        ) : (
          <>
            <AvisoEscala
              key={data}
              pendencias={data >= hoje ? listarPendencias(cartoes) : []}
              podeEditar={podeTrocar}
              total={cartoes.filter((c) => c.vaga?.pessoa).length}
            />
            <div className="@container">
              <ul className="grid grid-cols-2 gap-2.5 @xl:grid-cols-4 @min-[65rem]:grid-cols-[repeat(auto-fit,minmax(122px,1fr))]">
                {cartoes.map(({ chave, ...c }) => (
                  <CartaoFuncao key={chave} chave={chave} {...c} podeTrocar={podeTrocar} />
                ))}
              </ul>
            </div>
          </>
        )}

        <div className="flex flex-wrap items-start gap-2 pt-1">
          <div className="contents max-lg:hidden">
            <BotaoCopiar texto={escala.texto} rotulo="Copiar texto para o WhatsApp" />
          </div>
          <Link href={`/imprimir/escala?mes=${mes}`} className={classeBotao("secundario")}>
            Imprimir mês
          </Link>
          {podeEditar && (
            <div className="contents max-lg:hidden">
              <BotaoGerar inicio={hoje} fim={fimGeracao} />
            </div>
          )}
          <Link href="/escala/equilibrio" className={classeBotao("secundario")}>
            Equilíbrio
          </Link>
          {podeTrocar && escala.gerada && escala.temCulto && <BotaoRefazerDomingo key={data} data={data} gerada />}
        </div>

        {escala.texto && (
          <details className="rounded-xl border border-borda bg-superficie">
            <summary className="cursor-pointer px-5 py-3.5 text-sm font-bold">Ver o texto do WhatsApp</summary>
            <pre className="mx-5 mb-5 max-w-xl rounded-xl bg-whats p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap">
              {escala.texto}
            </pre>
          </details>
        )}
      </div>

      <AcoesCelular>
        <BotaoCopiar texto={escala.texto} className="flex-1" />
        {podeEditar && <BotaoGerar inicio={hoje} fim={fimGeracao} rotulo="Gerar meses" className="flex-1" />}
      </AcoesCelular>
    </>
  );
}

/** O que resolver primeiro: quem não pode, depois vaga vazia, depois backup que não pode. */
function listarPendencias(cartoes: Cartao[]): Pendencia[] {
  const naoPode: Pendencia[] = [];
  const vazias: Pendencia[] = [];
  const backups: Pendencia[] = [];
  for (const { nome: funcao, vaga } of cartoes) {
    const base = { escalacaoId: vaga?.id ?? null, funcao, backup: null };
    if (!vaga?.pessoa) vazias.push({ ...base, tipo: "vazia", nome: null });
    else if (vaga.indisponivel) {
      const backup =
        vaga.backup && vaga.backupId && !vaga.backupIndisponivel ? { id: vaga.backupId, nome: vaga.backup } : null;
      naoPode.push({ ...base, tipo: "nao_pode", nome: vaga.pessoa, backup });
    } else if (vaga.backupIndisponivel) backups.push({ ...base, tipo: "backup_nao_pode", nome: vaga.backup });
  }
  return [...naoPode, ...vazias, ...backups];
}

function Seta({ href, rotulo, lado }: { href: string; rotulo: string; lado: "esquerda" | "direita" }) {
  return (
    <Link
      href={href}
      aria-label={rotulo}
      title={rotulo}
      className="grid h-12 w-8 lg:w-10 place-items-center rounded-[10px] text-suave hover:bg-superficie hover:text-texto"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden>
        <path d={lado === "esquerda" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
      </svg>
    </Link>
  );
}

function Recado({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 rounded-xl border border-borda bg-superficie py-3 pr-3 pl-5 text-[17px] font-semibold">
      {children}
    </div>
  );
}
