import Link from "next/link";
import { Suspense } from "react";
import { resumoDoMes } from "@/casos-de-uso/escala";
import { AlternarCulto } from "@/components/agenda/alternar-culto";
import { chamadaDoEvento, ehTipoEvento, periodoDoEvento, quandoDoEvento, rotuloDoTipo } from "@/lib/eventos";
import { FormEvento } from "@/components/agenda/form-evento";
import { fundosEmUso } from "@/casos-de-uso/fundos";
import { Banner } from "@/components/banner";
import { BotaoLink, Cabecalho, Carregando, Cartao, classeBotao, cx, Rotulo } from "@/components/ui";
import { IGREJA } from "@/config/igreja";
import { escaladosComFuncao } from "@/db/repos/escala";
import { indisponiveisEntre } from "@/db/repos/pessoas";
import { quemNaoPodeEm } from "@/domain/escala/conflitos";
import { buscarEvento, contarDaSerie, listarEventos } from "@/db/repos/eventos";
import { ehRepeticao, rotuloDaRepeticao } from "@/lib/repeticao";
import { juntarNomes } from "@/domain/mensagem/escala";
import {
  diasEntre,
  formatarBR,
  hojeBrasilia,
  mesCurto,
  mesPorExtenso,
  paraData,
  somarDias,
  somarMeses,
  ultimoDiaDoMes,
} from "@/domain/datas";
import { exigirLogin, temPermissao } from "@/lib/auth";

// Figma: "06 Agenda e eventos" (celular) e "Desktop · Agenda".
export default function PaginaAgenda(props: PageProps<"/agenda">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={props.searchParams} />
    </Suspense>
  );
}

