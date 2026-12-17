import { Suspense } from "react";
import { escalaDoDomingo } from "@/casos-de-uso/escala";
import { Banner } from "@/components/banner";
import { BotaoCopiar } from "@/components/escala/botoes";
import { AcoesCelular, Cabecalho, Carregando, Cartao, classeBotao, Selo } from "@/components/ui";
import { IGREJA } from "@/config/igreja";
import { listarEventos } from "@/db/repos/eventos";
import { diaPorExtenso, diasEntre, formatarBR, hojeBrasilia, paraData, somarDias } from "@/domain/datas";
import { exigirLogin } from "@/lib/auth";

// Figma: "07 Avisos" (celular) e "Desktop · Avisos".
export default function PaginaAvisos() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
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
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(d).replace(":00", "h");

async function Conteudo() {
  await exigirLogin();
  const hoje = hojeBrasilia();
  const [escala, eventos] = await Promise.all([
    escalaDoDomingo(),
    listarEventos(new Date(`${hoje}T00:00:00-03:00`), new Date(`${somarDias(hoje, 31)}T00:00:00-03:00`)),
  ]);

  // Próximos avisos: a escala de domingo e os lembretes dos eventos (30, 14, 7, 1 dia antes e no dia).
  const avisos = [
    { data: hoje, texto: `Escala de domingo ${formatarBR(escala.data).slice(0, 5)}`, pronto: !!escala.texto },
    ...eventos.flatMap((e) => {
      const dia = diaBR(e.inicio);
      return [...IGREJA.lembretesEvento, 0]
        .map((n) => ({ n, data: somarDias(dia, -n) }))
        .filter(({ data }) => data >= hoje)
        .map(({ n, data }) => ({
          data,
          texto:
            n === 0
              ? `${e.titulo} · hoje às ${horaBR(e.inicio)}`
              : n === 1
                ? `${e.titulo} (amanhã)`
                : `Lembrete: ${e.titulo} (${n} dias)`,
          pronto: false,
        }));
    }),
  ]
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, 6);

  const banner = (
    <Banner
      grande
      chamada="Escala de domingo"
      titulo={diaPorExtenso(escala.data)}
      quando={`Culto às ${IGREJA.horarioCulto}`}
      rodape={IGREJA.nome}
    />
  );
  const urlBanner = `/api/banner/escala/${escala.data}`;
  const baixar = (
    <a href={urlBanner} download={`escala-${escala.data}.png`} className={classeBotao("secundario")}>
      Baixar banner
    </a>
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
            <BotaoCopiar texto={escala.texto} />
          </>
        }
      />

      <h2 className="mt-6 font-bold lg:hidden">Pronto para a Comunidade</h2>

      <div className="mt-3 grid gap-6 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="max-w-md lg:max-w-none">{banner}</div>

        <div className="flex flex-col gap-6">
          <Cartao className="p-5">
            <h3 className="hidden font-bold lg:block">Texto da mensagem</h3>
            <pre className="rounded-xl bg-whats p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap lg:mt-4">
              {escala.texto ?? "A escala do próximo domingo ainda não foi gerada."}
            </pre>
          </Cartao>

          <Cartao className="hidden p-5 lg:block">
            <h3 className="font-bold">Próximos avisos</h3>
            <ul className="mt-3">
              {avisos.map((a, i) => (
                <li key={i} className="flex items-center gap-4 border-b border-borda py-3 text-sm last:border-0">
                  <span className="w-12 font-bold">{a.data === hoje ? "Hoje" : formatarBR(a.data).slice(0, 5)}</span>
                  <span className="flex-1">{a.texto}</span>
                  {a.pronto ? <Selo tom="verde">Pronto</Selo> : <Selo>{diasEntre(hoje, a.data) === 0 ? "Hoje" : "Agendado"}</Selo>}
                </li>
              ))}
            </ul>
          </Cartao>
        </div>
      </div>

      <AcoesCelular>
        <BotaoCopiar texto={escala.texto} className="flex-1" />
        <a href={urlBanner} download={`escala-${escala.data}.png`} className={classeBotao("secundario", "flex-1")}>
          Baixar banner
        </a>
      </AcoesCelular>
    </>
  );
}
