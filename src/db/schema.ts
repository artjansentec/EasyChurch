import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Tabelas da seção 4 da ARQUITETURA.md.
// Dados pessoais (telefone, e-mail) só existem no banco, nunca no repositório.

export const nivelEnum = pgEnum("nivel", ["gosta", "pode", "nunca"]);
export const frequenciaEnum = pgEnum("frequencia", ["comum", "permitida", "rara"]);
export const origemEnum = pgEnum("origem", ["auto", "manual", "substituicao"]);
export const permissaoEnum = pgEnum("permissao", ["admin", "escala", "consulta"]);

const criadoEm = () => timestamp("criado_em", { withTimezone: true }).notNull().defaultNow();

export const pessoas = pgTable("pessoas", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  apelido: text("apelido").notNull(),
  telefone: text("telefone"),
  email: text("email"),
  ativo: boolean("ativo").notNull().default(true),
  /** Visitante (ex.: quem veio trazer a Mensagem): não entra na geração nem na lista de Pessoas. */
  visitante: boolean("visitante").notNull().default(false),
  /** Aniversário sem ano: "MM-DD" (src/lib/aniversarios.ts). Opcional. */
  aniversario: text("aniversario"),
  criadoEm: criadoEm(),
});

export const funcoes = pgTable("funcoes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nome: text("nome").notNull(),
  emoji: text("emoji").notNull(),
  qtdPorDomingo: smallint("qtd_por_domingo").notNull().default(1),
  ordem: smallint("ordem").notNull(),
  ativa: boolean("ativa").notNull().default(true),
});

export const preferencias = pgTable(
  "preferencias",
  {
    pessoaId: integer("pessoa_id")
      .notNull()
      .references(() => pessoas.id, { onDelete: "cascade" }),
    funcaoId: integer("funcao_id")
      .notNull()
      .references(() => funcoes.id, { onDelete: "cascade" }),
    nivel: nivelEnum("nivel").notNull(),
  },
  (t) => [primaryKey({ columns: [t.pessoaId, t.funcaoId] })],
);

/** Par guardado em ordem: funcao_a < funcao_b. */
export const combinacoes = pgTable(
  "combinacoes",
  {
    funcaoA: integer("funcao_a")
      .notNull()
      .references(() => funcoes.id, { onDelete: "cascade" }),
    funcaoB: integer("funcao_b")
      .notNull()
      .references(() => funcoes.id, { onDelete: "cascade" }),
    frequencia: frequenciaEnum("frequencia").notNull(),
  },
  (t) => [primaryKey({ columns: [t.funcaoA, t.funcaoB] })],
);

export const indisponibilidades = pgTable(
  "indisponibilidades",
  {
    id: serial("id").primaryKey(),
    pessoaId: integer("pessoa_id")
      .notNull()
      .references(() => pessoas.id, { onDelete: "cascade" }),
    inicio: date("inicio", { mode: "string" }).notNull(),
    fim: date("fim", { mode: "string" }).notNull(),
    /** Uso interno. Nunca aparece em avisos. */
    motivoInterno: text("motivo_interno"),
    criadoEm: criadoEm(),
  },
  (t) => [index("indisp_pessoa_idx").on(t.pessoaId, t.inicio)],
);

/** Só precisa de linha quando NÃO tem culto ou há observação. */
export const domingos = pgTable("domingos", {
  data: date("data", { mode: "string" }).primaryKey(),
  temCulto: boolean("tem_culto").notNull().default(true),
  observacao: text("observacao"),
});

export const escalacoes = pgTable(
  "escalacoes",
  {
    id: serial("id").primaryKey(),
    data: date("data", { mode: "string" }).notNull(),
    funcaoId: integer("funcao_id")
      .notNull()
      .references(() => funcoes.id),
    vaga: smallint("vaga").notNull().default(1),
    pessoaId: integer("pessoa_id").references(() => pessoas.id, { onDelete: "set null" }),
    backupPessoaId: integer("backup_pessoa_id").references(() => pessoas.id, {
      onDelete: "set null",
    }),
    origem: origemEnum("origem").notNull().default("auto"),
    travada: boolean("travada").notNull().default(false),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("escalacao_vaga_uq").on(t.data, t.funcaoId, t.vaga),
    index("escalacao_pessoa_idx").on(t.pessoaId, t.data),
  ],
);

export const substituicoes = pgTable("substituicoes", {
  id: serial("id").primaryKey(),
  escalacaoId: integer("escalacao_id")
    .notNull()
    .references(() => escalacoes.id, { onDelete: "cascade" }),
  saiuPessoaId: integer("saiu_pessoa_id").references(() => pessoas.id, { onDelete: "set null" }),
  entrouPessoaId: integer("entrou_pessoa_id").references(() => pessoas.id, { onDelete: "set null" }),
  criadoPor: integer("criado_por").references(() => coordenadores.id, { onDelete: "set null" }),
  criadoEm: criadoEm(),
});

