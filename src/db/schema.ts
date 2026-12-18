import {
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
  local: text("local"),
  descricao: text("descricao"),
  imagemUrl: text("imagem_url"),
  criadoEm: criadoEm(),
});

export const coordenadores = pgTable("coordenadores", {
  id: serial("id").primaryKey(),
  pessoaId: integer("pessoa_id")
    .notNull()
    .unique()
    .references(() => pessoas.id, { onDelete: "cascade" }),
  emailLogin: text("email_login").notNull().unique(),
  /** Só dígitos, com DDI (ex.: 5531999999999). Usado pelo bot. */
  telefoneWhatsapp: text("telefone_whatsapp").unique(),
  permissao: permissaoEnum("permissao").notNull().default("escala"),
  ativo: boolean("ativo").notNull().default(true),
});

export const loginTokens = pgTable("login_tokens", {
  hash: text("hash").primaryKey(),
  email: text("email").notNull(),
  expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
  usadoEm: timestamp("usado_em", { withTimezone: true }),
});

/**
 * Convite do Google Agenda de cada vaga (data + função + vaga).
 * Fica ligado à vaga, e não ao id da escalação, porque gerar de novo recria as escalações:
 * assim a rotina sabe qual convite apagar quando a pessoa da vaga muda.
 */
export const convitesAgenda = pgTable(
  "convites_agenda",
  {
    id: serial("id").primaryKey(),
    data: date("data", { mode: "string" }).notNull(),
    funcaoId: integer("funcao_id")
      .notNull()
      .references(() => funcoes.id),
    vaga: smallint("vaga").notNull(),
    pessoaId: integer("pessoa_id").references(() => pessoas.id, { onDelete: "set null" }),
    /** E-mail convidado: se a pessoa trocar de e-mail, o convite é refeito. */
    email: text("email"),
    googleEventId: text("google_event_id").notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [uniqueIndex("convite_vaga_uq").on(t.data, t.funcaoId, t.vaga)],
);

/** Impede lembrete repetido: único por (tipo, referencia, destinatario). */
export const envios = pgTable(
  "envios",
  {
    id: serial("id").primaryKey(),
    tipo: text("tipo").notNull(),
    referencia: text("referencia").notNull(),
    destinatario: text("destinatario").notNull(),
    enviadoEm: criadoEm(),
  },
  (t) => [uniqueIndex("envio_uq").on(t.tipo, t.referencia, t.destinatario)],
);

export const config = pgTable("config", {
  chave: text("chave").primaryKey(),
  valor: text("valor").notNull(),
});
