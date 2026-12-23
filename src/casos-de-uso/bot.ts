import "server-only";
import { registrar } from "@/db/repos/atividades";
import { carregarContexto } from "@/db/repos/contexto";
import { listarEscalacoes } from "@/db/repos/escala";
import { listarEventos } from "@/db/repos/eventos";
import { listarPessoas } from "@/db/repos/pessoas";
import {
  dataDoDia,
  encontrarPessoa,
  interpretarComando,
  PERMISSAO_DO_COMANDO,
  textoAjuda,
  type Comando,
} from "@/domain/bot/comandos";
import { diasEntre, ehDomingo, formatarBR, mesPorExtenso, hojeBrasilia, proximoDomingo, somarDias, somarMeses, ultimoDiaDoMes } from "@/domain/datas";
import { grupoDa } from "@/domain/escala/juntas";
import type { DataISO } from "@/domain/tipos";
import type { Resposta } from "@/integracoes/whatsapp";
import { aniversariantesDoMes, textoAniversariantes } from "@/lib/aniversarios";
import { ddmm } from "@/lib/atividades";
import { temPermissao, type Usuario } from "@/lib/auth";
import { textoDoLembrete } from "@/lib/avisos";
import { env } from "@/lib/env";
import { diaBR, horaBR, quandoDoEvento, textoDoEvento } from "@/lib/eventos";
import { ErroDeRegra, escalaDoDomingo, escalaDoMes, gerarPeriodo, registrarFalta } from "./escala";

// Respostas do bot do WhatsApp. Usa os mesmos casos de uso e textos do painel:
// o comando "escala" devolve exatamente o texto do botão Copiar.

/** Endereço completo do banner (a Meta baixa a imagem por ele). Os banners são públicos e sem nomes. */
function banner(caminho: string): string {
  // "v" muda a cada hora: a Meta guarda a imagem por endereço, e o fundo pode ter mudado.
  return `${env().APP_URL}${caminho}?v=${Math.floor(Date.now() / 3_600_000)}`;
}

/** Quem manda pelo WhatsApp aparece assim no registro de atividades. */
const pelo = (u: Usuario) => ({ id: u.id, nome: `${u.nome} (WhatsApp)` });

export async function responder(texto: string, u: Usuario): Promise<Resposta[]> {
  const comando = interpretarComando(texto);
  const pode = (tipo: Comando["tipo"]) => temPermissao(u, PERMISSAO_DO_COMANDO[tipo]);
  if (!pode(comando.tipo)) {
    return [{ texto: "Você pode consultar a escala e os avisos, mas não mexer na escala. Peça a um administrador." }];
  }
  try {
    switch (comando.tipo) {
      case "escala":
        return await escala(u);
      case "mes":
        return await mes();
      case "avisos":
        return await avisos();
      case "falta":
        return await falta(comando, u);
      case "gerar":
        return await gerar(u);
      case "ajuda":
        return [{ texto: `Olá, ${u.nome.split(" ")[0]}! 👋\n\n${textoAjuda(pode)}` }];
    }
  } catch (e) {
    if (e instanceof ErroDeRegra) return [{ texto: e.message }];
    throw e;
  }
}

async function escala(u: Usuario): Promise<Resposta[]> {
  const e = await escalaDoDomingo();
  const dia = formatarBR(e.data).slice(0, 5);
  if (!e.temCulto) return [{ texto: `Não tem culto marcado no domingo ${dia}.` }];
  if (!e.texto) {
    return [{ texto: `A escala do domingo ${dia} ainda não foi gerada.${temPermissao(u, "escala") ? " Mande *gerar*." : ""}` }];
  }
  const respostas: Resposta[] = [{ imagem: banner(`/api/banner/escala/${e.data}`), legenda: e.texto }];
  // Alguém marcou depois que não pode: lembra o coordenador de trocar.
  const naoPodem = [...new Set(e.linhas.flatMap((l) => l.vagas.filter((v) => v.indisponivel && v.pessoa).map((v) => v.pessoa!)))];
  if (naoPodem.length) {
    respostas.push({
      texto: `⚠️ ${naoPodem.join(", ")} marcou que não pode nesse domingo.${temPermissao(u, "escala") ? ` Mande *falta ${naoPodem[0]}* para trocar.` : ""}`,
    });
  }
  return respostas;
}