export const eventos = pgTable("eventos", {
  id: serial("id").primaryKey(),
  titulo: text("titulo").notNull(),
  inicio: timestamp("inicio", { withTimezone: true }).notNull(),
  /** Último dia (eventos de vários dias, ex.: acampamento). Sem ele, o evento é de um dia só. */
  ate: date("ate", { mode: "string" }),
  local: text("local"),
  descricao: text("descricao"),
  imagemUrl: text("imagem_url"),
  /** Tipo do evento (src/lib/eventos.ts): dá a chamada do banner, ex.: "Liga de jovens". */
  tipo: text("tipo"),
  /** Fundo próprio do banner deste evento; sem ele, usa o fundo padrão dos eventos. */
  fundoId: integer("fundo_id").references((): AnyPgColumn => fundosBanner.id, { onDelete: "set null" }),
  /** Eventos que se repetem: todas as datas da série têm o mesmo código (src/lib/repeticao.ts). */
  serieId: text("serie_id"),
  /** Regra da série ("semanal", "mensal-semana"…), só para mostrar. */
  repeticao: text("repeticao"),
  criadoEm: criadoEm(),
}, (t) => [index("eventos_serie_idx").on(t.serieId)]);

export const coordenadores = pgTable("coordenadores", {
  id: serial("id").primaryKey(),
  pessoaId: integer("pessoa_id")
    .notNull()
    .unique()
    .references(() => pessoas.id, { onDelete: "cascade" }),
  /** Login simples: usuário e senha (guardada só como hash scrypt). */
  usuario: text("usuario").notNull().unique(),
  senhaHash: text("senha_hash").notNull(),
  /** Proteção contra chute de senha: 5 erros bloqueiam por 15 minutos. */
  tentativas: smallint("tentativas").notNull().default(0),
  bloqueadoAte: timestamp("bloqueado_ate", { withTimezone: true }),
  /** Só dígitos, com DDI (ex.: 5531999999999). Usado pelo bot. */
  telefoneWhatsapp: text("telefone_whatsapp").unique(),
  permissao: permissaoEnum("permissao").notNull().default("escala"),
  ativo: boolean("ativo").notNull().default(true),
});


export const config = pgTable("config", {
  chave: text("chave").primaryKey(),
  valor: text("valor").notNull(),
});

/** Fundos dos banners (gerados por IA ou enviados). Imagem JPEG 1080×1350 em base64. */
export const fundosBanner = pgTable("fundos_banner", {
  id: serial("id").primaryKey(),
  descricao: text("descricao").notNull(),
  origem: text("origem", { enum: ["ia", "envio"] }).notNull(),
  imagem: text("imagem").notNull(),
  criadoEm: criadoEm(),
});

/** Mensagens do WhatsApp já respondidas: a Meta pode reenviar a mesma, e o bot não pode responder duas vezes. */
export const mensagensBot = pgTable("mensagens_bot", {
  /** Id da mensagem na Meta (wamid). Sem o texto nem o número. */
  id: text("id").primaryKey(),
  recebidaEm: timestamp("recebida_em", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Link de acesso (o administrador gera para quem esqueceu a senha): vale uma vez só, por pouco tempo.
 * Guarda só o hash SHA-256 do token; o link em si nunca fica no banco nem no registro de atividades.
 */
export const linksAcesso = pgTable(
  "links_acesso",
  {
    id: serial("id").primaryKey(),
    coordenadorId: integer("coordenador_id")
      .notNull()
      .references(() => coordenadores.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    criadoPor: integer("criado_por").references(() => coordenadores.id, { onDelete: "set null" }),
    expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
    usadoEm: timestamp("usado_em", { withTimezone: true }),
    criadoEm: criadoEm(),
  },
  (t) => [index("links_acesso_coordenador_idx").on(t.coordenadorId)],
);

/** Checklist de "Próximos avisos": quem marcou como enviado e quando (src/lib/avisos.ts). */
export const avisosEnviados = pgTable("avisos_enviados", {
  /** "escala:2027-01-10" ou "ev:12:7" (evento 12, 7 dias antes). */
  chave: text("chave").primaryKey(),
  coordenadorId: integer("coordenador_id").references(() => coordenadores.id, { onDelete: "set null" }),
  /** Nome de quem marcou, para mostrar mesmo se o coordenador sair. */
  nome: text("nome").notNull(),
  enviadoEm: timestamp("enviado_em", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Registro de atividades: quem fez o quê (só para administradores, 90 dias).
 * Nunca guarda senhas, códigos nem o motivo de faltas/indisponibilidades.
 */
export const atividades = pgTable(
  "atividades",
  {
    id: serial("id").primaryKey(),
    quando: timestamp("quando", { withTimezone: true }).notNull().defaultNow(),
    coordenadorId: integer("coordenador_id").references(() => coordenadores.id, { onDelete: "set null" }),
    /** Nome de quem fez (ou o usuário digitado, na recuperação de senha). */
    quem: text("quem").notNull(),
    /** Assunto, para o filtro: escala, pessoas, agenda, avisos, fundos, acesso. */
    tipo: text("tipo").notNull(),
    acao: text("acao").notNull(),
  },
  (t) => [index("atividades_quando_idx").on(t.quando)],
);
