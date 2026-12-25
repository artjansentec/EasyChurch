import Link from "next/link";
import type { escalaDoDomingo } from "@/casos-de-uso/escala";
import { IconeFuncao } from "../icones";
import { cx } from "../ui";

type Linha = Awaited<ReturnType<typeof escalaDoDomingo>>["linhas"][number];

export interface Cartao {
  chave: string;
  slug: string;
  nome: string;
  /** null: a escala foi gerada sem essa vaga. */
  vaga: Linha["vagas"][number] | null;
}

/**
 * Um cartão por vaga: Ajudantes viram "Ajudante 1" e "Ajudante 2".
 * `juntas` (função seguidora → principal) une Ceia e Oferta, que são sempre da mesma pessoa.
 */
export function montarCartoes(linhas: Linha[], juntas: Map<number, number>): Cartao[] {
  const daVaga = (l: Linha | undefined) => `${l?.vagas[0]?.pessoa}|${l?.vagas[0]?.backup}`;
  const igualAPrincipal = (l: Linha) =>
    juntas.has(l.funcao.id) && daVaga(l) === daVaga(linhas.find((p) => p.funcao.id === juntas.get(l.funcao.id)));
  return linhas
    .filter((l) => !igualAPrincipal(l))
    .flatMap((l) => {
      const { id, slug, nome, qtdPorDomingo } = l.funcao;
      const segue = linhas.filter((x) => juntas.get(x.funcao.id) === id && igualAPrincipal(x)).map((x) => x.funcao.nome);
      const total = Math.max(l.vagas.length, qtdPorDomingo);
      return Array.from({ length: total }, (_, i) => ({
        chave: `${id}-${i}`,
        slug,
        nome: total > 1 ? `${nome.replace(/s$/, "")} ${i + 1}` : [nome, ...segue].join(" e "),
        vaga: l.vagas[i] ?? null,
      }));
    });
}

/** Uma função do domingo. Tocar no escalado ou no backup abre a troca daquela pessoa. */
export function CartaoFuncao({ slug, nome, vaga, podeTrocar }: Cartao & { podeTrocar: boolean }) {
  const pendente = !vaga?.pessoa || vaga.indisponivel;
  return (
    <li
      className={cx(
        "flex min-w-0 flex-col rounded-2xl border bg-superficie px-1.5 pt-4 pb-1.5",
        pendente ? "border-vermelho" : "border-borda",
      )}
    >
      <div className="flex flex-col gap-3 px-2 pb-2">
        <IconeFuncao slug={slug} />
        <h2 className="text-[15px] leading-[21px] font-bold @min-[65rem]:min-h-[42px]">{nome}</h2>
      </div>
      <Pessoa
        tipo="escalado"
        nome={vaga?.pessoa ?? null}
        nota={vaga?.visitante ? "visitante" : undefined}
        naoPode={vaga?.indisponivel ?? false}
        funcao={nome}
        href={podeTrocar && vaga ? `/escala/trocar/${vaga.id}` : undefined}
      />
      <div className="mx-2 my-1.5 h-px bg-borda" />
      <Pessoa
        tipo="backup"
        nome={vaga?.backup ?? null}
        naoPode={vaga?.backupIndisponivel ?? false}
        funcao={nome}
        // Sem titular não há backup para escolher.
        href={podeTrocar && vaga?.pessoa ? `/escala/trocar/${vaga.id}?quem=backup` : undefined}
      />
    </li>
  );
}

function Pessoa({
  tipo,
  nome,
  nota,
  naoPode,
  funcao,
  href,
}: {
  tipo: "escalado" | "backup";
  nome: string | null;
  nota?: string;
  naoPode: boolean;
  funcao: string;
  href?: string;
}) {
  const escalado = tipo === "escalado";
  const texto = nome ?? (escalado ? "a definir" : "sem backup");
  const alerta = naoPode || (escalado && !nome);
  const classe = cx(
    "flex flex-col items-start rounded-xl px-2 py-2",
    escalado ? "min-h-[104px]" : "min-h-[98px]",
    alerta && "bg-vermelho-claro",
  );
  const conteudo = (
    <>
      <span className={cx("text-[13px] font-medium", alerta ? "text-vermelho" : "text-suave")}>
        {escalado ? "Escalado" : "Backup"}
        {naoPode && ": não pode"}
      </span>
      <span
        className={cx(
          "max-w-full leading-tight [overflow-wrap:anywhere]",
          escalado ? "text-[19px] font-extrabold tracking-tight" : "text-base font-semibold",
          alerta ? "text-vermelho" : !nome && "text-suave",
        )}
      >
        {texto}
      </span>
      {nota && <span className="text-xs text-suave">{nota}</span>}
      {href && (
        <span className="mt-auto rounded-lg bg-dourado-claro px-3 py-1.5 text-sm font-bold text-dourado-texto transition group-hover:bg-dourado group-hover:text-no-dourado">
          {nome ? "Trocar" : "Escolher"}
        </span>
      )}
    </>
  );
  if (!href) return <div className={classe}>{conteudo}</div>;
  return (
    <Link
      href={href}
      aria-label={`${nome ? "Trocar" : "Escolher"} ${tipo} de ${funcao}: ${texto}${naoPode ? ", não pode neste dia" : ""}`}
      className={cx(classe, "group gap-1 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-dourado-texto")}
    >
      {conteudo}
    </Link>
  );
}