async function mes(): Promise<Resposta[]> {
  const hoje = hojeBrasilia();
  const este = await escalaDoMes(hoje.slice(0, 7), hoje);
  // No fim do mês (um domingo ou nenhum pela frente), manda o mês que vem também.
  const meses = este.datas.length <= 1 ? [este, await escalaDoMes(somarMeses(hoje.slice(0, 7), 1))] : [este];
  const respostas: Resposta[] = [];
  for (const m of meses) {
    if (m.datas.length === 0) continue;
    respostas.push({
      texto: m.escalacoes.length ? m.texto : `A escala de ${mesPorExtenso(m.inicio)} ainda não foi gerada.`,
    });
  }
  return respostas.length ? respostas : [{ texto: "Nenhum domingo com culto neste mês nem no próximo." }];
}

/** Eventos dos próximos 7 dias (com "faltam N dias") e os aniversariantes, cada um com o seu banner. */
async function avisos(): Promise<Resposta[]> {
  const hoje = hojeBrasilia();
  const fim = somarDias(hoje, 7);
  const [eventos, pessoas] = await Promise.all([
    listarEventos(new Date(`${hoje}T00:00:00-03:00`), new Date(`${fim}T00:00:00-03:00`)),
    listarPessoas(),
  ]);
  const respostas: Resposta[] = [];
  for (const e of eventos.slice(0, 5)) {
    const dia = diaBR(e.inicio);
    const texto = textoDoEvento({
      titulo: e.titulo,
      tipo: e.tipo,
      quando: quandoDoEvento(dia, horaBR(e.inicio), e.ate),
      local: e.local,
      descricao: e.descricao,
    });
    // Evento de vários dias que já começou conta como "é hoje".
    respostas.push({ imagem: banner(`/api/banner/evento/${e.id}`), legenda: textoDoLembrete(Math.max(0, diasEntre(hoje, dia)), texto) });
  }
  // Aniversariantes: na primeira semana do mês, ou o do mês que vem se ele começa nos próximos 7 dias.
  const mesAniv = hoje.slice(8, 10) <= "07" ? hoje.slice(0, 7) : fim.slice(0, 7) !== hoje.slice(0, 7) ? somarMeses(hoje.slice(0, 7), 1) : null;
  if (mesAniv) {
    const n = Number(mesAniv.slice(5, 7));
    const lista = aniversariantesDoMes(pessoas, n);
    if (lista.length) respostas.push({ imagem: banner(`/api/banner/aniversariantes/${mesAniv.slice(5, 7)}`), legenda: textoAniversariantes(n, lista) });
  }
  if (respostas.length === 0) return [{ texto: "Nenhum evento nos próximos 7 dias. Para a escala, mande *escala*." }];
  const total = respostas.length;
  return [{ texto: `📣 ${total === 1 ? "1 aviso" : `${total} avisos`} para os próximos 7 dias. Encaminhe para a Comunidade:` }, ...respostas];
}

