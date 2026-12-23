import Link from "next/link";
import { Suspense } from "react";
import { datasDasPessoasNoMes } from "@/casos-de-uso/agenda";
import { escalaDoDomingo } from "@/casos-de-uso/escala";
import { fundosEmUso, listarFundos } from "@/casos-de-uso/fundos";
import { Banner } from "@/components/banner";
import { BotaoCompartilhar } from "@/components/avisos/compartilhar";
import { MarcarEnviado } from "@/components/avisos/marcar-enviado";
import { enviadosEntre } from "@/db/repos/avisos";
import { aniversariantesDoMes, nomeDoMes, textoAniversariantes } from "@/lib/aniversarios";
import { chaveAniversarios, chaveEscala, chaveLembrete, proximosAvisos, textoDoLembrete } from "@/lib/avisos";
import { listarPessoas } from "@/db/repos/pessoas";
import { ehFormato, type Formato, FORMATOS, nomeComFormato, sufixoFormato } from "@/lib/formatos";
import { EscolhaBanner } from "@/components/avisos/escolha-banner";
import { FundosBanner } from "@/components/fundos-banner";
import { chamadaDoEvento, periodoDoEvento, quandoDoEvento, textoDoEvento } from "@/lib/eventos";
import { BotaoCopiar } from "@/components/escala/botoes";
import { AcoesCelular, Cabecalho, Carregando, Cartao, classeBotao, cx, Selo } from "@/components/ui";
import { IGREJA } from "@/config/igreja";
import { listarEventos } from "@/db/repos/eventos";
import { diaPorExtenso, formatarBR, hojeBrasilia, mesPorExtenso, paraData, somarDias, somarMeses } from "@/domain/datas";
import { exigirLogin, temPermissao } from "@/lib/auth";

// A geração do fundo por IA (Server Action desta página) espera até 60 s pelo serviço grátis.
export const maxDuration = 90;

// Figma: "07 Avisos" (celular) e "Desktop · Avisos".
export default function PaginaAvisos(props: PageProps<"/avisos">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={props.searchParams} />
      <DatasDasPessoas searchParams={props.searchParams} />
    </Suspense>
  );
}

/**
 * Uma mensagem por pessoa com as datas dela no mês e o link do arquivo da agenda.
 * O coordenador copia e manda no privado; a pessoa abre o arquivo e as datas entram na agenda.
 */
