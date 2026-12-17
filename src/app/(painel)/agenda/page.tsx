import Link from "next/link";
import { Suspense } from "react";
import { resumoDoMes } from "@/casos-de-uso/escala";
import { AlternarCulto } from "@/components/agenda/alternar-culto";
import { FormEvento } from "@/components/agenda/form-evento";
import { Banner } from "@/components/banner";
import { BotaoLink, Cabecalho, Carregando, Cartao, classeBotao, cx, Rotulo } from "@/components/ui";
import { IGREJA } from "@/config/igreja";
import { buscarEvento, listarEventos } from "@/db/repos/eventos";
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

  const [domingos, eventosMes, proximosEventos] = await Promise.all([
    resumoDoMes(mes),
    listarEventos(new Date(`${inicioGrade}T00:00:00-03:00`), new Date(`${somarDias(fimGrade, 1)}T00:00:00-03:00`)),
    listarEventos(new Date(`${hoje}T00:00:00-03:00`), new Date(`${somarDias(hoje, 120)}T00:00:00-03:00`)),
  ]);
  const eventos = eventosMes.map((e) => ({ ...e, ...emBrasilia(e.inicio) }));
  const proximos = proximosEventos.map((e) => ({ ...e, ...emBrasilia(e.inicio) }));

  const idEvento = Number(sp.evento);
  const selecionado = Number.isInteger(idEvento) && idEvento > 0 ? await buscarEvento(idEvento) : undefined;
  const novo = sp.novo === "1" && podeEditar;
  const editar = sp.editar === "1" && podeEditar && !!selecionado;
  const destaque = selecionado ?? proximosEventos[0];
  const destaqueBR = destaque ? emBrasilia(destaque.inicio) : null;
  const base = `/agenda?mes=${mes}`;

  // Lista "Próximos" (celular): domingos e eventos das próximas semanas.
  const domingosProximos = await resumoDoMes(hoje.slice(0, 7)).then(async (a) =>
    [...a, ...(await resumoDoMes(somarMeses(hoje.slice(0, 7), 1)))].filter((d) => d.data >= hoje).slice(0, 5),
  );
  const listaProximos = [
    ...domingosProximos.map((d) => ({ tipo: "domingo" as const, data: d.data, d })),
    ...proximos.filter((e) => e.data <= (domingosProximos.at(-1)?.data ?? hoje)).map((e) => ({ tipo: "evento" as const, data: e.data, e })),
  ].sort((a, b) => a.data.localeCompare(b.data));

  const dias: string[] = [];
  for (let d = inicioGrade; d <= fimGrade; d = somarDias(d, 1)) dias.push(d);

  const painelEvento = novo ? (
    <Cartao className="p-6">
      <h2 className="mb-4 font-titulo text-xl font-bold">Novo evento</h2>
      <FormEvento inicial={{ titulo: "", data: hoje, hora: "19:00", local: "", descricao: "" }} aoTerminar={base} />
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
        }}
        aoTerminar={`${base}&evento=${selecionado.id}`}
      />
    </Cartao>
  ) : destaque && destaqueBR ? (
    <Cartao className="flex flex-col p-6">
      <h2 className="font-titulo text-xl font-bold">{destaque.titulo}</h2>
      <div className="mt-4">
        <Banner
          chamada="Evento especial"
          titulo={destaque.titulo}
          quando={`${formatarBR(destaqueBR.data).slice(0, 5)} às ${horaCurta(destaqueBR.hora)}`}
          rodape={IGREJA.nome}
        />
      </div>
      <dl className="mt-5 grid gap-3 text-sm">
        <div>
          <dt className="text-xs text-suave">Data</dt>
          <dd className="font-bold">
            {formatarBR(destaqueBR.data)} · {horaCurta(destaqueBR.hora)}
          </dd>
        </div>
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
              quando={`${formatarBR(destaqueBR.data).slice(0, 5)} às ${horaCurta(destaqueBR.hora)}`}
              rodape={`Lembretes: ${IGREJA.lembretesEvento.join(" · ")} dia antes`}
            />
          </Link>
        )}
        <section>
          <h2 className="mb-3 font-bold">Próximos</h2>
          <ul className="flex flex-col gap-2">
            {listaProximos.map((item) => (
              <li key={item.tipo + item.data + (item.tipo === "evento" ? item.e.id : "")} className="flex items-center gap-4 rounded-2xl border border-borda bg-superficie px-4 py-3">
                <div className="w-8 text-center">
                  <p className="font-bold leading-none">{item.data.slice(8, 10)}</p>
                  <p className="mt-1 text-[10px] font-bold text-suave uppercase">{mesCurto(item.data)}</p>
                </div>
                <div className="flex-1">
                  {item.tipo === "evento" ? (
                    <Link href={`${base}&evento=${item.e.id}`}>
                      <p className="font-bold">{item.e.titulo}</p>
                      <p className="text-xs text-suave">Evento · {horaCurta(item.e.hora)}</p>
                    </Link>
                  ) : (
                    <>
                      <p className="font-bold">{item.d.status === "sem_culto" ? "Sem culto" : "Culto de domingo"}</p>
                      <p className={cx("text-xs", item.d.status === "incompleta" ? "text-vermelho" : "text-suave")}>
                        {item.d.status === "sem_culto"
                          ? "Exceção marcada"
                          : item.d.status === "incompleta"
                            ? item.d.faltam === 1 ? "Falta 1 função" : `Faltam ${item.d.faltam} funções`
                            : item.d.status === "nao_gerada"
                              ? "Escala não gerada"
                              : "Escala publicada"}
                      </p>
                    </>
                  )}
                </div>
                {item.tipo === "domingo" && podeEditar && (
                  <AlternarCulto data={item.data} temCulto={item.d.status !== "sem_culto"} className="font-normal text-suave" />
                )}
              </li>
            ))}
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
              const evs = eventos.filter((e) => e.data === d);
              return (
                <div
                  key={d}
                  className={cx(
                    "group flex min-h-[104px] flex-col gap-1 rounded-xl border p-2 text-xs",
                    d === hoje ? "border-dourado" : "border-borda",
                    !doMes && "opacity-40",
                  )}
                >
                  <span className="text-sm">{Number(d.slice(8, 10))}</span>
                  {domingo && domingo.status !== "sem_culto" && (
                    <Link href={`/escala?mes=${mes}&data=${d}`} className="rounded-md bg-dourado-claro px-1.5 py-0.5 font-bold text-dourado-texto">
                      Culto {IGREJA.horarioCulto}
                    </Link>
                  )}
                  {domingo?.status === "sem_culto" && <span className="rounded-md bg-fundo px-1.5 py-0.5 text-suave">Sem culto</span>}
                  {evs.map((e) => (
                    <Link key={e.id} href={`${base}&evento=${e.id}`} className="rounded-md bg-noite px-1.5 py-0.5 leading-tight font-bold text-[#d4af5a]">
                      {e.titulo.replace(/^culto (de |do |da )?/i, "")} {horaCurta(e.hora)}
                    </Link>
                  ))}
                  {domingo?.status === "incompleta" && (
                    <span className="mt-auto text-[11px] font-bold text-vermelho">
                      {domingo.faltam === 1 ? "1 função vaga" : `${domingo.faltam} funções vagas`}
                    </span>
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