async function falta(c: Extract<Comando, { tipo: "falta" }>, u: Usuario): Promise<Resposta[]> {
  const hoje = hojeBrasilia();
  let data: DataISO = proximoDomingo(hoje);
  if (c.dia) {
    const d = dataDoDia(c.dia, hoje);
    if (!d || !ehDomingo(d)) return [{ texto: `${c.dia} não é um domingo. Ex.: *falta ${c.nome} ${formatarBR(data).slice(0, 5)}*` }];
    data = d;
  }
  const dia = formatarBR(data).slice(0, 5);
  const [contexto, doDia] = await Promise.all([carregarContexto(), listarEscalacoes(data, data)]);
  if (doDia.length === 0) return [{ texto: `A escala do domingo ${dia} ainda não foi gerada.` }];

  const escalados = contexto.pessoas.filter((p) => doDia.some((e) => e.pessoaId === p.id));
  const achou = encontrarPessoa(c.nome, escalados);
  if (achou.tipo === "varias") {
    return [{ texto: `Achei mais de uma pessoa: ${achou.pessoas.map((p) => p.apelido || p.nome).join(", ")}. Mande o nome completo.` }];
  }
  if (achou.tipo === "nenhuma") {
    const alguem = encontrarPessoa(c.nome, contexto.pessoas.filter((p) => p.ativo));
    return [{
      texto: alguem.tipo === "uma"
        ? `${alguem.pessoa.apelido || alguem.pessoa.nome} não está na escala do domingo ${dia}.`
        : `Não achei "${c.nome}" na escala do domingo ${dia}.`,
    }];
  }

  const pessoa = achou.pessoa;
  const nome = pessoa.apelido || pessoa.nome;
  const saiu: string[] = [];
  const entraram: { funcao: string; nome: string | null; aviso: string | null }[] = [];
  // Uma falta por vaga da pessoa no dia. Ceia e Oferta andam juntas: a troca de uma já leva a outra.
  for (let i = 0; i < 8; i++) {
    const vagas = await listarEscalacoes(data, data);
    const vaga = vagas.find((e) => e.pessoaId === pessoa.id);
    if (!vaga) break;
    const funcao = contexto.funcoes.find((f) => f.id === vaga.funcaoId)!;
    const nomeFuncao = grupoDa(contexto.funcoes, funcao.id)?.nome ?? funcao.nome;
    const r = await registrarFalta(vaga.id!, u.id);
    saiu.push(nomeFuncao);
    entraram.push({ funcao: nomeFuncao, nome: r.entrou?.nome ?? null, aviso: r.aviso });
    await registrar(pelo(u), "escala", `Registrou falta em ${nomeFuncao} de ${ddmm(data)} (${nome}); entrou ${r.entrou?.nome ?? "ninguém"}`);
  }
  if (saiu.length === 0) return [{ texto: `${nome} não está mais na escala do domingo ${dia}.` }];

  const linhas = entraram.map((e) =>
    e.nome ? `• ${e.funcao}: entrou *${e.nome}*` : `• ${e.funcao}: ninguém disponível. Escolha no painel.`,
  );
  const respostas: Resposta[] = [{ texto: [`✅ Falta registrada: ${nome}, domingo ${dia}.`, "", ...linhas].join("\n") }];
  // Um aviso para cada pessoa que entrou, pronto para encaminhar. Nunca diz o motivo da falta.
  for (const e of entraram) {
    if (!e.nome || !e.aviso) continue;
    respostas.push({ texto: `Encaminhe para ${e.nome}:` }, { texto: e.aviso });
  }
  return respostas;
}

async function gerar(u: Usuario): Promise<Resposta[]> {
  const hoje = hojeBrasilia();
  const fim = ultimoDiaDoMes(`${somarMeses(hoje.slice(0, 7), 2)}-01`);
  const r = await gerarPeriodo(hoje, fim);
  await registrar(pelo(u), "escala", `Gerou a escala de ${ddmm(hoje)} a ${ddmm(fim)} (${r.datas.length} domingos)`);
  if (r.datas.length === 0) return [{ texto: "Nenhum domingo com culto para gerar." }];
  const vazias = r.alertas.filter((a) => a.tipo === "vaga_vazia").length;
  return [{
    texto: [
      `✅ Escala gerada até ${formatarBR(fim).slice(0, 5)}: ${r.datas.length} domingos.`,
      vazias ? `⚠️ ${vazias} vaga(s) sem ninguém disponível. Veja no painel.` : null,
      "Trocas feitas à mão continuam. Mande *escala* para ver o próximo domingo.",
    ].filter(Boolean).join("\n"),
  }];
}
