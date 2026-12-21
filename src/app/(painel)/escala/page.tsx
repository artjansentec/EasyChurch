import Link from "next/link";
import { Suspense } from "react";
import { escalaDoDomingo, resumoDoMes, type StatusDomingo } from "@/casos-de-uso/escala";
import { BotaoCopiar, BotaoGerar, BotaoRefazerDomingo } from "@/components/escala/botoes";
import { AcoesCelular, Cabecalho, Carregando, Cartao, classeBotao, cx, Rotulo, Selo, Vazio } from "@/components/ui";
import {
  diaPorExtenso,
  formatarBR,
  hojeBrasilia,
  mesCurto,
  mesPorExtenso,
  proximoDomingo,
  somarDias,
  somarMeses,
  ultimoDiaDoMes,
} from "@/domain/datas";
import { exigirLogin, temPermissao } from "@/lib/auth";

// Figma: "02 Escala" (celular) e "Desktop · Escala".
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
  const selecionado = domingos.find((d) => d.data === data)!;
  const anterior = somarDias(data, -7);
  const seguinte = somarDias(data, 7);
  const escala = await escalaDoDomingo(data);
  const podeEditar = temPermissao(usuario, "escala");
  const fimGeracao = ultimoDiaDoMes(`${somarMeses(hoje.slice(0, 7), 2)}-01`);

  const acoes = (
    <>
      {podeEditar && <BotaoGerar inicio={hoje} fim={fimGeracao} />}
      <Link href="/escala/equilibrio" className={classeBotao("secundario")}>
        Equilíbrio
      </Link>
      <Link href={`/imprimir/escala?mes=${mes}`} className={classeBotao("secundario")}>
        Imprimir mês
      </Link>
      <BotaoCopiar texto={escala.texto} />
    </>
  );

  return (
    <>
      <Cabecalho
        titulo="Escala"
        subtitulo={
          <span className="flex items-center gap-2">
            <Link href={`/escala?mes=${somarMeses(mes, -1)}`} aria-label="Mês anterior" className="px-1 hover:text-texto">
              ‹
            </Link>
            <span className="lg:hidden">
              {mesCurto(`${mes}-01`).replace(/^./, (c) => c.toUpperCase())} {mes.slice(0, 4)}
            </span>
            <span className="hidden lg:inline">{mesPorExtenso(`${mes}-01`)} · gerada com carga equilibrada</span>
            <Link href={`/escala?mes=${somarMeses(mes, 1)}`} aria-label="Próximo mês" className="px-1 hover:text-texto">
              ›
            </Link>
          </span>
        }
        acoes={acoes}
      />

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,320px)] lg:gap-6">
        {/* Domingos do mês */}
        <section className="hidden min-w-0 lg:block">
          <Rotulo>Domingos</Rotulo>
          <ul className="mt-3 flex flex-col gap-3">
            {domingos.map((d) => {
              const sel = d.data === data;
              return (
                <li key={d.data}>
                  <Link
                    href={`/escala?mes=${mes}&data=${d.data}`}
                    className={cx(
                      "flex items-center gap-3 rounded-2xl border bg-superficie px-4 py-3 lg:py-3.5",
                      sel ? "border-dourado" : "border-borda hover:border-dourado/50",
                    )}
                  >
                    <span className={cx("font-titulo text-[28px] leading-none font-bold", sel && "text-dourado-texto")}>
                      {d.data.slice(8, 10)}
                    </span>
                    <span className="flex flex-col items-start gap-1">
                      <span className="text-[13px] text-suave">{mesCurto(d.data)} · domingo</span>
                      <SeloStatus status={d.status} faltam={d.faltam} indisponiveis={d.indisponiveis} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Funções do domingo escolhido */}
        <Cartao className="p-5 lg:p-6">
          <div className="flex items-center justify-between border-b border-borda pb-4">
            <div className="flex items-center gap-2">
              {anterior && (
                <Link href={`/escala?mes=${anterior.slice(0, 7)}&data=${anterior}`} aria-label="Domingo anterior" className="text-xl text-suave lg:hidden">
                  ‹
                </Link>
              )}
              <div>
              <p className="text-xs font-bold text-suave lg:hidden">
                {data === proximo ? "Próximo domingo" : "Domingo"}
              </p>
              <h2 className="font-titulo text-xl font-bold">
                <span className="lg:hidden">{formatarBR(data)}</span>
                <span className="hidden lg:inline">Domingo, {diaPorExtenso(data)}</span>
              </h2>
              </div>
              {seguinte && (
                <Link href={`/escala?mes=${seguinte.slice(0, 7)}&data=${seguinte}`} aria-label="Próximo domingo" className="text-xl text-suave lg:hidden">
                  ›
                </Link>
              )}
            </div>
            <span className="hidden text-xs font-bold text-suave lg:inline">Backup</span>
            <span className="lg:hidden">
              <SeloStatus status={selecionado.status} faltam={selecionado.faltam} indisponiveis={selecionado.indisponiveis} />
            </span>
          </div>

          {!escala.temCulto ? (
            <p className="py-8 text-center text-suave">Sem culto neste domingo.</p>
          ) : !escala.gerada ? (
            <div className="py-6">
              <Vazio>A escala deste domingo ainda não foi gerada.</Vazio>
            </div>
          ) : (
            <ul>
              {escala.linhas.map(({ funcao, vagas }) => (
                <li key={funcao.id} className="flex items-center gap-3 border-b border-borda py-3.5 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-suave">{funcao.nome}</p>
                    <p className="truncate text-base font-bold">
                      {vagas.length === 0 ? (
                        <span className="text-vermelho">a definir</span>
                      ) : (
                        vagas.map((v, i) => (
                          <span key={v.id}>
                            {i > 0 && " e "}
                            {v.pessoa ?? <span className="text-vermelho">a definir</span>}
                            {v.visitante && <span className="ml-1 text-xs font-normal text-suave">(visitante)</span>}
                            {v.indisponivel && (
                              <span className="ml-1.5 rounded-full bg-vermelho-claro px-2 py-0.5 align-middle text-[11px] font-bold text-vermelho">
                                não pode · trocar
                              </span>
                            )}
                          </span>
                        ))
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-bold text-suave lg:hidden">Backup</p>
                    <p className="text-sm text-suave">{[...new Set(vagas.map((v) => v.backup ?? "—"))].join(" · ")}</p>
                  </div>
                  {podeEditar && data >= hoje && (
                    <div className="flex flex-col gap-1">
                      {vagas.map((v) => (
                        <Link
                          key={v.id}
                          href={`/escala/trocar/${v.id}`}
                          aria-label={`Trocar ${v.pessoa ?? funcao.nome}`}
                          className="rounded-lg bg-dourado-claro px-3 py-1.5 text-center text-[13px] font-bold text-dourado-texto hover:brightness-97 lg:px-4"
                        >
                          <span className="lg:hidden">⇄</span>
                          <span className="hidden lg:inline">{vagas.length > 1 ? `Trocar ${v.pessoa ?? ""}` : "Trocar"}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {podeEditar && escala.temCulto && data >= hoje && (
            <BotaoRefazerDomingo key={data} data={data} gerada={escala.gerada} />
          )}
        </Cartao>

        {/* Prévia do WhatsApp */}
        <Cartao className="hidden flex-col p-5 lg:flex">
          <h3 className="text-[15px] font-bold">Prévia do WhatsApp</h3>
          <pre className="mt-4 rounded-xl bg-whats p-3.5 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">
            {escala.texto ?? "Sem texto para este domingo."}
          </pre>
          <div className="mt-auto pt-6">
            <BotaoCopiar texto={escala.texto} className="w-full" />
          </div>
        </Cartao>
      </div>

      <AcoesCelular>
        <BotaoCopiar texto={escala.texto} className="flex-1" />
        {podeEditar && <BotaoGerar inicio={hoje} fim={fimGeracao} rotulo="Gerar meses" className="flex-1" />}
      </AcoesCelular>
    </>
  );
}

function SeloStatus({ status, faltam, indisponiveis }: { status: StatusDomingo; faltam: number; indisponiveis: number }) {
  // Alguém escalado marcou depois que não pode: o mais urgente.
  if (indisponiveis > 0 && status !== "sem_culto") {
    return (
      <span className="flex flex-wrap gap-1">
        <Selo tom="vermelho">{indisponiveis === 1 ? "1 pessoa não pode" : `${indisponiveis} não podem`}</Selo>
        {status === "incompleta" && <Selo tom="vermelho">{faltam === 1 ? "Falta 1" : `Faltam ${faltam}`}</Selo>}
      </span>
    );
  }
  switch (status) {
    case "completa":
      return <Selo tom="verde">Publicada</Selo>;
    case "proximo":
      return <Selo tom="dourado">Próximo</Selo>;
    case "incompleta":
      return <Selo tom="vermelho">{faltam === 1 ? "Falta 1 função" : `Faltam ${faltam} funções`}</Selo>;
    case "sem_culto":
      return <Selo>Sem culto</Selo>;
    default:
      return <Selo>Não gerada</Selo>;
  }
}
