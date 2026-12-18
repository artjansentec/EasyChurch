import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

// Links públicos do arquivo da agenda (.ics). Vão na mensagem do WhatsApp, então não pedem login:
// em vez disso, são assinados (HMAC com o SESSION_SECRET). Ninguém consegue inventar o link
// de outra pessoa trocando o número.
//   p<pessoa>-<AAAAMM>  → datas da pessoa no mês
//   e<escalacao>-<pessoa> → uma vaga só

export type AlvoAgenda = { tipo: "pessoa"; pessoaId: number; mes: string } | { tipo: "vaga"; escalacaoId: number; pessoaId: number };

function assinatura(corpo: string) {
  return createHmac("sha256", env().SESSION_SECRET).update(`agenda:${corpo}`).digest("base64url").slice(0, 22);
}

export function tokenAgenda(alvo: AlvoAgenda): string {
  const corpo =
    alvo.tipo === "pessoa" ? `p${alvo.pessoaId}-${alvo.mes.replace("-", "")}` : `e${alvo.escalacaoId}-${alvo.pessoaId}`;
  return `${corpo}.${assinatura(corpo)}`;
}

export function lerTokenAgenda(token: string): AlvoAgenda | null {
  const [corpo, sig] = token.replace(/\.ics$/, "").split(".");
  if (!corpo || !sig) return null;
  const esperado = Buffer.from(assinatura(corpo));
  const recebido = Buffer.from(sig);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return null;
  const p = corpo.match(/^p(\d+)-(\d{4})(\d{2})$/);
  if (p) return { tipo: "pessoa", pessoaId: Number(p[1]), mes: `${p[2]}-${p[3]}` };
  const e = corpo.match(/^e(\d+)-(\d+)$/);
  if (e) return { tipo: "vaga", escalacaoId: Number(e[1]), pessoaId: Number(e[2]) };
  return null;
}

export function urlArquivoAgenda(alvo: AlvoAgenda): string {
  return `${env().APP_URL}/api/agenda/${tokenAgenda(alvo)}.ics`;
}