const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Data e hora de Brasília de um timestamp. */
function emBrasilia(d: Date) {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

function horaCurta(hora: string) {
  const [h, m] = hora.split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/agenda">["searchParams"] }) {
  const usuario = await exigirLogin();
  const sp = await searchParams;
  const hoje = hojeBrasilia();
  const mes = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : hoje.slice(0, 7);
  const inicioMes = `${mes}-01`;
  const fimMes = ultimoDiaDoMes(inicioMes);
  const podeEditar = temPermissao(usuario, "escala");

  // Grade do calendário: do domingo antes do dia 1 até o sábado depois do último dia.
  const inicioGrade = somarDias(inicioMes, -paraData(inicioMes).getUTCDay());
  const fimGrade = somarDias(fimMes, 6 - paraData(fimMes).getUTCDay());

  const [domingos, eventosMes, proximosEventos, escalados, emUso, indisponiveis] = await Promise.all([
    resumoDoMes(mes),
    listarEventos(new Date(`${inicioGrade}T00:00:00-03:00`), new Date(`${somarDias(fimGrade, 1)}T00:00:00-03:00`)),
    listarEventos(new Date(`${hoje}T00:00:00-03:00`), new Date(`${somarDias(hoje, 120)}T00:00:00-03:00`)),
    escaladosComFuncao(inicioGrade, fimGrade),
    fundosEmUso(),
    indisponiveisEntre(inicioGrade, fimGrade),
  ]);

  // Quem marcou que não pode no domingo (sem o motivo, que nem é mostrado).
  const naoPodeNoDia = (d: string) => quemNaoPodeEm(indisponiveis, d);
  const textoNaoPode = (d: string) => juntarNomes(naoPodeNoDia(d).map((p) => p.apelido || p.nome));

  // Quem está em cada domingo, uma linha por função (Ajudantes juntam os dois nomes).
  // `naoPode`: alguém da linha marcou depois que não pode nesse dia.
  const escalaDoDia = (d: string) => {
    const ausentes = new Set(naoPodeNoDia(d).map((p) => p.pessoaId));
    const linhas = new Map<number, { emoji: string; funcao: string; nomes: string[]; naoPode: boolean }>();
    for (const e of escalados.filter((x) => x.data === d)) {
      const l = linhas.get(e.funcaoId) ?? { emoji: e.emoji, funcao: e.funcao, nomes: [], naoPode: false };
      l.nomes.push(e.apelido || e.nome);
      if (e.pessoaId !== null && ausentes.has(e.pessoaId)) l.naoPode = true;
      linhas.set(e.funcaoId, l);
    }
    return [...linhas.values()].map((l) => ({ ...l, texto: juntarNomes(l.nomes) }));
  };
  const eventos = eventosMes.map((e) => ({ ...e, ...emBrasilia(e.inicio) }));

  const idEvento = Number(sp.evento);
  const selecionado = Number.isInteger(idEvento) && idEvento > 0 ? await buscarEvento(idEvento) : undefined;
  // Evento que se repete: a regra ("Toda semana (sábado)") e quantas datas faltam, esta inclusive.
  const serieDoSelecionado =
    selecionado?.serieId && ehRepeticao(selecionado.repeticao)
      ? {
          rotulo: rotuloDaRepeticao(selecionado.repeticao, emBrasilia(selecionado.inicio).data),
          restantes: await contarDaSerie(selecionado.serieId, selecionado.inicio),
        }
      : undefined;
  const novo = sp.novo === "1" && podeEditar;
  const editar = sp.editar === "1" && podeEditar && !!selecionado;
  const destaque = selecionado ?? proximosEventos[0];
  const destaqueBR = destaque ? emBrasilia(destaque.inicio) : null;
  const base = `/agenda?mes=${mes}`;
  // Fundo próprio do evento, senão o padrão dos eventos.
  const fundoDoDestaque = destaque?.fundoId ?? emUso.evento;

  // Lista do mês (celular): domingos com quem está escalado e os eventos.
  const listaMes = [
    ...domingos.map((d) => ({ tipo: "domingo" as const, data: d.data, d })),
    ...eventos.filter((e) => e.data.startsWith(mes) || (e.data < inicioMes && (e.ate ?? "") >= inicioMes)).map((e) => ({ tipo: "evento" as const, data: e.data, e })),
  ].sort((a, b) => a.data.localeCompare(b.data));

  const dias: string[] = [];
  for (let d = inicioGrade; d <= fimGrade; d = somarDias(d, 1)) dias.push(d);

  // "+ Evento" num dia do calendário já abre o formulário com aquela data.
  const dataNova = typeof sp.data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.data) ? sp.data : hoje;
  const painelEvento = novo ? (
    <Cartao className="p-6">
      <h2 className="mb-4 font-titulo text-xl font-bold">Novo evento</h2>
      <FormEvento inicial={{ titulo: "", data: dataNova, hora: "19:00", local: "", descricao: "", tipo: "evento", ate: "" }} aoTerminar={base} />
    </Cartao>
  ) : editar && selecionado ? (
    <Cartao className="p-6">
      <h2 className="mb-4 font-titulo text-xl font-bold">Editar evento</h2>
      <FormEvento
        inicial={{
          id: selecionado.id,
          titulo: selecionado.titulo,
          ...emBrasilia(selecionado.inicio),
          local: selecionado.local ?? "",
          descricao: selecionado.descricao ?? "",
          tipo: ehTipoEvento(selecionado.tipo) ? selecionado.tipo : "evento",
          ate: selecionado.ate ?? "",
          serie: serieDoSelecionado,
        }}
        aoTerminar={`${base}&evento=${selecionado.id}`}
      />
    </Cartao>
  ) : destaque && destaqueBR ? (
    <Cartao className="flex flex-col p-6">
      <h2 className="font-titulo text-xl font-bold">{destaque.titulo}</h2>
      <div className="mt-4">
        <Banner
          chamada={chamadaDoEvento(destaque.tipo)}
          titulo={destaque.titulo}
          quando={quandoDoEvento(destaqueBR.data, horaCurta(destaqueBR.hora), destaque.ate)}
          rodape={IGREJA.nome}
          fundoUrl={fundoDoDestaque ? `/api/banner/fundo/${fundoDoDestaque}` : null}
        />
      </div>
      <dl className="mt-5 grid gap-3 text-sm">
        <div>
          <dt className="text-xs text-suave">Tipo</dt>
          <dd className="font-bold">{rotuloDoTipo(ehTipoEvento(destaque.tipo) ? destaque.tipo : "evento")}</dd>
        </div>
        <div>
          <dt className="text-xs text-suave">Data</dt>
          <dd className="font-bold">
            {destaque.ate && destaque.ate > destaqueBR.data
              ? `${formatarBR(destaqueBR.data)} a ${formatarBR(destaque.ate)} · início ${horaCurta(destaqueBR.hora)}`
              : `${formatarBR(destaqueBR.data)} · ${horaCurta(destaqueBR.hora)}`}
          </dd>
        </div>
        {destaque.serieId && ehRepeticao(destaque.repeticao) && (
          <div>
            <dt className="text-xs text-suave">Repete</dt>
            <dd className="font-bold">↻ {rotuloDaRepeticao(destaque.repeticao, destaqueBR.data)}</dd>
          </div>
        )}
        {destaque.local && (
          <div>
            <dt className="text-xs text-suave">Local</dt>
            <dd className="font-bold">{destaque.local}</dd>
          </div>
        )}
        {destaque.descricao && (
          <div>
            <dt className="text-xs text-suave">Descrição</dt>
            <dd>{destaque.descricao}</dd>
          </div>
        )}
      </dl>
      <p className="mt-5 text-xs font-bold text-suave">Lembretes na Comunidade</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {IGREJA.lembretesEvento.map((n) => {
          const passou = diasEntre(hoje, destaqueBR.data) < n;
          return (
            <span key={n} className={cx("rounded-full px-3 py-1 text-xs font-bold", passou ? "bg-fundo text-suave line-through" : "bg-dourado-claro text-dourado-texto")}>
              {n === 1 ? "1 dia" : `${n} dias`}
            </span>
          );
        })}
      </div>
      {podeEditar && (
        <div className="mt-6 flex gap-3">
          <BotaoLink variante="secundario" href={`${base}&evento=${destaque.id}&editar=1`} className="flex-1">
            Editar
          </BotaoLink>
          <a href={`/api/banner/evento/${destaque.id}`} target="_blank" className={classeBotao("primario", "flex-1")}>
            Ver banner
          </a>
        </div>
      )}
    </Cartao>
  ) : (
    <Cartao className="p-6 text-sm text-suave">Nenhum evento nos próximos meses.</Cartao>
  );

  return (
    <>
      <Cabecalho
        titulo="Agenda"
        subtitulo={
          <>
            <span className="lg:hidden">{hoje.slice(0, 4)}</span>
            <span className="hidden lg:inline">Cultos, eventos e exceções</span>
          </>
        }
        acoes={podeEditar && <BotaoLink href={`${base}&novo=1`}>+ Novo evento</BotaoLink>}
      />

      {/* Celular */}
      <div className="mt-6 flex flex-col gap-6 lg:hidden">
        {novo || editar ? painelEvento : destaque && destaqueBR && (
          <Link href={`${base}&evento=${destaque.id}`}>
            <Banner
              chamada={destaque.titulo.split(" ").slice(0, 2).join(" ")}
              titulo={destaque.titulo.split(" ").slice(2).join(" ") || destaque.titulo}
              quando={quandoDoEvento(destaqueBR.data, horaCurta(destaqueBR.hora), destaque.ate)}
              rodape={`Lembretes: ${IGREJA.lembretesEvento.join(" · ")} dia antes`}
              fundoUrl={fundoDoDestaque ? `/api/banner/fundo/${fundoDoDestaque}` : null}
            />
          </Link>
        )}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">{mesPorExtenso(inicioMes)}</h2>
            <div className="flex gap-1">
              <Link href={`/agenda?mes=${somarMeses(mes, -1)}`} aria-label="Mês anterior" className="rounded-lg px-3 py-1 text-lg hover:bg-superficie">‹</Link>
              <Link href={`/agenda?mes=${somarMeses(mes, 1)}`} aria-label="Próximo mês" className="rounded-lg px-3 py-1 text-lg hover:bg-superficie">›</Link>
            </div>
          </div>
          <ul className="flex flex-col gap-2">
            {listaMes.map((item) => {
              const pessoas = item.tipo === "domingo" ? escalaDoDia(item.data) : [];
              return (
                <li
                  key={item.tipo + item.data + (item.tipo === "evento" ? item.e.id : "")}
                  className={cx(
                    "flex gap-4 rounded-2xl border bg-superficie px-4 py-3",
                    item.data === hoje ? "border-dourado" : "border-borda",
                    item.data < hoje && "opacity-60",
                  )}
                >
                  <div className="w-8 shrink-0 pt-0.5 text-center">
                    <p className="font-bold leading-none">{item.data.slice(8, 10)}</p>
                    <p className="mt-1 text-[10px] font-bold text-suave uppercase">{mesCurto(item.data)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    {item.tipo === "evento" ? (
                      <Link href={`${base}&evento=${item.e.id}`}>
                        <p className="font-bold">{item.e.titulo}</p>
                        <p className="text-xs text-suave">
                          {chamadaDoEvento(item.e.tipo)} ·{" "}
                          {item.e.ate && item.e.ate > item.e.data
                            ? `${periodoDoEvento(item.e.data, item.e.ate)} · início ${horaCurta(item.e.hora)}`
                            : horaCurta(item.e.hora)}
                        </p>
                      </Link>
                    ) : (
                      <Link href={`/escala?mes=${mes}&data=${item.data}`} className="block">
                        <p className="font-bold">
                          {item.d.status === "sem_culto" ? "Sem culto" : `Culto · ${IGREJA.horarioCulto}`}
                        </p>
                        {item.d.status === "sem_culto" ? (
                          <p className="text-xs text-suave">Exceção marcada</p>
                        ) : pessoas.length === 0 ? (
                          <p className="text-xs text-suave">Escala não gerada</p>
                        ) : (
                          <ul className="mt-1.5 grid gap-0.5 text-xs">
                            {pessoas.map((p) => (
                              <li key={p.funcao} className={cx(p.naoPode && "text-vermelho")}>
                                <span aria-hidden>{p.emoji}</span> <span className={cx(!p.naoPode && "text-suave")}>{p.funcao}:</span>{" "}
                                <span className="font-bold">{p.texto}</span>
                                {p.naoPode && <span className="font-bold"> · não pode</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                        {item.d.status !== "sem_culto" && naoPodeNoDia(item.data).length > 0 && (
                          <p className="mt-1.5 text-xs text-suave">
                            <span aria-hidden>🚫</span> Não pode: <span className="font-bold">{textoNaoPode(item.data)}</span>
                          </p>
                        )}
                        {item.d.status === "incompleta" && (
                          <p className="mt-1 text-xs font-bold text-vermelho">
                            {item.d.faltam === 1 ? "Falta 1 função" : `Faltam ${item.d.faltam} funções`}
                          </p>
                        )}
                      </Link>
                    )}
                    {item.tipo === "domingo" && podeEditar && item.data >= hoje && (
                      <AlternarCulto data={item.data} temCulto={item.d.status !== "sem_culto"} className="mt-2 text-xs font-normal text-suave underline" />
                    )}
                  </div>
                </li>
              );
            })}
            {listaMes.length === 0 && <li className="text-sm text-suave">Nada neste mês.</li>}
          </ul>
        </section>
      </div>

      {/* Computador */}
      <div className="mt-6 hidden gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_320px]">
        <Cartao className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-titulo text-2xl font-bold">{mesPorExtenso(inicioMes).replace(" de ", " ")}</h2>
            <div className="flex gap-1">
              <Link href={`/agenda?mes=${somarMeses(mes, -1)}`} aria-label="Mês anterior" className="rounded-lg px-3 py-1 text-lg hover:bg-fundo">‹</Link>
              <Link href={`/agenda?mes=${somarMeses(mes, 1)}`} aria-label="Próximo mês" className="rounded-lg px-3 py-1 text-lg hover:bg-fundo">›</Link>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"].map((d) => (
              <Rotulo key={d}>{d}</Rotulo>
            ))}
            {dias.map((d) => {
              const doMes = d.slice(0, 7) === mes;
              const domingo = domingos.find((x) => x.data === d);
              // Eventos de vários dias aparecem em todos os dias.
              const evs = eventos.filter((e) => e.data <= d && d <= (e.ate ?? e.data));
              return (
                <div
                  key={d}
                  className={cx(
                    "group flex min-h-[104px] flex-col gap-1 rounded-xl border p-2 text-xs",
                    d === hoje ? "border-dourado" : "border-borda",
                    !doMes && "opacity-40",
                    novo && d === dataNova && "border-2 border-dashed border-dourado bg-dourado-claro/40",
                  )}
                >
                  <span className="text-sm">{Number(d.slice(8, 10))}</span>
                  {novo && d === dataNova && (
                    <span className="rounded-md bg-dourado px-1.5 py-0.5 text-center font-bold text-no-dourado">
                      Novo evento
                    </span>
                  )}
                  {domingo && domingo.status !== "sem_culto" && (
                    <Link href={`/escala?mes=${d.slice(0, 7)}&data=${d}`} className="flex flex-col gap-1">
                      <span className="rounded-md bg-dourado-claro px-1.5 py-0.5 font-bold text-dourado-texto">
                        Culto {IGREJA.horarioCulto}
                      </span>
                      <ul className="grid gap-px text-[11px] leading-tight">
                        {escalaDoDia(d).map((p) => (
                          <li
                            key={p.funcao}
                            title={`${p.funcao}: ${p.texto}${p.naoPode ? " (não pode)" : ""}`}
                            className={cx("break-words", p.naoPode && "font-bold text-vermelho line-through")}
                          >
                            <span aria-hidden>{p.emoji}</span> {p.texto}
                          </li>
                        ))}
                      </ul>
                    </Link>
                  )}
                  {domingo && domingo.status !== "sem_culto" && naoPodeNoDia(d).length > 0 && (
                    <span title={`Não pode neste domingo: ${textoNaoPode(d)}`} className="text-[11px] leading-tight text-suave break-words">
                      <span aria-hidden>🚫</span> Não pode: <span className="font-bold">{textoNaoPode(d)}</span>
                    </span>
                  )}
                  {domingo?.status === "sem_culto" && <span className="rounded-md bg-fundo px-1.5 py-0.5 text-suave">Sem culto</span>}
                  {evs.map((e) =>
                    d === e.data ? (
                      <Link
                        key={e.id}
                        href={`${base}&evento=${e.id}`}
                        title={`${chamadaDoEvento(e.tipo)}: ${e.titulo}`}
                        className="flex min-w-0 flex-col rounded-md bg-noite px-1.5 py-0.5 leading-tight font-bold break-words hyphens-auto text-[#d4af5a]"
                      >
                        <span className="truncate text-[9px] font-normal tracking-wide text-white/70 uppercase">
                          {chamadaDoEvento(e.tipo)}
                        </span>
                        {e.serieId && <span aria-label="repete">↻ </span>}{e.titulo.replace(/^culto (de |do |da )?/i, "")} {horaCurta(e.hora)}
                      </Link>
                    ) : (
                      // Continuação de um evento de vários dias.
                      <Link
                        key={e.id}
                        href={`${base}&evento=${e.id}`}
                        title={`${e.titulo} (continua)`}
                        className="truncate rounded-md bg-noite/70 px-1.5 py-0.5 leading-tight font-bold text-[#d4af5a]/90"
                      >
                        ↳ {e.titulo.replace(/^culto (de |do |da )?/i, "")}
                      </Link>
                    ),
                  )}
                  {domingo?.status === "incompleta" && (
                    <span className="mt-auto text-[11px] font-bold text-vermelho">
                      {domingo.faltam === 1 ? "1 função vaga" : `${domingo.faltam} funções vagas`}
                    </span>
                  )}
                  {podeEditar && d >= hoje && (
                    <Link
                      href={`${base}&novo=1&data=${d}`}
                      aria-label={`Criar evento em ${formatarBR(d)}`}
                      className="mt-auto rounded-md border border-dashed border-dourado/50 px-1.5 py-0.5 text-center text-[11px] font-bold text-dourado-texto opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                    >
                      + Evento
                    </Link>
                  )}
                  {domingo && podeEditar && d >= hoje && (
                    <AlternarCulto data={d} temCulto={domingo.status !== "sem_culto"} className="mt-auto text-left text-[10px] opacity-0 group-focus-within:opacity-100 group-hover:opacity-100" />
                  )}
                </div>
              );
            })}
          </div>
        </Cartao>
        <div>{painelEvento}</div>
      </div>

      {podeEditar && !novo && (
        <div className="fixed inset-x-0 bottom-[72px] z-10 border-t border-borda bg-fundo/95 px-5 py-3 backdrop-blur lg:hidden">
          <BotaoLink href={`${base}&novo=1`} className="w-full">
            + Novo evento
          </BotaoLink>
        </div>
      )}
    </>
  );
}
