import "server-only";
import { asc } from "drizzle-orm";
import { db, schema as s } from "@/db/client";
import { hojeBrasilia } from "@/domain/datas";
import { paraCsv } from "@/lib/csv";
import { criarZip } from "@/lib/zip";

// Cópia de segurança para o administrador: um .zip com um CSV por tabela.
// Fica de fora o que é segredo ou não serve como dado: hash de senha, bloqueios de login,
// a tabela config (tentativas de recuperação) e as imagens dos fundos (só a descrição vai).

const LEIA_ME = `Cópia dos dados do EasyChurch
=============================

Um arquivo CSV por tabela. Abre no Excel (duplo clique) e no Google Planilhas (Arquivo > Importar).
Separador: ponto e vírgula (;). Datas e horas em horário de Brasília.

Cada linha tem o "id" do banco; as colunas com nome (pessoa, funcao…) foram
acrescentadas para facilitar a leitura.

ATENÇÃO: contém dados pessoais (nomes, telefones, e-mails, aniversários, motivos de
indisponibilidade). Guarde em local seguro e não publique (nem no GitHub).

Não vão na cópia: senhas (nem o hash), bloqueios de login e as imagens dos fundos.
`;

export async function copiaDosDados(): Promise<{ nome: string; zip: Uint8Array }> {
  const b = db();
  const [pessoas, funcoes, preferencias, combinacoes, indisp, domingos, escalacoes, substituicoes, eventos, coords, fundos, enviados] =
    await Promise.all([
      b.select().from(s.pessoas).orderBy(asc(s.pessoas.nome)),
      b.select().from(s.funcoes).orderBy(asc(s.funcoes.ordem)),
      b.select().from(s.preferencias),
      b.select().from(s.combinacoes),
      b.select().from(s.indisponibilidades).orderBy(asc(s.indisponibilidades.inicio)),
      b.select().from(s.domingos).orderBy(asc(s.domingos.data)),
      b.select().from(s.escalacoes).orderBy(asc(s.escalacoes.data), asc(s.escalacoes.funcaoId), asc(s.escalacoes.vaga)),
      b.select().from(s.substituicoes).orderBy(asc(s.substituicoes.criadoEm)),
      b.select().from(s.eventos).orderBy(asc(s.eventos.inicio)),
      b
        .select({
          id: s.coordenadores.id,
          pessoaId: s.coordenadores.pessoaId,
          usuario: s.coordenadores.usuario,
          telefoneWhatsapp: s.coordenadores.telefoneWhatsapp,
          permissao: s.coordenadores.permissao,
        })
        .from(s.coordenadores),
      b
        .select({ id: s.fundosBanner.id, descricao: s.fundosBanner.descricao, origem: s.fundosBanner.origem, criadoEm: s.fundosBanner.criadoEm })
        .from(s.fundosBanner),
      b.select().from(s.avisosEnviados).orderBy(asc(s.avisosEnviados.enviadoEm)),
    ]);

  const pessoa = new Map(pessoas.map((p) => [p.id, p.nome]));
  const funcao = new Map(funcoes.map((f) => [f.id, f.nome]));
  const nomeP = (id: number | null) => (id === null ? null : (pessoa.get(id) ?? null));
  const nomeF = (id: number) => funcao.get(id) ?? null;

  const arquivos = [
    { nome: "LEIA-ME.txt", conteudo: LEIA_ME },
    { nome: "pessoas.csv", conteudo: paraCsv(pessoas) },
    { nome: "funcoes.csv", conteudo: paraCsv(funcoes) },
    {
      nome: "preferencias.csv",
      conteudo: paraCsv(
        preferencias.map((p) => ({ pessoa: nomeP(p.pessoaId), funcao: nomeF(p.funcaoId), ...p })),
        ["pessoa", "funcao", "nivel", "pessoaId", "funcaoId"],
      ),
    },
    {
      nome: "combinacoes.csv",
      conteudo: paraCsv(
        combinacoes.map((c) => ({ funcaoA: nomeF(c.funcaoA), funcaoB: nomeF(c.funcaoB), frequencia: c.frequencia, idA: c.funcaoA, idB: c.funcaoB })),
        ["funcaoA", "funcaoB", "frequencia", "idA", "idB"],
      ),
    },
    { nome: "indisponibilidades.csv", conteudo: paraCsv(indisp.map((i) => ({ pessoa: nomeP(i.pessoaId), ...i }))) },
    { nome: "domingos.csv", conteudo: paraCsv(domingos, ["data", "temCulto", "observacao"]) },
    {
      nome: "escala.csv",
      conteudo: paraCsv(
        escalacoes.map((e) => ({
          data: e.data,
          funcao: nomeF(e.funcaoId),
          vaga: e.vaga,
          pessoa: nomeP(e.pessoaId),
          backup: nomeP(e.backupPessoaId),
          origem: e.origem,
          travada: e.travada,
          id: e.id,
          funcaoId: e.funcaoId,
          pessoaId: e.pessoaId,
          backupPessoaId: e.backupPessoaId,
          atualizadoEm: e.atualizadoEm,
        })),
        ["data", "funcao", "vaga", "pessoa", "backup", "origem", "travada", "id", "funcaoId", "pessoaId", "backupPessoaId", "atualizadoEm"],
      ),
    },
    {
      nome: "substituicoes.csv",
      conteudo: paraCsv(substituicoes.map((x) => ({ saiu: nomeP(x.saiuPessoaId), entrou: nomeP(x.entrouPessoaId), ...x }))),
    },
    { nome: "eventos.csv", conteudo: paraCsv(eventos) },
    { nome: "coordenadores.csv", conteudo: paraCsv(coords.map((c) => ({ pessoa: nomeP(c.pessoaId), ...c }))) },
    { nome: "fundos-banner.csv", conteudo: paraCsv(fundos, ["id", "descricao", "origem", "criadoEm"]) },
    { nome: "avisos-enviados.csv", conteudo: paraCsv(enviados, ["chave", "nome", "enviadoEm", "coordenadorId"]) },
  ];
  const nome = `easychurch-dados-${hojeBrasilia()}`;
  return { nome, zip: criarZip(arquivos.map((a) => ({ nome: `${nome}/${a.nome}`, conteudo: a.conteudo }))) };
}