async function DatasDasPessoas({ searchParams }: { searchParams: PageProps<"/avisos">["searchParams"] }) {
  await exigirLogin();
  const { mes: pedido } = await searchParams;
  const hoje = hojeBrasilia();
  const padrao = Number(hoje.slice(8)) >= 20 ? somarMeses(hoje.slice(0, 7), 1) : hoje.slice(0, 7);
  const mes = typeof pedido === "string" && /^\d{4}-\d{2}$/.test(pedido) ? pedido : padrao;
  const pessoas = await datasDasPessoasNoMes(mes);
  const link = (m: string, rotulo: string) => (
    <Link
      href={`/avisos?mes=${m}`}
      scroll={false}
      className={cx("rounded-full px-3 py-1 text-xs font-bold", m === mes ? "bg-dourado-claro text-dourado-texto" : "text-suave hover:text-texto")}
    >
      {rotulo}
    </Link>
  );
  return (
    <Cartao className="mt-6 mb-28 p-5 lg:mb-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-bold">Datas de cada pessoa · {mesPorExtenso(`${mes}-01`)}</h3>
        {link(somarMeses(mes, -1), "‹")}
        {link(hoje.slice(0, 7), "Este mês")}
        {link(somarMeses(hoje.slice(0, 7), 1), "Próximo")}
        {link(somarMeses(mes, 1), "›")}
      </div>
      <p className="mt-1 text-sm text-suave">
        Copie e mande no privado de cada um. O link abre um arquivo que coloca as datas, com lembretes, na agenda do celular.
      </p>
      {pessoas.length === 0 ? (
        <p className="mt-4 text-sm text-suave">Ninguém escalado neste mês ainda. Gere a escala primeiro.</p>
      ) : (
        <ul className="mt-3">
          {pessoas.map((p) => (
            <li key={p.pessoaId} className="flex flex-wrap items-center gap-3 border-b border-borda py-3 text-sm last:border-0">
              <span className="font-bold">{p.nome}</span>
              <span className="text-suave">{p.quantidade === 1 ? "1 data" : `${p.quantidade} datas`}</span>
              <span className="ml-auto flex gap-2">
                <a href={p.linkArquivo} className={classeBotao("secundario", "px-3 py-1.5 text-xs")}>
                  Arquivo
                </a>
                <BotaoCopiar texto={p.texto} className="px-3 py-1.5 text-xs" />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  );
}

function semanaDoAno(d: string) {
  const x = paraData(d);
  const dia = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - dia);
  const inicio = Date.UTC(x.getUTCFullYear(), 0, 1);
  return Math.ceil(((x.getTime() - inicio) / 86_400_000 + 1) / 7);
}

const diaBR = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const horaBR = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(d).replace(":00", "h").replace(":", "h");

async function Conteudo({ searchParams }: { searchParams: PageProps<"/avisos">["searchParams"] }) {
  const usuario = await exigirLogin();
  const sp = await searchParams;
  const { banner: pedido, lembrete: pedidoLembrete } = sp;
  const formato: Formato = ehFormato(sp.formato) ? sp.formato : "feed";
  /** Mesmo endereço, trocando só o formato (os outros parâmetros ficam). */
  const hrefFormato = (f: Formato) => {
    const q = new URLSearchParams();
    for (const k of ["banner", "lembrete", "mes"]) if (typeof sp[k] === "string") q.set(k, sp[k] as string);
    if (f !== "feed") q.set("formato", f);
    return `/avisos${q.size ? `?${q}` : ""}`;
  };
  const hoje = hojeBrasilia();
  const [escala, proximos, fundos, emUso, pessoas] = await Promise.all([
    escalaDoDomingo(),
    // Eventos dos próximos 6 meses: dá para escolher o fundo de cada um com antecedência.
    listarEventos(new Date(`${hoje}T00:00:00-03:00`), new Date(`${somarDias(hoje, 183)}T00:00:00-03:00`)),
    listarFundos(),
    fundosEmUso(),
    listarPessoas(),
  ]);

  // Aniversariantes deste mês e do próximo (só quem preencheu o dia e o mês no cadastro).
  const mesesAniv = [hoje.slice(0, 7), somarMeses(hoje.slice(0, 7), 1)].map((mes) => {
    const n = Number(mes.slice(5, 7));
    const lista = aniversariantesDoMes(pessoas, n);
    return { mes, n, nome: nomeDoMes(n), lista, texto: textoAniversariantes(n, lista) };
  }).filter((m) => m.lista.length > 0);

  const limite = new Date(`${somarDias(hoje, 31)}T00:00:00-03:00`);
  const eventos = proximos.filter((e) => e.inicio < limite);

  // Próximos avisos (checklist): a escala de domingo e os lembretes dos eventos (30, 14, 7, 1 dia antes e no dia).
  const avisos = proximosAvisos({
    hoje,
    escala: { data: escala.data, pronto: !!escala.texto },
    eventos: eventos.map((e) => ({ id: e.id, titulo: e.titulo, dia: diaBR(e.inicio), hora: horaBR(e.inicio) })),
    lembretes: IGREJA.lembretesEvento,
    aniversarios: mesesAniv.map((m) => ({ mes: m.mes, nome: m.nome })),
  }).slice(0, 8);

  // Banner mostrado: o da escala de domingo ou o de um evento (?banner=ev:ID).
  const idEvento = typeof pedido === "string" && pedido.startsWith("ev:") ? Number(pedido.slice(3)) : NaN;
  const evento = proximos.find((e) => e.id === idEvento);
  const aniv = typeof pedido === "string" && pedido.startsWith("aniv:") ? mesesAniv.find((m) => `aniv:${m.mes}` === pedido) : undefined;
  const fundoDoEvento = evento ? (evento.fundoId ?? emUso.evento) : null;
  // Aberto pela lista de avisos: "faltam 7 dias" em cima do texto (?lembrete=7).
  const lembrete =
    evento && typeof pedidoLembrete === "string" && /^\d{1,3}$/.test(pedidoLembrete) ? Number(pedidoLembrete) : null;
  // Chave do aviso aberto, para "Marcar como enviado" (o evento escolhido no seletor não é um aviso da lista).
  const chaveAtual = aniv
    ? chaveAniversarios(aniv.mes)
    : evento
      ? lembrete !== null
        ? chaveLembrete(evento.id, lembrete)
        : null
      : chaveEscala(escala.data);
  const enviados = await enviadosEntre([...new Set([...avisos.map((a) => a.chave), ...(chaveAtual ? [chaveAtual] : [])])]);
  const quemEnviou = (chave: string) => {
    const e = enviados.find((x) => x.chave === chave);
    if (!e) return null;
    const dia = diaBR(e.enviadoEm);
    return `${e.nome} ${dia === hoje ? "" : `em ${formatarBR(dia).slice(0, 5)} `}às ${horaBR(e.enviadoEm)}`;
  };
  const podeMarcar = temPermissao(usuario, "escala");
  const banner = aniv ? (
    <Banner
      grande
      formato={formato}
      chamada="Aniversariantes"
      titulo={aniv.nome.replace(/^./, (c) => c.toUpperCase())}
      quando="Parabéns e muitas bênçãos!"
      rodape={IGREJA.nome}
      fundoUrl={emUso.evento ? `/api/banner/fundo/${emUso.evento}` : null}
    />
  ) : evento ? (
    <Banner
      grande
      formato={formato}
      chamada={chamadaDoEvento(evento.tipo)}
      titulo={evento.titulo}
      quando={quandoDoEvento(diaBR(evento.inicio), horaBR(evento.inicio), evento.ate)}
      rodape={IGREJA.nome}
      fundoUrl={fundoDoEvento ? `/api/banner/fundo/${fundoDoEvento}` : null}
    />
  ) : (
    <Banner
      grande
      formato={formato}
      chamada="Escala de domingo"
      titulo={diaPorExtenso(escala.data)}
      quando={`Culto às ${IGREJA.horarioCulto}`}
      rodape={IGREJA.nome}
      fundoUrl={emUso.escala ? `/api/banner/fundo/${emUso.escala}` : null}
    />
  );
  const urlBanner =
    (aniv
      ? `/api/banner/aniversariantes/${aniv.mes.slice(5, 7)}`
      : evento
        ? `/api/banner/evento/${evento.id}`
        : `/api/banner/escala/${escala.data}`) + sufixoFormato(formato);
  const nomeBanner = nomeComFormato(
    aniv ? `aniversariantes-${aniv.mes}` : evento ? `evento-${evento.id}` : `escala-${escala.data}`,
    formato,
  );
  const escolhaFormato = (
    <nav aria-label="Formato do banner" className="-mb-2 flex gap-2">
      {(Object.keys(FORMATOS) as Formato[]).map((f) => (
        <Link
          key={f}
          href={hrefFormato(f)}
          scroll={false}
          replace
          aria-current={f === formato ? "page" : undefined}
          className={cx(
            "flex-1 rounded-xl border px-3 py-2 text-center text-xs font-bold",
            f === formato ? "border-dourado bg-dourado-claro text-dourado-texto" : "border-borda text-suave hover:text-texto",
          )}
        >
          {FORMATOS[f].rotulo} <span className="font-normal opacity-70">{FORMATOS[f].detalhe}</span>
        </Link>
      ))}
    </nav>
  );
  const textoEvento = evento
    ? textoDoEvento({
        titulo: evento.titulo,
        tipo: evento.tipo,
        quando: quandoDoEvento(diaBR(evento.inicio), horaBR(evento.inicio), evento.ate),
        local: evento.local,
        descricao: evento.descricao,
      })
    : null;
  const texto = aniv
    ? aniv.texto
    : textoEvento
      ? lembrete !== null
        ? textoDoLembrete(lembrete, textoEvento)
        : textoEvento
      : escala.texto;
  const baixar = (
    <a href={urlBanner} download={nomeBanner} className={classeBotao("secundario")}>
      Baixar banner
    </a>
  );
  const escolha = (
    <EscolhaBanner
      atual={aniv ? `aniv:${aniv.mes}` : evento ? `ev:${evento.id}` : "escala"}
      opcoes={[
        { value: "escala", label: "Escala de domingo", detalhe: formatarBR(escala.data).slice(0, 5) },
        ...mesesAniv.map((m) => ({
          value: `aniv:${m.mes}`,
          label: `Aniversariantes de ${m.nome}`,
          detalhe: m.lista.length === 1 ? "1 pessoa" : `${m.lista.length} pessoas`,
        })),
        ...proximos.map((e) => ({
          value: `ev:${e.id}`,
          label: e.titulo,
          detalhe: `${chamadaDoEvento(e.tipo)} · ${periodoDoEvento(diaBR(e.inicio), e.ate)}`,
        })),
      ]}
    />
  );

  return (
    <>
      <Cabecalho
        titulo="Avisos"
        subtitulo={
          <>
            Semana {semanaDoAno(hoje)}
            <span className="hidden lg:inline"> · pronto para a Comunidade do WhatsApp</span>
          </>
        }
        acoes={
          <>
            {baixar}
            <BotaoCopiar texto={texto} variante="secundario" />
          </>
        }
      />

      <h2 className="mt-6 font-bold lg:hidden">Pronto para a Comunidade</h2>

      <div className="mt-3 grid gap-6 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex max-w-md flex-col gap-6 lg:max-w-none">
          {escolha}
          {proximos.length === 0 && (
            <p className="-mt-3 text-xs text-suave">
              Nenhum evento nos próximos meses.{" "}
              <Link href="/agenda?novo=1" className="font-bold text-dourado-texto underline">
                Criar evento na Agenda
              </Link>
            </p>
          )}
          {escolhaFormato}
          {banner}
          <BotaoCompartilhar urlImagem={urlBanner} nomeArquivo={nomeBanner} texto={texto} />
          {chaveAtual && texto && <MarcarEnviado chave={chaveAtual} enviado={quemEnviou(chaveAtual)} podeMarcar={podeMarcar} />}
          {temPermissao(usuario, "escala") && (
            <Cartao className="p-5">
              <FundosBanner
                key={aniv ? "evento" : evento ? `ev:${evento.id}` : "escala"}
                alvo={aniv ? "evento" : evento ? `ev:${evento.id}` : "escala"}
                fundos={fundos}
                emUso={emUso}
                eventos={proximos.map((e) => ({
                  id: e.id,
                  titulo: e.titulo,
                  data: periodoDoEvento(diaBR(e.inicio), e.ate),
                  fundoId: e.fundoId,
                  tipo: e.tipo,
                }))}
              />
            </Cartao>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Cartao className="p-5">
            <h3 className="hidden font-bold lg:block">Texto da mensagem</h3>
            <pre className="rounded-xl bg-whats p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap lg:mt-4">
              {texto ?? "A escala do próximo domingo ainda não foi gerada."}
            </pre>
          </Cartao>

          <Cartao className="p-5">
            <h3 className="font-bold">Próximos avisos</h3>
            <p className="mt-1 text-xs text-suave">Toque num aviso para abrir o banner e o texto. Depois de mandar, marque como enviado.</p>
            <ul className="mt-3">
              {avisos.map((a) => {
                const href =
                  a.tipo === "escala"
                    ? "/avisos?banner=escala"
                    : a.tipo === "aniversario"
                      ? `/avisos?banner=aniv:${a.mes}`
                      : `/avisos?banner=ev:${a.eventoId}&lembrete=${a.dias}`;
                const aberto = a.chave === chaveAtual;
                return (
                  <li
                    key={a.chave}
                    className={cx(
                      "-mx-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border-b border-borda px-2 py-2.5 text-sm last:border-0",
                      aberto && "bg-dourado-claro/60",
                    )}
                  >
                    <span className="w-11 shrink-0 font-bold">{a.data === hoje ? "Hoje" : formatarBR(a.data).slice(0, 5)}</span>
                    <Link href={href} scroll={false} aria-current={aberto ? "true" : undefined} className="min-w-0 flex-1 hover:underline">
                      {a.texto}
                    </Link>
                    <span className="ml-14 flex basis-full justify-start sm:ml-0 sm:basis-auto">
                      {a.tipo === "escala" && !a.pronto ? (
                        <Selo>Não gerada</Selo>
                      ) : (
                        <MarcarEnviado chave={a.chave} enviado={quemEnviou(a.chave)} podeMarcar={podeMarcar} compacto />
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Cartao>
        </div>
      </div>

      <AcoesCelular>
        <BotaoCopiar texto={texto} className="flex-1" />
        <a href={urlBanner} download={nomeBanner} className={classeBotao("secundario", "flex-1")}>
          Baixar banner
        </a>
      </AcoesCelular>
    </>
  );
}
